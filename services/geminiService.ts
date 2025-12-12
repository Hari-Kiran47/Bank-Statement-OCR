import { GoogleGenAI } from "@google/genai";
import { ParseResult, StatementSummary, Transaction } from "../types";

const SYSTEM_PROMPT = `
SYSTEM / TASK:
You are an intelligent bank-statement parser and data-normalizer. Input is a single bank statement file (PDF or plain text) which may be multi-page and may come in different formats (column-based, tabular, or free text). Your job:

1. Extract every transaction (one row per transaction).
2. Extract metadata: Statement start date, statement end date, account holder name (if present), account number (if present; maskings allowed), bank name, currency.
3. Normalize fields: dates to ISO (YYYY-MM-DD), amounts to decimal numbers with sign convention (positive for credit, negative for debit OR explicit credit/debit column), currency code (e.g., INR, USD), and standardized descriptions.
4. Detect and label each transaction as DEBIT or CREDIT when possible. If ambiguous, use heuristics and add confidence score.
5. Output two artifacts:
   A) A JSON summary of dashboard metrics and top items (useful for populating UI).
   B) A CSV table containing all normalized transactions and metadata (header + rows).
6. Provide a short extraction log with warnings or ambiguous items.
7. Always be conservative with personal data; mask full account numbers in outputs (display last 4 digits, format: **** **** 1234).
8. If the input is poor quality or OCR confidence is low, report which pages/lines are uncertain.

INPUT:
- A bank statement file (PDF) OR a text file. If given as PDF, assume upstream OCR has provided or you should call an OCR engine to obtain raw text lines.

OUTPUT FORMAT (produce EXACTLY these two JSON blocks; then append CSV text):

1) JSON summary (single JSON object):
{
  "account_holder": string | null,
  "account_number_masked": string | null,
  "bank_name": string | null,
  "currency": string | null,
  "statement_period": {"from":"YYYY-MM-DD" | null,"to":"YYYY-MM-DD" | null},
  "total_credit": number,
  "total_debit": number,
  "num_transactions": integer,
  "opening_balance": number | null,
  "closing_balance": number | null,
  "largest_credit": {"amount":number,"date":"YYYY-MM-DD","description":string} | null,
  "largest_debit": {"amount":number,"date":"YYYY-MM-DD","description":string} | null,
  "smallest_credit": { ... } | null,
  "smallest_debit": { ... } | null,
  "average_credit": number,
  "average_debit": number,
  "monthly_breakdown": [{"month":"YYYY-MM","total_credit":number,"total_debit":number,"num_transactions":int}, ...],
  "currency_counts": {"INR":int, "USD":int, ...} ,
  "notes": ["warnings or special observations"]
}

2) CSV text with header EXACTLY:
transaction_id, date, posting_date, description, debit, credit, balance, currency, category, raw_line, confidence

PROCESSING RULES / NORMALIZATION:
- Date formats: accept DD/MM/YYYY, DD-MM-YYYY, YYYY/MM/DD, MMM DD YYYY, DD Mon YYYY; convert to YYYY-MM-DD.
- Amount formats: strip thousands separators, convert decimal separators to '.'.
- Debit/Credit detection heuristics: Use DR/CR, +/- signs, or column headers.
- Categories: "ATM", "Salary", "UPI/Wallet", "Transfer", "Shopping/Online", "EMI", "Uncategorized".
- Mask account numbers: show only last 4 digits as "**** **** 1234".
- Transaction id: sequential T0001... based on appearance order.
- CSV Rules: Double quote fields if they contain commas. Ensure every row has the same number of columns as the header.

EXTRA: Example CSV header + first line MUST be appended after the JSON summary exactly as CSV text.
`;

