import React from 'react';
import { Transaction } from '../types';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';

interface TransactionListProps {
  transactions: Transaction[];
}

const TransactionList: React.FC<TransactionListProps> = ({ transactions }) => {
  const getCategoryColor = (category: string) => {
    switch (category.toLowerCase()) {
      case 'salary': return 'bg-emerald-100 text-emerald-700';
      case 'atm withdrawal': return 'bg-orange-100 text-orange-700';
      case 'upi/wallet': return 'bg-blue-100 text-blue-700';
      case 'shopping/online': return 'bg-purple-100 text-purple-700';
      case 'emi': return 'bg-rose-100 text-rose-700';
      case 'transfer': return 'bg-indigo-100 text-indigo-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-5 border-b border-gray-100 flex justify-between items-center">
        <h2 className="text-lg font-bold text-gray-900">Transactions</h2>
        <span className="text-sm text-gray-500">{transactions.length} entries found</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-gray-50 sticky top-0">
            <tr>
              <th className="p-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
              <th className="p-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Description</th>
              <th className="p-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Category</th>
              <th className="p-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Debit</th>
              <th className="p-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Credit</th>
              <th className="p-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Balance</th>
              <th className="p-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-center">Conf.</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {transactions.map((tx) => (
              <tr key={tx.transaction_id} className="hover:bg-gray-50 transition-colors">
                <td className="p-4 text-sm text-gray-600 whitespace-nowrap">{tx.date || '-'}</td>
                <td className="p-4 text-sm text-gray-900 max-w-xs truncate" title={tx.description}>
                  {tx.description}
                  <div className="text-xs text-gray-400 mt-0.5 truncate">{tx.raw_line}</div>
                </td>
                <td className="p-4">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getCategoryColor(tx.category)}`}>
                    {tx.category}
                  </span>
                </td>
                <td className="p-4 text-sm text-right text-rose-600 font-medium">
                  {tx.debit ? `-${tx.debit.toFixed(2)}` : ''}
                </td>
                <td className="p-4 text-sm text-right text-emerald-600 font-medium">
                  {tx.credit ? `+${tx.credit.toFixed(2)}` : ''}
                </td>
                <td className="p-4 text-sm text-right text-gray-600">
                  {tx.balance ? tx.balance.toFixed(2) : '-'}
                </td>
                <td className="p-4 text-center">
                   {tx.confidence < 0.8 ? (
                       <AlertTriangle className="w-4 h-4 text-amber-500 mx-auto" title={`Low Confidence: ${(tx.confidence * 100).toFixed(0)}%`} />
                   ) : (
                       <CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" title={`Confidence: ${(tx.confidence * 100).toFixed(0)}%`} />
                   )}
                </td>
              </tr>
            ))}
            {transactions.length === 0 && (
                <tr>
                    <td colSpan={7} className="p-8 text-center text-gray-500">
                        No transactions extracted. Please check the "Raw Text" tab or try a clearer image.
                    </td>
                </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TransactionList;
