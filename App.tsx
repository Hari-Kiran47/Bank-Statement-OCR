import React, { useState } from 'react';
import { ScanLine, RefreshCcw, Download } from 'lucide-react';
import FileUpload from './components/FileUpload';
import Dashboard from './components/Dashboard';
import TransactionList from './components/TransactionList';
import Charts from './components/Charts';
import { analyzeStatement } from './services/geminiService';
import { ParseResult } from './types';

const App: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<ParseResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = async (file: File) => {
    setLoading(true);
    setError(null);
    setData(null);

    try {
      const result = await analyzeStatement(file);
      setData(result);
    } catch (err: any) {
      setError(err.message || "Failed to analyze the statement. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setData(null);
    setError(null);
  };

  const handleDownloadCSV = () => {
    if (!data || !data.transactions) return;

    const headers = [
      'Transaction ID',
      'Date',
      'Posting Date',
      'Description',
      'Category',
      'Debit',
      'Credit',
      'Balance',
      'Currency',
      'Raw Line',
      'Confidence'
    ];

    const csvRows = [headers.join(',')];

    for (const row of data.transactions) {
      const values = [
        row.transaction_id,
        row.date || '',
        row.posting_date || '',
        `"${(row.description || '').replace(/"/g, '""')}"`,
        `"${(row.category || '').replace(/"/g, '""')}"`,
        row.debit !== null ? row.debit : '',
        row.credit !== null ? row.credit : '',
        row.balance !== null ? row.balance : '',
        row.currency || '',
        `"${(row.raw_line || '').replace(/"/g, '""')}"`,
        row.confidence
      ];
      csvRows.push(values.join(','));
    }

    const csvString = csvRows.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `statement_analysis_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-20">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-2 rounded-lg">
                <ScanLine className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-violet-600">
              StatementSense
            </h1>
          </div>
          {data && (
            <div className="flex items-center gap-3">
              <button
                onClick={handleDownloadCSV}
                className="flex items-center gap-2 text-sm text-indigo-600 hover:text-indigo-800 transition-colors font-medium"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </button>
              <div className="w-px h-6 bg-slate-200"></div>
              <button
                onClick={reset}
                className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 transition-colors"
              >
                <RefreshCcw className="w-4 h-4" />
                Analyze New File
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!data && !loading && (
          <div className="max-w-2xl mx-auto mt-12">
            <div className="text-center mb-10">
              <h2 className="text-3xl font-bold text-slate-900 mb-4">
                Unlock insights from your bank statements
              </h2>
              <p className="text-lg text-slate-600">
                Upload a PDF or Image of your bank statement. Our AI will extract transactions,
                categorize spending, and generate a financial summary instantly.
              </p>
            </div>
            <FileUpload onFileSelect={handleFileSelect} isLoading={loading} />
            
            {error && (
               <div className="mt-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm text-center">
                 {error}
               </div>
            )}
          </div>
        )}

        {loading && (
          <div className="max-w-2xl mx-auto mt-20 text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-600 mx-auto mb-6"></div>
            <h3 className="text-xl font-semibold text-slate-800">Analyzing Document...</h3>
            <p className="text-slate-500 mt-2">This usually takes 10-20 seconds. We are extracting transaction data and normalizing categories.</p>
          </div>
        )}

        {data && (
          <div className="animate-fade-in">
             {/* Notes / Warnings */}
             {data.summary.notes && data.summary.notes.length > 0 && (
                <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-sm">
                  <p className="font-semibold mb-1">Analysis Notes:</p>
                  <ul className="list-disc list-inside">
                    {data.summary.notes.map((note, idx) => (
                      <li key={idx}>{note}</li>
                    ))}
                  </ul>
                </div>
              )}

            <Dashboard summary={data.summary} />
            <Charts summary={data.summary} transactions={data.transactions} />
            <TransactionList transactions={data.transactions} />
          </div>
        )}
      </main>
    </div>
  );
};

export default App;