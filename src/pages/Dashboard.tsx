import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, PieChart, Pie, Cell, Tooltip, LineChart, Line } from 'recharts';
import StatsCard from '../components/ui/StatsCard';
import GlassCard from '../components/ui/GlassCard';
import { DollarSign, Building2, Users, FolderOpen, FileText, TrendingUp, Calendar, Clock, CreditCard } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { DashboardStats, Transaction } from '../types/database';

const COLORS = ['#3B82F6', '#10B981', '#8B5CF6', '#F59E0B'];

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats>({
    totalIncome: 0,
    totalExpenses: 0,
    weeklyIncome: 0,
    monthlyIncome: 0,
    weeklyExpenses: 0,
    monthlyExpenses: 0,
    activeProjects: 0,
    permanentClients: 0,
    oneTimeProjects: 0,
    activeWorkers: 0,
    pendingSalaries: 0,
    paidInvoices: 0,
    unpaidInvoices: 0,
    completedProjects: 0,
  });
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  // Generate monthly data from actual transactions
  const getMonthlyData = () => {
    const monthlyData: { [key: string]: { income: number; expenses: number; month: string } } = {};
    
    recentTransactions.forEach(transaction => {
      const date = new Date(transaction.date);
      const monthKey = `${date.getFullYear()}-${date.getMonth()}`;
      const monthName = date.toLocaleDateString('en-IN', { month: 'short' });
      
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { income: 0, expenses: 0, month: monthName };
      }
      
      if (transaction.type === 'income') {
        monthlyData[monthKey].income += Number(transaction.amount);
      } else {
        monthlyData[monthKey].expenses += Number(transaction.amount);
      }
    });

    return Object.values(monthlyData).slice(-6); // Last 6 months
  };

  const getCategoryBreakdown = () => {
    const categories: { [key: string]: number } = {};
    
    recentTransactions.filter(t => t.type === 'income').forEach(transaction => {
      const category = transaction.category.replace('_', ' ');
      categories[category] = (categories[category] || 0) + Number(transaction.amount);
    });

    const total = Object.values(categories).reduce((sum, amount) => sum + amount, 0);
    
    return Object.entries(categories).map(([name, amount]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value: total > 0 ? ((amount / total) * 100).toFixed(1) : 0,
      amount,
    }));
  };

  useEffect(() => {
    loadDashboardStats();
    loadRecentTransactions();
    
    // Set up real-time subscriptions for all tables
    const subscriptions = [
      supabase
        .channel('dashboard_updates')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'companies' }, loadDashboardStats)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'labor' }, loadDashboardStats)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'side_projects' }, loadDashboardStats)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'invoices' }, loadDashboardStats)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'payments' }, loadDashboardStats)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'salary_payments' }, loadDashboardStats)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => {
          loadDashboardStats();
          loadRecentTransactions();
        })
        .subscribe(),
    ];

    return () => {
      subscriptions.forEach(sub => sub.unsubscribe());
    };
  }, []);

  const loadRecentTransactions = async () => {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .order('date', { ascending: false })
        .limit(5);

      if (error) throw error;
      setRecentTransactions(data || []);
    } catch (error) {
      console.error('Error loading recent transactions:', error);
    }
  };

  const loadDashboardStats = async () => {
    try {
      // Get all data in parallel
      const [
        { data: payments },
        { data: companies },
        { data: labor },
        { data: projects },
        { data: invoices },
        { data: laborExpenses },
        { data: projectExpenses },
        { data: salaryPayments },
        { data: transactions }
      ] = await Promise.all([
        supabase.from('payments').select('amount, date, status'),
        supabase.from('companies').select('id'),
        supabase.from('labor').select('salary_amount, salary_type'),
        supabase.from('side_projects').select('cost, profit, status'),
        supabase.from('invoices').select('amount, status'),
        supabase.from('labor_expenses').select('amount, date'),
        supabase.from('project_expenses').select('amount, date'),
        supabase.from('salary_payments').select('amount, status, created_at'),
        supabase.from('transactions').select('type, amount, date')
      ]);

      // Calculate stats
      const totalIncome = (transactions?.filter(t => t.type === 'income').reduce((sum, t) => sum + Number(t.amount), 0) || 0) +
                         (payments?.filter(p => p.status === 'paid').reduce((sum, p) => sum + Number(p.amount), 0) || 0);
      
      const totalExpenses = (transactions?.filter(t => t.type === 'expense').reduce((sum, t) => sum + Number(t.amount), 0) || 0) +
                           (laborExpenses?.reduce((sum, e) => sum + Number(e.amount), 0) || 0) +
                           (projectExpenses?.reduce((sum, e) => sum + Number(e.amount), 0) || 0);
      
      const now = new Date();
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      
      const weeklyIncome = (transactions?.filter(t => t.type === 'income' && new Date(t.date) >= oneWeekAgo).reduce((sum, t) => sum + Number(t.amount), 0) || 0) +
                          (payments?.filter(p => p.status === 'paid' && new Date(p.date) >= oneWeekAgo).reduce((sum, p) => sum + Number(p.amount), 0) || 0);
      
      const monthlyIncome = (transactions?.filter(t => t.type === 'income' && new Date(t.date) >= oneMonthAgo).reduce((sum, t) => sum + Number(t.amount), 0) || 0) +
                           (payments?.filter(p => p.status === 'paid' && new Date(p.date) >= oneMonthAgo).reduce((sum, p) => sum + Number(p.amount), 0) || 0);

      const weeklyExpenses = (transactions?.filter(t => t.type === 'expense' && new Date(t.date) >= oneWeekAgo).reduce((sum, t) => sum + Number(t.amount), 0) || 0) +
                            (laborExpenses?.filter(e => new Date(e.date) >= oneWeekAgo).reduce((sum, e) => sum + Number(e.amount), 0) || 0) +
                            (projectExpenses?.filter(e => new Date(e.date) >= oneWeekAgo).reduce((sum, e) => sum + Number(e.amount), 0) || 0);

      const monthlyExpenses = (transactions?.filter(t => t.type === 'expense' && new Date(t.date) >= oneMonthAgo).reduce((sum, t) => sum + Number(t.amount), 0) || 0) +
                             (laborExpenses?.filter(e => new Date(e.date) >= oneMonthAgo).reduce((sum, e) => sum + Number(e.amount), 0) || 0) +
                             (projectExpenses?.filter(e => new Date(e.date) >= oneMonthAgo).reduce((sum, e) => sum + Number(e.amount), 0) || 0);

      const activeProjects = projects?.filter(p => p.status === 'active').length || 0;
      const completedProjects = projects?.filter(p => p.status === 'completed').length || 0;
      const paidInvoices = invoices?.filter(i => i.status === 'paid').length || 0;
      const unpaidInvoices = invoices?.filter(i => i.status !== 'paid').length || 0;
      
      const pendingSalaries = salaryPayments?.reduce((sum, sp) => 
        sum + (sp.status === 'pending' ? Number(sp.amount) : 0), 0) || 0;

      setStats({
        totalIncome,
        totalExpenses,
        weeklyIncome,
        monthlyIncome,
        weeklyExpenses,
        monthlyExpenses,
        activeProjects,
        permanentClients: companies?.length || 0,
        oneTimeProjects: completedProjects,
        activeWorkers: labor?.length || 0,
        pendingSalaries,
        paidInvoices,
        unpaidInvoices,
        completedProjects,
      });
    } catch (error) {
      console.error('Error loading dashboard stats:', error);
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

  const incomeData = getMonthlyData();
  const categoryData = getCategoryBreakdown();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl p-6 text-white">
        <h1 className="text-3xl font-bold mb-2">Welcome back, Admin</h1>
        <p className="text-blue-100">Here's your garden maintenance agency overview for today</p>
      </div>

      {/* Financial Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <StatsCard
          title="Total Income"
          value={formatCurrency(stats.totalIncome)}
          icon={TrendingUp}
          change={{ value: `+${formatCurrency(stats.weeklyIncome)} this week`, trend: 'up' }}
          color="green"
          onClick={() => navigate('/transactions')}
        />
        <StatsCard
          title="Total Expenses"
          value={formatCurrency(stats.totalExpenses)}
          icon={DollarSign}
          change={{ value: `+${formatCurrency(stats.weeklyExpenses)} this week`, trend: 'down' }}
          color="red"
          onClick={() => navigate('/transactions')}
        />
      </div>

      {/* Business Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Active Companies"
          value={stats.permanentClients}
          icon={Building2}
          change={{ value: '+3 this month', trend: 'up' }}
          color="blue"
          onClick={() => navigate('/companies')}
        />
        <StatsCard
          title="Active Workers"
          value={stats.activeWorkers}
          icon={Users}
          change={{ value: '+2 this month', trend: 'up' }}
          color="purple"
          onClick={() => navigate('/labor')}
        />
        <StatsCard
          title="Active Projects"
          value={stats.activeProjects}
          icon={FolderOpen}
          change={{ value: '+5 this month', trend: 'up' }}
          color="orange"
          onClick={() => navigate('/projects')}
        />
        <StatsCard
          title="Pending Salaries"
          value={formatCurrency(stats.pendingSalaries)}
          icon={Clock}
          color="orange"
          onClick={() => navigate('/labor')}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Income vs Expenses Chart */}
        <GlassCard>
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Income vs Expenses (INR)</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={incomeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" stroke="#6b7280" />
                <YAxis stroke="#6b7280" tickFormatter={(value) => `₹${(value/1000)}K`} />
                <Tooltip 
                  formatter={(value) => [`₹${Number(value).toLocaleString('en-IN')}`, '']}
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    color: '#111827'
                  }} 
                />
                <Bar dataKey="income" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" fill="#EF4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* Income Sources */}
        <GlassCard>
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Income Sources</h3>
          <div className="space-y-3">
            {categoryData.map((source, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-gray-900 font-medium">{source.name}</p>
                  <p className="text-gray-600 text-sm">{source.value}% of total income</p>
                </div>
                <p className="text-green-600 font-semibold">{formatCurrency(source.amount)}</p>
              </div>
            ))}
            {categoryData.length === 0 && (
              <p className="text-gray-500 text-center py-4">No income data available</p>
            )}
          </div>
        </GlassCard>
      </div>

      {/* Recent Activity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Transactions */}
        <GlassCard>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold text-gray-900">Recent Transactions</h3>
            <button 
              onClick={() => navigate('/transactions')}
              className="text-blue-600 hover:text-blue-700 text-sm font-medium"
            >
              View All
            </button>
          </div>
          <div className="space-y-3">
            {recentTransactions.map((transaction) => (
              <div key={transaction.id} className="flex items-center justify-between py-2">
                <div>
                  <p className="text-gray-900 font-medium">{transaction.description}</p>
                  <p className="text-gray-500 text-sm capitalize">{transaction.category.replace('_', ' ')}</p>
                </div>
                <div className="text-right">
                  <p className={`font-semibold ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                    {transaction.type === 'income' ? '+' : '-'}{formatCurrency(Number(transaction.amount))}
                  </p>
                  <p className="text-gray-500 text-sm">{new Date(transaction.date).toLocaleDateString('en-IN')}</p>
                </div>
              </div>
            ))}
            {recentTransactions.length === 0 && (
              <p className="text-gray-500 text-center py-4">No recent transactions</p>
            )}
          </div>
        </GlassCard>

        {/* Pending Tasks */}
        <GlassCard>
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Pending Tasks</h3>
          <div className="space-y-3">
            <div className="flex items-center gap-3 py-2">
              <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
              <div>
                <p className="text-gray-900 font-medium">Salary Payments</p>
                <p className="text-gray-500 text-sm">{formatCurrency(stats.pendingSalaries)} pending</p>
              </div>
            </div>
            <div className="flex items-center gap-3 py-2">
              <div className="w-2 h-2 bg-red-500 rounded-full"></div>
              <div>
                <p className="text-gray-900 font-medium">Unpaid Invoices</p>
                <p className="text-gray-500 text-sm">{stats.unpaidInvoices} invoices</p>
              </div>
            </div>
            <div className="flex items-center gap-3 py-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <div>
                <p className="text-gray-900 font-medium">Active Projects</p>
                <p className="text-gray-500 text-sm">{stats.activeProjects} ongoing</p>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Quick Actions */}
        <GlassCard>
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <button 
              onClick={() => navigate('/companies')}
              className="w-full text-left p-3 border-2 border-blue-200 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4" />
                <span>Register New Company</span>
              </div>
            </button>
            <button 
              onClick={() => navigate('/labor')}
              className="w-full text-left p-3 border-2 border-blue-200 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                <span>Add Workforce Member</span>
              </div>
            </button>
            <button 
              onClick={() => navigate('/invoices')}
              className="w-full text-left p-3 border-2 border-blue-200 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                <span>Generate Invoice</span>
              </div>
            </button>
          </div>
        </GlassCard>
      </div>

      {/* Monthly Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <GlassCard>
          <div className="text-center">
            <Calendar className="w-8 h-8 text-blue-600 mx-auto mb-2" />
            <p className="text-gray-600 text-sm">Monthly Income</p>
            <p className="text-2xl font-bold text-green-600">{formatCurrency(stats.monthlyIncome)}</p>
          </div>
        </GlassCard>
        <GlassCard>
          <div className="text-center">
            <CreditCard className="w-8 h-8 text-red-600 mx-auto mb-2" />
            <p className="text-gray-600 text-sm">Monthly Expenses</p>
            <p className="text-2xl font-bold text-red-600">{formatCurrency(stats.monthlyExpenses)}</p>
          </div>
        </GlassCard>
        <GlassCard>
          <div className="text-center">
            <TrendingUp className="w-8 h-8 text-blue-600 mx-auto mb-2" />
            <p className="text-gray-600 text-sm">Net Profit</p>
            <p className="text-2xl font-bold text-blue-600">{formatCurrency(stats.monthlyIncome - stats.monthlyExpenses)}</p>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}