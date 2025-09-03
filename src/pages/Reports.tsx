import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Tooltip } from 'recharts';
import GlassCard from '../components/ui/GlassCard';
import { Download, TrendingUp, Calendar, DollarSign, FileText, Filter } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Transaction } from '../types/database';

export default function Reports() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTransactions();
  }, []);

  useEffect(() => {
    loadTransactions();
  }, [dateRange]);

  const loadTransactions = async () => {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .gte('date', new Date(dateRange.startDate).toISOString())
        .lte('date', new Date(dateRange.endDate + 'T23:59:59').toISOString())
        .order('date', { ascending: false });

      if (error) throw error;
      setTransactions(data || []);
    } catch (error) {
      console.error('Error loading transactions:', error);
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

  const exportToPDF = async () => {
    try {
      // Create a simple HTML report for PDF generation
      const reportContent = `
        <html>
          <head>
            <title>Financial Report - ${dateRange.startDate} to ${dateRange.endDate}</title>
            <style>
              body { font-family: Arial, sans-serif; margin: 20px; }
              .header { text-align: center; margin-bottom: 30px; }
              .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 30px; }
              .card { border: 1px solid #ddd; padding: 15px; border-radius: 8px; text-align: center; }
              .transactions { margin-top: 30px; }
              table { width: 100%; border-collapse: collapse; }
              th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
              th { background-color: #f5f5f5; }
              .income { color: #10B981; }
              .expense { color: #EF4444; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>Yadav Gardening Services</h1>
              <h2>Financial Report</h2>
              <p>Period: ${new Date(dateRange.startDate).toLocaleDateString('en-IN')} - ${new Date(dateRange.endDate).toLocaleDateString('en-IN')}</p>
            </div>
            
            <div class="summary">
              <div class="card">
                <h3>Total Income</h3>
                <p class="income">₹${getTotalIncome().toLocaleString('en-IN')}</p>
              </div>
              <div class="card">
                <h3>Total Expenses</h3>
                <p class="expense">₹${getTotalExpenses().toLocaleString('en-IN')}</p>
              </div>
              <div class="card">
                <h3>Net Profit</h3>
                <p class="${getTotalIncome() - getTotalExpenses() >= 0 ? 'income' : 'expense'}">
                  ₹${(getTotalIncome() - getTotalExpenses()).toLocaleString('en-IN')}
                </p>
              </div>
            </div>
            
            <div class="transactions">
              <h3>Transaction Details</h3>
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Category</th>
                    <th>Type</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  ${transactions.map(t => `
                    <tr>
                      <td>${new Date(t.date).toLocaleDateString('en-IN')}</td>
                      <td>${t.description}</td>
                      <td>${t.category.replace('_', ' ')}</td>
                      <td class="${t.type}">${t.type}</td>
                      <td class="${t.type}">₹${Number(t.amount).toLocaleString('en-IN')}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </body>
        </html>
      `;

      // Create and download PDF
      const blob = new Blob([reportContent], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `financial-report-${dateRange.startDate}-to-${dateRange.endDate}.html`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting report:', error);
      alert('Error exporting report. Please try again.');
    }
  };

  // Generate monthly data from transactions
  const getMonthlyData = () => {
    const monthlyData: { [key: string]: { income: number; expenses: number; month: string } } = {};
    
    transactions.forEach(transaction => {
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
    const categories: { [key: string]: { amount: number; color: string } } = {};
    
    transactions.filter(t => t.type === 'expense').forEach(transaction => {
      const category = transaction.category.replace('_', ' ');
      if (!categories[category]) {
        categories[category] = { amount: 0, color: '#3B82F6' };
      }
      categories[category].amount += Number(transaction.amount);
    });

    const colors = ['#10B981', '#3B82F6', '#8B5CF6', '#F59E0B', '#EF4444'];
    return Object.entries(categories).map(([name, data], index) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value: data.amount,
      color: colors[index % colors.length]
    }));
  };

  const getIncomeBreakdown = () => {
    const categories: { [key: string]: number } = {};
    
    transactions.filter(t => t.type === 'income').forEach(transaction => {
      const category = transaction.category.replace('_', ' ');
      categories[category] = (categories[category] || 0) + Number(transaction.amount);
    });

    return Object.entries(categories).map(([name, amount]) => ({
      category: name.charAt(0).toUpperCase() + name.slice(1),
      amount,
      percentage: ((amount / getTotalIncome()) * 100).toFixed(1)
    }));
  };

  const getTotalIncome = () => {
    return transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + Number(t.amount), 0);
  };

  const getTotalExpenses = () => {
    return transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + Number(t.amount), 0);
  };

  const monthlyData = getMonthlyData();
  const expenseBreakdown = getCategoryBreakdown();
  const incomeBreakdown = getIncomeBreakdown();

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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Financial Reports</h1>
          <p className="text-gray-600">Comprehensive insights into your business performance</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={exportToPDF}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            <Download className="w-4 h-4" />
            Export PDF
          </button>
        </div>
      </div>

      {/* Date Range Filter */}
      <GlassCard>
        <div className="flex items-center gap-4">
          <Filter className="w-5 h-5 text-blue-600" />
          <h3 className="text-lg font-semibold text-gray-900">Date Range</h3>
          <div className="flex items-center gap-4 ml-auto">
            <div>
              <label className="block text-gray-600 text-sm mb-1">From</label>
              <input
                type="date"
                value={dateRange.startDate}
                onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
                className="px-3 py-2 bg-white border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-gray-600 text-sm mb-1">To</label>
              <input
                type="date"
                value={dateRange.endDate}
                onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
                className="px-3 py-2 bg-white border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Performance Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <GlassCard>
          <div className="text-center">
            <DollarSign className="w-8 h-8 text-green-600 mx-auto mb-2" />
            <p className="text-gray-600 text-sm">Total Income</p>
            <p className="text-3xl font-bold text-green-600">{formatCurrency(getTotalIncome())}</p>
          </div>
        </GlassCard>
        <GlassCard>
          <div className="text-center">
            <TrendingUp className="w-8 h-8 text-red-600 mx-auto mb-2" />
            <p className="text-gray-600 text-sm">Total Expenses</p>
            <p className="text-3xl font-bold text-red-600">{formatCurrency(getTotalExpenses())}</p>
          </div>
        </GlassCard>
        <GlassCard>
          <div className="text-center">
            <Calendar className="w-8 h-8 text-blue-600 mx-auto mb-2" />
            <p className="text-gray-600 text-sm">Net Profit</p>
            <p className={`text-3xl font-bold ${getTotalIncome() - getTotalExpenses() >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {formatCurrency(getTotalIncome() - getTotalExpenses())}
            </p>
          </div>
        </GlassCard>
        <GlassCard>
          <div className="text-center">
            <div className="w-8 h-8 bg-gradient-to-r from-orange-400 to-red-400 rounded-full mx-auto mb-2 flex items-center justify-center">
              <span className="text-white text-sm">%</span>
            </div>
            <p className="text-gray-600 text-sm">Profit Margin</p>
            <p className="text-3xl font-bold text-orange-600">
              {getTotalIncome() > 0 ? ((getTotalIncome() - getTotalExpenses()) / getTotalIncome() * 100).toFixed(1) : 0}%
            </p>
          </div>
        </GlassCard>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Income vs Expenses Trend */}
        <GlassCard className="xl:col-span-2">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Financial Trend Analysis (INR)</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData}>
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
                <Line type="monotone" dataKey="income" stroke="#10B981" strokeWidth={3} dot={{ fill: '#10B981', strokeWidth: 2, r: 6 }} />
                <Line type="monotone" dataKey="expenses" stroke="#EF4444" strokeWidth={3} dot={{ fill: '#EF4444', strokeWidth: 2, r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* Expense Breakdown */}
        <GlassCard>
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Expense Breakdown</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={expenseBreakdown}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  dataKey="value"
                  label={({ name, value }) => `${name} ₹${(value/1000).toFixed(0)}K`}
                >
                  {expenseBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value) => [`₹${Number(value).toLocaleString('en-IN')}`, '']}
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    color: '#111827'
                  }} 
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* Income Sources */}
        <GlassCard>
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Income Sources</h3>
          <div className="space-y-3">
            {incomeBreakdown.map((source, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-gray-900 font-medium">{source.category}</p>
                  <p className="text-gray-600 text-sm">{source.percentage}% of total income</p>
                </div>
                <p className="text-green-600 font-semibold">{formatCurrency(source.amount)}</p>
              </div>
            ))}
            {incomeBreakdown.length === 0 && (
              <p className="text-gray-500 text-center py-4">No income data available</p>
            )}
          </div>
        </GlassCard>
      </div>

      {/* Export Options */}
      <GlassCard>
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Export Reports</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="flex items-center justify-center gap-2 border-2 border-green-200 text-green-600 hover:bg-green-50 py-3 px-4 rounded-lg transition-colors">
            <Download className="w-4 h-4" />
            Financial Report
          </button>
          <button className="flex items-center justify-center gap-2 border-2 border-blue-200 text-blue-600 hover:bg-blue-50 py-3 px-4 rounded-lg transition-colors">
            <Download className="w-4 h-4" />
            Labor Report
          </button>
          <button className="flex items-center justify-center gap-2 border-2 border-purple-200 text-purple-600 hover:bg-purple-50 py-3 px-4 rounded-lg transition-colors">
            <Download className="w-4 h-4" />
            Project Report
          </button>
        </div>
      </GlassCard>
    </div>
  );
}