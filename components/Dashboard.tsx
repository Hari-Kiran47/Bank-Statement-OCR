import React from 'react';
import { StatementSummary } from '../types';
import { ArrowUpCircle, ArrowDownCircle, Wallet, Calendar, Building, CreditCard } from 'lucide-react';

interface DashboardProps {
  summary: StatementSummary;
}

const formatCurrency = (amount: number, currency: string | null) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency || 'USD',
  }).format(amount);
};

const Dashboard: React.FC<DashboardProps> = ({ summary }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {/* Account Info Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 col-span-1 md:col-span-2 lg:col-span-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-100 rounded-lg">
            <Building className="w-6 h-6 text-indigo-600" />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Bank Details</p>
            <h3 className="text-lg font-bold text-gray-900">{summary.bank_name || 'Unknown Bank'}</h3>
            <p className="text-sm text-gray-600 flex items-center gap-2">
              <CreditCard className="w-3 h-3" /> {summary.account_number_masked || '****'}
              <span className="mx-2 text-gray-300">|</span>
              {summary.account_holder || 'Unknown Holder'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm bg-gray-50 px-3 py-2 rounded-md border border-gray-200">
            <Calendar className="w-4 h-4 text-gray-500" />
            <span className="text-gray-700">
                {summary.statement_period.from || '?'} to {summary.statement_period.to || '?'}
            </span>
        </div>
      </div>

      {/* Opening Balance */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-sm text-gray-500 font-medium">Opening Balance</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-1">
              {summary.opening_balance !== null 
                ? formatCurrency(summary.opening_balance, summary.currency) 
                : 'N/A'}
            </h3>
          </div>
          <div className="p-2 bg-gray-100 rounded-lg">
            <Wallet className="w-5 h-5 text-gray-600" />
          </div>
        </div>
      </div>

       {/* Closing Balance */}
       <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-sm text-gray-500 font-medium">Closing Balance</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-1">
              {summary.closing_balance !== null 
                ? formatCurrency(summary.closing_balance, summary.currency) 
                : 'N/A'}
            </h3>
          </div>
          <div className="p-2 bg-gray-100 rounded-lg">
            <Wallet className="w-5 h-5 text-gray-600" />
          </div>
        </div>
      </div>

      {/* Total Credit */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-sm text-gray-500 font-medium">Total Income</p>
            <h3 className="text-2xl font-bold text-emerald-600 mt-1">
              {formatCurrency(summary.total_credit, summary.currency)}
            </h3>
            <p className="text-xs text-gray-400 mt-1">
              Avg: {formatCurrency(summary.average_credit, summary.currency)}
            </p>
          </div>
          <div className="p-2 bg-emerald-100 rounded-lg">
            <ArrowDownCircle className="w-5 h-5 text-emerald-600" />
          </div>
        </div>
      </div>

      {/* Total Debit */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-sm text-gray-500 font-medium">Total Expenses</p>
            <h3 className="text-2xl font-bold text-rose-600 mt-1">
              {formatCurrency(summary.total_debit, summary.currency)}
            </h3>
             <p className="text-xs text-gray-400 mt-1">
              Avg: {formatCurrency(summary.average_debit, summary.currency)}
            </p>
          </div>
          <div className="p-2 bg-rose-100 rounded-lg">
            <ArrowUpCircle className="w-5 h-5 text-rose-600" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
