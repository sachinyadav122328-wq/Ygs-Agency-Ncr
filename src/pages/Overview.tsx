import React, { useState, useEffect } from 'react';
import { Eye, Users, Building2, FolderOpen, FileText, CreditCard, Calendar, Phone, Mail, MapPin, DollarSign, TrendingUp, TrendingDown } from 'lucide-react';
import GlassCard from '../components/ui/GlassCard';
import { supabase } from '../lib/supabase';
import type { Company, Labor, SideProject, Invoice, Payment, Transaction } from '../types/database';

export default function Overview() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [labor, setLabor] = useState<Labor[]>([]);
  const [projects, setProjects] = useState<SideProject[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    try {
      const [
        companiesResult,
        laborResult,
        projectsResult,
        invoicesResult,
        paymentsResult,
        transactionsResult
      ] = await Promise.all([
        supabase.from('companies').select('*').order('created_at', { ascending: false }),
        supabase.from('labor').select('*').order('created_at', { ascending: false }),
        supabase.from('side_projects').select('*').order('created_at', { ascending: false }),
        supabase.from('invoices').select('*, companies(name)').order('created_at', { ascending: false }),
        supabase.from('payments').select('*, companies(name)').order('date', { ascending: false }),
        supabase.from('transactions').select('*').order('date', { ascending: false }).limit(10)
      ]);

      setCompanies(companiesResult.data || []);
      setLabor(laborResult.data || []);
      setProjects(projectsResult.data || []);
      setInvoices(invoicesResult.data || []);
      setPayments(paymentsResult.data || []);
      setTransactions(transactionsResult.data || []);
    } catch (error) {
      console.error('Error loading overview data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': case 'active': case 'completed':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'sent': case 'pending':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'overdue': case 'cancelled':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'draft':
        return 'text-gray-600 bg-gray-50 border-gray-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Business Overview</h1>
        <p className="text-gray-600">Comprehensive view of all business components</p>
      </div>

      {/* Companies Overview */}
      <div>
        <div className="flex items-center gap-3 mb-4">
          <Building2 className="w-6 h-6 text-blue-600" />
          <h2 className="text-2xl font-bold text-gray-900">Companies ({companies.length})</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {companies.slice(0, 6).map((company) => {
            const companyPayments = payments.filter(p => p.company_id === company.id);
            const totalPaid = companyPayments.filter(p => p.status === 'paid').reduce((sum, p) => sum + Number(p.amount), 0);
            const lastPayment = companyPayments[0];

            return (
              <GlassCard key={company.id} hover>
                <div className="space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{company.name}</h3>
                      <p className="text-gray-600">{company.contact_person}</p>
                    </div>
                    <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                      <Building2 className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2 text-gray-600">
                      <Mail className="w-4 h-4" />
                      <span>{company.email}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <Phone className="w-4 h-4" />
                      <span>{company.phone}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <MapPin className="w-4 h-4" />
                      <span>{company.location}</span>
                    </div>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-gray-500">Total Paid</p>
                        <p className="text-green-600 font-semibold">{formatCurrency(totalPaid)}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Last Payment</p>
                        <p className="text-gray-900">{lastPayment ? new Date(lastPayment.date).toLocaleDateString('en-IN') : 'None'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {company.services.slice(0, 3).map((service, index) => (
                      <span key={index} className="px-2 py-1 bg-blue-50 text-blue-600 text-xs rounded-full border border-blue-200">
                        {service}
                      </span>
                    ))}
                    {company.services.length > 3 && (
                      <span className="px-2 py-1 bg-gray-50 text-gray-600 text-xs rounded-full border border-gray-200">
                        +{company.services.length - 3} more
                      </span>
                    )}
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      </div>

      {/* Workforce Overview */}
      <div>
        <div className="flex items-center gap-3 mb-4">
          <Users className="w-6 h-6 text-blue-600" />
          <h2 className="text-2xl font-bold text-gray-900">Workforce ({labor.length})</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {labor.slice(0, 6).map((worker) => (
            <GlassCard key={worker.id} hover>
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    {worker.photo_url ? (
                      <img src={worker.photo_url} alt={worker.name} className="w-12 h-12 rounded-full object-cover" />
                    ) : (
                      <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center">
                        <span className="text-white font-semibold">
                          {worker.name.split(' ').map(n => n[0]).join('')}
                        </span>
                      </div>
                    )}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{worker.name}</h3>
                      <p className="text-blue-600 text-sm">{worker.role}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-gray-600">
                    <Phone className="w-4 h-4" />
                    <span>{worker.phone}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <MapPin className="w-4 h-4" />
                    <span className="truncate">{worker.address}</span>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500">Salary Type</p>
                      <p className="text-gray-900 capitalize">{worker.salary_type}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Amount</p>
                      <p className="text-gray-900 font-semibold">{formatCurrency(Number(worker.salary_amount))}</p>
                    </div>
                  </div>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      </div>

      {/* Projects Overview */}
      <div>
        <div className="flex items-center gap-3 mb-4">
          <FolderOpen className="w-6 h-6 text-blue-600" />
          <h2 className="text-2xl font-bold text-gray-900">Projects ({projects.length})</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.slice(0, 6).map((project) => (
            <GlassCard key={project.id} hover>
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{project.name}</h3>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(project.status)}`}>
                      {project.status.charAt(0).toUpperCase() + project.status.slice(1)}
                    </span>
                  </div>
                  <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
                    <FolderOpen className="w-4 h-4 text-white" />
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-gray-600">
                    <MapPin className="w-4 h-4" />
                    <span>{project.location}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <Calendar className="w-4 h-4" />
                    <span>{new Date(project.start_date).toLocaleDateString('en-IN')}</span>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500">Revenue</p>
                      <p className="text-green-600 font-semibold">{formatCurrency(Number(project.profit))}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Cost</p>
                      <p className="text-red-600 font-semibold">{formatCurrency(Number(project.cost))}</p>
                    </div>
                  </div>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      </div>

      {/* Invoices Overview */}
      <div>
        <div className="flex items-center gap-3 mb-4">
          <FileText className="w-6 h-6 text-blue-600" />
          <h2 className="text-2xl font-bold text-gray-900">Recent Invoices ({invoices.length})</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {invoices.slice(0, 6).map((invoice) => (
            <GlassCard key={invoice.id} hover>
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-blue-600">{invoice.invoice_number}</h3>
                    <p className="text-gray-600">{invoice.companies?.name}</p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(invoice.status)}`}>
                    {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                  </span>
                </div>

                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500">Amount</p>
                      <p className="text-gray-900 font-semibold">{formatCurrency(Number(invoice.amount))}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Created</p>
                      <p className="text-gray-900">{new Date(invoice.created_at).toLocaleDateString('en-IN')}</p>
                    </div>
                  </div>
                </div>

                <div className="text-sm text-gray-600">
                  <p>{invoice.items.length} item{invoice.items.length !== 1 ? 's' : ''}</p>
                  <p>Email {invoice.email_sent ? 'sent' : 'not sent'}</p>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      </div>

      {/* Recent Transactions Overview */}
      <div>
        <div className="flex items-center gap-3 mb-4">
          <CreditCard className="w-6 h-6 text-blue-600" />
          <h2 className="text-2xl font-bold text-gray-900">Recent Transactions</h2>
        </div>
        <GlassCard>
          <div className="space-y-3">
            {transactions.map((transaction) => (
              <div key={transaction.id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-b-0">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    transaction.type === 'income' ? 'bg-green-50' : 'bg-red-50'
                  }`}>
                    {transaction.type === 'income' ? (
                      <TrendingUp className={`w-5 h-5 ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`} />
                    ) : (
                      <TrendingDown className={`w-5 h-5 ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`} />
                    )}
                  </div>
                  <div>
                    <p className="text-gray-900 font-medium">{transaction.description}</p>
                    <p className="text-gray-500 text-sm capitalize">{transaction.category.replace('_', ' ')}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-semibold ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                    {transaction.type === 'income' ? '+' : '-'}{formatCurrency(Number(transaction.amount))}
                  </p>
                  <p className="text-gray-500 text-sm">{new Date(transaction.date).toLocaleDateString('en-IN')}</p>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <GlassCard>
          <div className="text-center">
            <Building2 className="w-8 h-8 text-blue-600 mx-auto mb-2" />
            <p className="text-gray-600 text-sm">Active Companies</p>
            <p className="text-3xl font-bold text-gray-900">{companies.length}</p>
          </div>
        </GlassCard>
        <GlassCard>
          <div className="text-center">
            <Users className="w-8 h-8 text-purple-600 mx-auto mb-2" />
            <p className="text-gray-600 text-sm">Workforce Members</p>
            <p className="text-3xl font-bold text-gray-900">{labor.length}</p>
          </div>
        </GlassCard>
        <GlassCard>
          <div className="text-center">
            <FolderOpen className="w-8 h-8 text-orange-600 mx-auto mb-2" />
            <p className="text-gray-600 text-sm">Active Projects</p>
            <p className="text-3xl font-bold text-gray-900">{projects.filter(p => p.status === 'active').length}</p>
          </div>
        </GlassCard>
        <GlassCard>
          <div className="text-center">
            <FileText className="w-8 h-8 text-green-600 mx-auto mb-2" />
            <p className="text-gray-600 text-sm">Total Invoices</p>
            <p className="text-3xl font-bold text-gray-900">{invoices.length}</p>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}