import React, { useState } from 'react';
import { X, DollarSign, Calendar, User } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Labor } from '../../types/database';

interface SalaryPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  laborer: Labor | null;
}

export default function SalaryPaymentModal({ isOpen, onClose, onSuccess, laborer }: SalaryPaymentModalProps) {
  const [formData, setFormData] = useState({
    amount: '',
    month: new Date().toLocaleString('default', { month: 'long' }),
    year: new Date().getFullYear(),
    payment_date: new Date().toISOString().split('T')[0],
    status: 'paid' as 'paid' | 'pending',
  });
  const [loading, setLoading] = useState(false);

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!laborer) return;
    
    setLoading(true);

    try {
      const amount = parseFloat(formData.amount);
      const paymentDate = new Date(formData.payment_date);
      
      // Create salary payment record
      const { error: salaryError } = await supabase
        .from('salary_payments')
        .insert([{
          labor_id: laborer.id,
          amount,
          month: formData.month,
          year: formData.year,
          status: formData.status,
          payment_date: formData.status === 'paid' ? paymentDate.toISOString() : null,
        }]);

      if (salaryError) throw salaryError;

      // Create transaction record if paid
      if (formData.status === 'paid') {
        const { error: transactionError } = await supabase
          .from('transactions')
          .insert([{
            type: 'expense',
            category: 'salary',
            amount,
            description: `Salary payment - ${laborer.name} (${formData.month} ${formData.year})`,
            reference_id: laborer.id,
            reference_type: 'labor',
            date: paymentDate.toISOString(),
          }]);

        if (transactionError) throw transactionError;
      }

      onSuccess();
      onClose();
      setFormData({
        amount: laborer.salary_amount.toString(),
        month: new Date().toLocaleString('default', { month: 'long' }),
        year: new Date().getFullYear(),
        payment_date: new Date().toISOString().split('T')[0],
        status: 'paid',
      });
    } catch (error) {
      console.error('Error recording salary payment:', error);
      alert('Error recording salary payment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Set default amount when laborer changes
  React.useEffect(() => {
    if (laborer) {
      setFormData(prev => ({
        ...prev,
        amount: laborer.salary_amount.toString(),
      }));
    }
  }, [laborer]);

  if (!isOpen || !laborer) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Pay Salary</h2>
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
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-700 text-sm font-medium mb-2">
                Month
              </label>
              <select
                value={formData.month}
                onChange={(e) => setFormData(prev => ({ ...prev, month: e.target.value }))}
                className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {months.map((month) => (
                  <option key={month} value={month}>{month}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-gray-700 text-sm font-medium mb-2">
                Year
              </label>
              <select
                value={formData.year}
                onChange={(e) => setFormData(prev => ({ ...prev, year: parseInt(e.target.value) }))}
                className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {years.map((year) => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>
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
              placeholder="Enter salary amount"
            />
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-medium mb-2">
              <Calendar className="w-4 h-4 inline mr-2" />
              Payment Date
            </label>
            <input
              type="date"
              required
              value={formData.payment_date}
              onChange={(e) => setFormData(prev => ({ ...prev, payment_date: e.target.value }))}
              className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-medium mb-2">
              Payment Status
            </label>
            <select
              value={formData.status}
              onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as 'paid' | 'pending' }))}
              className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
            </select>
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
              {loading ? 'Recording...' : 'Record Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}