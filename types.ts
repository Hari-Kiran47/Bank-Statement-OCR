export interface MonthlyBreakdown {
  month: string;
  total_credit: number;
  total_debit: number;
  num_transactions: number;
}

export interface TransactionExtremes {
  amount: number;
  date: string;
  description: string;
}

export interface StatementSummary {
  account_holder: string | null;
  account_number_masked: string | null;
  bank_name: string | null;
  currency: string | null;
  statement_period: {
    from: string | null;
    to: string | null;
  };
  total_credit: number;
  total_debit: number;
  num_transactions: number;
  opening_balance: number | null;
  closing_balance: number | null;
  largest_credit: TransactionExtremes | null;
  largest_debit: TransactionExtremes | null;
  smallest_credit: TransactionExtremes | null;
  smallest_debit: TransactionExtremes | null;
  average_credit: number;
  average_debit: number;
  monthly_breakdown: MonthlyBreakdown[];
  currency_counts: Record<string, number>;
  notes: string[];
}

export interface Transaction {
  transaction_id: string;
  date: string;
  posting_date: string;
  description: string;
  debit: number | null;
  credit: number | null;
  balance: number | null;
  currency: string;
  category: string;
  raw_line: string;
  confidence: number;
}

export interface ParseResult {
  summary: StatementSummary;
  transactions: Transaction[];
  rawText: string;
}