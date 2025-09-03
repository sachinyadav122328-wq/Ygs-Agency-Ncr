import React from 'react';
import { X, Wallet, Calendar, DollarSign, FileText, TrendingUp, TrendingDown } from 'lucide-react';
import type { Transaction } from '../../types/database';

interface ViewPersonalTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: Transaction | null;
}

export default function ViewPersonalTransactionModal({ isOpen, onClose, transaction }: ViewPersonalTransactionModalProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (!isOpen || !transaction) return null;

  const transactionDate = new Date(transaction.date);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
              transaction.type === 'income' ? 'bg-green-500' : 'bg-red-500'
            }`}>
              {transaction.type === 'income' ? (
                <TrendingUp className="w-5 h-5 text-white" />
              ) : (
                <TrendingDown className="w-5 h-5 text-white" />
              )}
            </div>
            <h2 className="text-xl font-bold text-gray-900">Transaction Details</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Transaction Details */}
        <div className="space-y-4">
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-gray-500 text-sm">Type</p>
                <p className={`font-semibold capitalize ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                  {transaction.type}
                </p>
              </div>
              <div>
                <p className="text-gray-500 text-sm">Amount</p>
                <p className={`font-semibold ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                  {transaction.type === 'income' ? '+' : '-'}{formatCurrency(Number(transaction.amount))}
                </p>
              </div>
            </div>
          </div>

          <div>
            <p className="text-gray-500 text-sm mb-2">Description</p>
            <p className="text-gray-900 font-medium">{transaction.description}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-gray-500 text-sm">Date</p>
              <p className="text-gray-900 font-medium">{transactionDate.toLocaleDateString('en-IN')}</p>
            </div>
            <div>
              <p className="text-gray-500 text-sm">Time</p>
              <p className="text-gray-900 font-medium">
                {transactionDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>

          <div>
            <p className="text-gray-500 text-sm">Month</p>
            <p className="text-gray-900 font-medium">
              {transactionDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
            </p>
          </div>

          <div>
            <p className="text-gray-500 text-sm">Created</p>
            <p className="text-gray-900 font-medium">
              {new Date(transaction.created_at).toLocaleDateString('en-IN')} at{' '}
              {new Date(transaction.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="pt-6">
          <button
            onClick={onClose}
            className="w-full px-4 py-2 bg-black hover:bg-gray-800 text-white rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}