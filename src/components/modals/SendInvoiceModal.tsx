import React, { useState } from 'react';
import { X, Mail, Send, FileText } from 'lucide-react';
import type { Invoice } from '../../types/database';

interface SendInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  invoice: Invoice | null;
  companyEmail: string;
}

export default function SendInvoiceModal({ isOpen, onClose, onSuccess, invoice, companyEmail }: SendInvoiceModalProps) {
  const [formData, setFormData] = useState({
    to: companyEmail,
    subject: '',
    message: '',
  });
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (invoice) {
      setFormData({
        to: companyEmail,
        subject: `Invoice ${invoice.invoice_number} - Yadav Gardening Services`,
        message: `Dear Sir/Madam,

Please find attached invoice ${invoice.invoice_number} for the amount of ₹${Number(invoice.amount).toLocaleString('en-IN')}.

Payment is due within 30 days of receipt.

Thank you for your business.

Best regards,
Yadav Gardening Services`,
      });
    }
  }, [invoice, companyEmail]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoice) return;
    
    setLoading(true);

    try {
      // In a real application, you would integrate with an email service
      // For now, we'll simulate sending and update the invoice status
      
      // Open Gmail compose with pre-filled data
      const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(formData.to)}&su=${encodeURIComponent(formData.subject)}&body=${encodeURIComponent(formData.message)}`;
      window.open(gmailUrl, '_blank');

      // Update invoice to mark as sent
      const { error } = await supabase
        .from('invoices')
        .update({
          email_sent: true,
          status: 'sent',
          updated_at: new Date().toISOString(),
        })
        .eq('id', invoice.id);

      if (error) throw error;

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error sending invoice:', error);
      alert('Error sending invoice. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !invoice) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-6 w-full max-w-2xl shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
              <Mail className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Send Invoice via Gmail</h2>
              <p className="text-sm text-gray-600">Invoice {invoice.invoice_number}</p>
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
              To Email
            </label>
            <input
              type="email"
              required
              value={formData.to}
              onChange={(e) => setFormData(prev => ({ ...prev, to: e.target.value }))}
              className="w-full px-4 py-2 bg-white border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-medium mb-2">
              Subject
            </label>
            <input
              type="text"
              required
              value={formData.subject}
              onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
              className="w-full px-4 py-2 bg-white border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-medium mb-2">
              Message
            </label>
            <textarea
              required
              value={formData.message}
              onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
              className="w-full px-4 py-2 bg-white border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={8}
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
              className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              {loading ? 'Opening Gmail...' : 'Send via Gmail'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}