const fileToGenerativePart = async (file: File) => {
  return new Promise<{ inlineData: { data: string; mimeType: string } }>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64Data = (reader.result as string).split(',')[1];
      resolve({
        inlineData: {
          data: base64Data,
          mimeType: file.type,
        },
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

// Helper to parse a single CSV line handling quotes
const parseCSVLine = (line: string): string[] => {
  const result: string[] = [];
  let current = '';
  let inQuote = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      // Check for escaped quote ""
      if (inQuote && line[i + 1] === '"') {
        current += '"';
        i++; // Skip next quote
      } else {
        inQuote = !inQuote;
      }
    } else if (char === ',' && !inQuote) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
};

const parseResponse = (text: string): ParseResult => {
  // 1. Extract JSON Summary
  const jsonMatch = text.match(/\{[\s\S]*\}(?=\s*transaction_id)/) || text.match(/\{[\s\S]*"notes":\s*\[[\s\S]*?\]\s*\}/) || text.match(/\{[\s\S]*\}/);
  let summary: StatementSummary = {
    account_holder: null,
    account_number_masked: null,
    bank_name: null,
    currency: null,
    statement_period: { from: null, to: null },
    total_credit: 0,
    total_debit: 0,
    num_transactions: 0,
    opening_balance: null,
    closing_balance: null,
    largest_credit: null,
    largest_debit: null,
    smallest_credit: null,
    smallest_debit: null,
    average_credit: 0,
    average_debit: 0,
    monthly_breakdown: [],
    currency_counts: {},
    notes: [],
  };

  if (jsonMatch) {
    try {
      // Attempt to clean JSON string if it contains trailing commas or markdown
      let jsonStr = jsonMatch[0];
      // Simple fix for common trailing comma issues in arrays/objects
      jsonStr = jsonStr.replace(/,\s*}/g, '}').replace(/,\s*]/g, ']');
      summary = JSON.parse(jsonStr);
    } catch (e) {
      console.error("Failed to parse summary JSON", e);
    }
  }

  // 2. Extract CSV
  let transactions: Transaction[] = [];
  
  // Use regex to find header, case insensitive, allowing for some spacing variations
  const headerRegex = /transaction_id\s*,\s*date\s*,\s*posting_date/i;
  const headerMatch = text.match(headerRegex);

  if (headerMatch) {
    const csvContent = text.substring(headerMatch.index!);
    // Split by new line
    const lines = csvContent.split(/\r?\n/).filter(line => line.trim() !== '');
    
    // Skip header (index 0)
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      
      // Stop if we hit a markdown block end
      if (line.startsWith('```')) break;
      
      const parts = parseCSVLine(line);

      // We expect at least the first few fields to be present. 
      // The header has 11 fields. We'll accept lines with at least 8 to be safe against trailing empty fields.
      if (parts.length >= 8) {
        // Clean up quotes from strings if parseCSVLine left them (though it shouldn't if implemented to strip wrappers, 
        // but simple parser keeps content raw). 
        // Our simple parser extracts content, but let's be safe.
        
        transactions.push({
          transaction_id: parts[0],
          date: parts[1],
          posting_date: parts[2],
          description: parts[3],
          debit: parts[4] ? parseFloat(parts[4]) : null,
          credit: parts[5] ? parseFloat(parts[5]) : null,
          balance: parts[6] ? parseFloat(parts[6]) : null,
          currency: parts[7],
          category: parts[8],
          raw_line: parts[9] ? parts.slice(9, -1).join(',') : (parts[9] || ''), // Handle if raw_line was split by accident or is just the 9th field
          confidence: parseFloat(parts[parts.length - 1]) || 0,
        });
      }
    }
  }

  return {
    summary,
    transactions,
    rawText: text
  };
};

export const analyzeStatement = async (file: File): Promise<ParseResult> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing. Please set REACT_APP_GEMINI_API_KEY or process.env.API_KEY");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const imagePart = await fileToGenerativePart(file);

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: [
          imagePart,
          { text: SYSTEM_PROMPT }
        ]
      },
    });

    const text = response.text || "";
    return parseResponse(text);

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};
