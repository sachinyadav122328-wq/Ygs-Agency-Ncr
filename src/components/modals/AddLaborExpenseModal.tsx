import React, { useState } from 'react';
import { X, Receipt, Calendar, DollarSign } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Labor } from '../../types/database';

interface AddLaborExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  laborer: Labor | null;
}

export default function AddLaborExpenseModal({ isOpen, onClose, onSuccess, laborer }: AddLaborExpenseModalProps) {
  const [formData, setFormData] = useState({
    purpose: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!laborer) return;
    
    setLoading(true);

    try {
      const amount = parseFloat(formData.amount);
      const expenseDate = new Date(formData.date);
      
      // Create labor expense record
      const { error: expenseError } = await supabase
        .from('labor_expenses')
        .insert([{
          labor_id: laborer.id,
          purpose: formData.purpose,
          amount,
          date: expenseDate.toISOString(),
        }]);

      if (expenseError) throw expenseError;

      // Create transaction record
      const { error: transactionError } = await supabase
        .from('transactions')
        .insert([{
          type: 'expense',
          category: 'labor_expense',
          amount,
          description: `${formData.purpose} - ${laborer.name}`,
          reference_id: laborer.id,
          reference_type: 'labor',
          date: expenseDate.toISOString(),
        }]);

      if (transactionError) throw transactionError;

      onSuccess();
      onClose();
      setFormData({
        purpose: '',
        amount: '',
        date: new Date().toISOString().split('T')[0],
      });
    } catch (error) {
      console.error('Error adding expense:', error);
      alert('Error adding expense. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !laborer) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-500 rounded-lg flex items-center justify-center">
              <Receipt className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Add Expense</h2>
              <p className="text-sm text-gray-600">{laborer.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-gray-700 text-sm font-medium mb-2">
              Purpose/Description
            </label>
            <input
              type="text"
              required
              value={formData.purpose}
              onChange={(e) => setFormData(prev => ({ ...prev, purpose: e.target.value }))}
              className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="e.g., Tools, Transport, Materials"
            />
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-medium mb-2">
              <DollarSign className="w-4 h-4 inline mr-2" />
              Amount (₹)
            </label>
            <input
              type="number"
              step="0.01"
              required
              value={formData.amount}
              onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
              className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter expense amount"
            />
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-medium mb-2">
              <Calendar className="w-4 h-4 inline mr-2" />
              Expense Date
            </label>
            <input
              type="date"
              required
              value={formData.date}
              onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
              className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-black hover:bg-gray-800 text-white rounded-lg transition-colors disabled:opacity-50"
            >
              {loading ? 'Adding...' : 'Add Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}