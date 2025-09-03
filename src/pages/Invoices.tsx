import React, { useState, useEffect } from 'react';
import {
  Plus,
  Eye,
  Mail,
  Download,
  FileText,
  Calendar,
  DollarSign,
  Edit,
  Trash2,
} from 'lucide-react';
import GlassCard from '../components/ui/GlassCard';
import AddInvoiceModal from '../components/modals/AddInvoiceModal';
import EditInvoiceModal from '../components/modals/EditInvoiceModal';
import SendInvoiceModal from '../components/modals/SendInvoiceModal';
import { supabase } from '../lib/supabase';
import type { Invoice } from '../types/database';

interface InvoiceWithCompany extends Invoice {
  company_name?: string;
}

export default function Invoices() {
  const [invoices, setInvoices] = useState<InvoiceWithCompany[]>([]);
  const [filteredInvoices, setFilteredInvoices] = useState<
    InvoiceWithCompany[]
  >([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showSendModal, setShowSendModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [selectedCompanyEmail, setSelectedCompanyEmail] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadInvoices();

    // Set up real-time subscription
    const subscription = supabase
      .channel('invoices_realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'invoices' },
        () => {
          loadInvoices();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    filterInvoices();
  }, [invoices, searchTerm]);

  const filterInvoices = () => {
    if (!searchTerm) {
      setFilteredInvoices(invoices);
      return;
    }

    const filtered = invoices.filter(
      (invoice) =>
        invoice.invoice_number
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        invoice.company_name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredInvoices(filtered);
  };

  const loadInvoices = async () => {
    try {
      const { data, error } = await supabase
        .from('invoices')
        .select(
          `
          *,
          companies!inner(name, email)
        `
        )
        .order('created_at', { ascending: false });

      if (error) throw error;

      const invoicesWithCompany =
        data?.map((invoice) => ({
          ...invoice,
          company_name: invoice.companies.name,
          company_email: invoice.companies.email,
        })) || [];

      setInvoices(invoicesWithCompany);
    } catch (error) {
      console.error('Error loading invoices:', error);
    } finally {
      setLoading(false);
    }
  };

  const deleteInvoice = async (id: string) => {
    if (!confirm('Are you sure you want to delete this invoice?')) return;

    try {
      const { error } = await supabase.from('invoices').delete().eq('id', id);

      if (error) throw error;
      loadInvoices();
    } catch (error) {
      console.error('Error deleting invoice:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'sent':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'overdue':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'draft':
        return 'text-gray-600 bg-gray-50 border-gray-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const handleEdit = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setShowEditModal(true);
  };

  const handleSendInvoice = (invoice: InvoiceWithCompany) => {
    setSelectedInvoice(invoice);
    setSelectedCompanyEmail(invoice.company_email || '');
    setShowSendModal(true);
  };

  const totalInvoiceValue = invoices.reduce(
    (sum, inv) => sum + Number(inv.amount),
    0
  );
  const paidInvoices = invoices.filter((inv) => inv.status === 'paid');
  const overdueInvoices = invoices.filter((inv) => inv.status === 'overdue');

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Invoices</h1>
            <p className="text-gray-600">
              Manage and track your invoices and payments
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 bg-black hover:bg-gray-800 text-white px-4 py-2 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Generate Invoice
          </button>
        </div>

        {/* Search */}
        <div>
          <div className="relative max-w-md">
            <input
              type="text"
              placeholder="Search invoices by number or company name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-4 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Invoice Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <GlassCard>
          <div className="text-center">
            <p className="text-gray-600 text-sm">Total Invoices</p>
            <p className="text-3xl font-bold text-gray-900">
              {invoices.length}
            </p>
          </div>
        </GlassCard>
        <GlassCard>
          <div className="text-center">
            <p className="text-gray-600 text-sm">Total Value</p>
            <p className="text-3xl font-bold text-blue-600">
              {formatCurrency(totalInvoiceValue)}
            </p>
          </div>
        </GlassCard>
        <GlassCard>
          <div className="text-center">
            <p className="text-gray-600 text-sm">Paid</p>
            <p className="text-3xl font-bold text-green-600">
              {paidInvoices.length}
            </p>
          </div>
        </GlassCard>
        <GlassCard>
          <div className="text-center">
            <p className="text-gray-600 text-sm">Overdue</p>
            <p className="text-3xl font-bold text-red-600">
              {overdueInvoices.length}
            </p>
          </div>
        </GlassCard>
      </div>

      {/* Invoices Table */}
      <GlassCard>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left text-gray-600 font-medium py-3 px-2">
                  Invoice #
                </th>
                <th className="text-left text-gray-600 font-medium py-3 px-2">
                  Company
                </th>
                <th className="text-left text-gray-600 font-medium py-3 px-2">
                  Amount
                </th>
                <th className="text-left text-gray-600 font-medium py-3 px-2">
                  Status
                </th>
                <th className="text-left text-gray-600 font-medium py-3 px-2">
                  Date
                </th>
                <th className="text-left text-gray-600 font-medium py-3 px-2">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredInvoices.map((invoice) => (
                <tr
                  key={invoice.id}
                  className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                >
                  <td className="py-4 px-2">
                    <span className="text-blue-600 font-medium">
                      {invoice.invoice_number}
                    </span>
                  </td>
                  <td className="py-4 px-2">
                    <span className="text-gray-900">
                      {invoice.company_name}
                    </span>
                  </td>
                  <td className="py-4 px-2">
                    <span className="text-gray-900 font-semibold">
                      {formatCurrency(Number(invoice.amount))}
                    </span>
                  </td>
                  <td className="py-4 px-2">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(
                        invoice.status
                      )}`}
                    >
                      {invoice.status.charAt(0).toUpperCase() +
                        invoice.status.slice(1)}
                    </span>
                  </td>
                  <td className="py-4 px-2">
                    <span className="text-gray-600">
                      {new Date(invoice.created_at).toLocaleDateString()}
                    </span>
                  </td>
                  <td className="py-4 px-2">
                    <div className="flex gap-2">
                      <button className="p-1 rounded bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors">
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleEdit(invoice)}
                        className="p-1 rounded bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button className="p-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-600 transition-colors">
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleSendInvoice(invoice)}
                        className="p-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-600 transition-colors"
                      >
                        <Mail className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteInvoice(invoice.id)}
                        className="p-1 rounded bg-red-50 hover:bg-red-100 text-red-600 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* Empty State */}
      {filteredInvoices.length === 0 && (
        <div className="text-center py-12">
          <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">
            No invoices found
          </h3>
          <p className="text-gray-600 mb-6">
            {searchTerm
              ? 'Try adjusting your search terms'
              : 'Start by creating your first invoice'}
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-black hover:bg-gray-800 text-white px-6 py-2 rounded-lg transition-colors"
          >
            Generate Your First Invoice
          </button>
        </div>
      )}

      {/* Modals */}
      <AddInvoiceModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={loadInvoices}
      />
      <EditInvoiceModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        onSuccess={loadInvoices}
        invoice={selectedInvoice}
      />
      <SendInvoiceModal
        isOpen={showSendModal}
        onClose={() => setShowSendModal(false)}
        onSuccess={loadInvoices}
        invoice={selectedInvoice}
        companyEmail={selectedCompanyEmail}
      />
    </div>
  );
}