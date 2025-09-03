import React, { useState, useEffect } from 'react';
import {
  Save,
  X,
  Building2,
  Mail,
  Phone,
  MapPin,
  DollarSign,
  FileText,
  Palette,
  Bell,
  Moon,
  Sun,
} from 'lucide-react';
import GlassCard from '../components/ui/GlassCard';
import { supabase } from '../lib/supabase';
import type { Settings } from '../types/database';

export default function Settings() {
  const [settings, setSettings] = useState<Settings>({
    id: '',
    user_id: 'default-user',
    company_name: 'Yadav Gardening Services',
    company_email: 'admin@yadavgardening.com',
    company_phone: '+91 98765 43210',
    company_address: '123 Garden Street, Mumbai, Maharashtra 400001',
    currency: 'INR',
    tax_rate: 18,
    invoice_prefix: 'YGS',
    theme: 'light',
    notifications_enabled: true,
    auto_invoice_numbers: true,
    payment_reminders: true,
    created_at: null, // ✅ fixed
    updated_at: null, // ✅ fixed
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('settings')
        .select('*')
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        setSettings(data);
      } else {
        await createDefaultSettings();
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const createDefaultSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('settings')
        .insert([
          {
            ...settings,
            created_at: new Date().toISOString(), // ✅
            updated_at: new Date().toISOString(),
          },
        ])
        .select()
        .single();

      if (error) throw error;
      setSettings(data);
    } catch (error) {
      console.error('Error creating default settings:', error);
    }
  };

  const handleInputChange = (
    field: keyof Settings,
    value: string | number | boolean
  ) => {
    setSettings((prev) => ({ ...prev, [field]: value }));
    setHasChanges(true);

    if (field === 'theme') {
      document.documentElement.classList.toggle('dark', value === 'dark');
      document.body.style.backgroundColor =
        value === 'dark' ? '#1f2937' : '#f8fafc';
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (!settings.id) {
        const { data: newSettings, error: insertError } = await supabase
          .from('settings')
          .insert([
            {
              ...settings,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
          ])
          .select()
          .single();

        if (insertError) throw insertError;
        setSettings(newSettings);
      } else {
        const { error } = await supabase
          .from('settings')
          .update({
            ...settings,
            updated_at: new Date().toISOString(),
          })
          .eq('id', settings.id);

        if (error) throw error;
      }

      setHasChanges(false);
      alert('Settings saved successfully!');
    } catch (error) {
      console.error('Error saving settings:', error);
      alert('Error saving settings. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    loadSettings();
    setHasChanges(false);
    document.documentElement.classList.toggle(
      'dark',
      settings.theme === 'dark'
    );
    document.body.style.backgroundColor =
      settings.theme === 'dark' ? '#1f2937' : '#f8fafc';
  };

  useEffect(() => {
    document.documentElement.classList.toggle(
      'dark',
      settings.theme === 'dark'
    );
    document.body.style.backgroundColor =
      settings.theme === 'dark' ? '#1f2937' : '#f8fafc';
  }, [settings.theme]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Section */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              System Settings
            </h1>
            <p className="text-gray-600">
              Configure your agency settings and preferences
            </p>
          </div>
          <div className="flex gap-2">
            {hasChanges && (
              <button
                onClick={handleDiscard}
                className="flex items-center gap-2 border border-gray-300 text-gray-600 hover:bg-gray-50 px-4 py-2 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
                Discard
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={!hasChanges || saving}
              className="flex items-center gap-2 bg-black hover:bg-gray-800 text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>

      {/* Company Information */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard>
          <h3 className="text-xl font-semibold text-gray-900 mb-6 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-blue-600" />
            Company Information
          </h3>
          <div className="space-y-4">
            <div>
              <label className="block text-gray-700 text-sm font-medium mb-2">
                Company Name
              </label>
              <input
                type="text"
                value={settings.company_name}
                onChange={(e) =>
                  handleInputChange('company_name', e.target.value)
                }
                className="w-full px-4 py-2 bg-white border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter company name"
              />
            </div>
            <div>
              <label className="block text-gray-700 text-sm font-medium mb-2">
                <Mail className="w-4 h-4 inline mr-2" />
                Email Address
              </label>
              <input
                type="email"
                value={settings.company_email}
                onChange={(e) =>
                  handleInputChange('company_email', e.target.value)
                }
                className="w-full px-4 py-2 bg-white border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter email address"
              />
            </div>
            <div>
              <label className="block text-gray-700 text-sm font-medium mb-2">
                <Phone className="w-4 h-4 inline mr-2" />
                Phone Number
              </label>
              <input
                type="tel"
                value={settings.company_phone}
                onChange={(e) =>
                  handleInputChange('company_phone', e.target.value)
                }
                className="w-full px-4 py-2 bg-white border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter phone number"
              />
            </div>
            <div>
              <label className="block text-gray-700 text-sm font-medium mb-2">
                <MapPin className="w-4 h-4 inline mr-2" />
                Address
              </label>
              <textarea
                value={settings.company_address}
                onChange={(e) =>
                  handleInputChange('company_address', e.target.value)
                }
                className="w-full px-4 py-2 bg-white border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter company address"
                rows={3}
              />
            </div>
          </div>
        </GlassCard>

        {/* Financial Settings */}
        <GlassCard>
          <h3 className="text-xl font-semibold text-gray-900 mb-6 flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-blue-600" />
            Financial Settings
          </h3>
          <div className="space-y-4">
            <div>
              <label className="block text-gray-700 text-sm font-medium mb-2">
                Currency
              </label>
              <select
                value={settings.currency}
                onChange={(e) => handleInputChange('currency', e.target.value)}
                className="w-full px-4 py-2 bg-white border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>
            <div>
              <label className="block text-gray-700 text-sm font-medium mb-2">
                Tax Rate (%)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={settings.tax_rate}
                onChange={(e) =>
                  handleInputChange('tax_rate', parseFloat(e.target.value) || 0)
                }
                className="w-full px-4 py-2 bg-white border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter tax rate"
              />
            </div>
            <div>
              <label className="block text-gray-700 text-sm font-medium mb-2">
                <FileText className="w-4 h-4 inline mr-2" />
                Invoice Prefix
              </label>
              <input
                type="text"
                value={settings.invoice_prefix}
                onChange={(e) =>
                  handleInputChange('invoice_prefix', e.target.value)
                }
                className="w-full px-4 py-2 bg-white border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter invoice prefix"
              />
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Application Preferences */}
      <GlassCard>
        <h3 className="text-xl font-semibold text-gray-900 mb-6 flex items-center gap-2">
          <Palette className="w-5 h-5 text-blue-600" />
          Application Preferences
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-6">
            {/* Dark Mode */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {settings.theme === 'dark' ? (
                  <Moon className="w-5 h-5 text-blue-600" />
                ) : (
                  <Sun className="w-5 h-5 text-blue-600" />
                )}
                <div>
                  <p className="text-gray-900 font-medium">Dark Mode</p>
                  <p className="text-gray-600 text-sm">Switch to dark theme</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={settings.theme === 'dark'}
                  onChange={(e) =>
                    handleInputChange(
                      'theme',
                      e.target.checked ? 'dark' : 'light'
                    )
                  }
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            {/* Notifications */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-blue-600" />
                <div>
                  <p className="text-gray-900 font-medium">
                    Email Notifications
                  </p>
                  <p className="text-gray-600 text-sm">
                    Receive email alerts for important events
                  </p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={settings.notifications_enabled}
                  onChange={(e) =>
                    handleInputChange('notifications_enabled', e.target.checked)
                  }
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            {/* Auto Invoice */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-blue-600" />
                <div>
                  <p className="text-gray-900 font-medium">
                    Auto-generate Invoice Numbers
                  </p>
                  <p className="text-gray-600 text-sm">
                    Automatically create sequential invoice numbers
                  </p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={settings.auto_invoice_numbers}
                  onChange={(e) =>
                    handleInputChange('auto_invoice_numbers', e.target.checked)
                  }
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </div>

          <div className="space-y-6">
            {/* Payment Reminders */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-blue-600" />
                <div>
                  <p className="text-gray-900 font-medium">Payment Reminders</p>
                  <p className="text-gray-600 text-sm">
                    Send automatic payment reminders
                  </p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={settings.payment_reminders}
                  onChange={(e) =>
                    handleInputChange('payment_reminders', e.target.checked)
                  }
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Save Changes Bar */}
      {hasChanges && (
        <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 bg-white border border-gray-200 rounded-lg shadow-lg p-4 flex items-center gap-4 z-50">
          <p className="text-gray-900 font-medium">You have unsaved changes</p>
          <div className="flex gap-2">
            <button
              onClick={handleDiscard}
              className="px-4 py-2 border border-gray-300 text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
            >
              Discard
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 bg-black hover:bg-gray-800 text-white rounded-lg transition-colors disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
