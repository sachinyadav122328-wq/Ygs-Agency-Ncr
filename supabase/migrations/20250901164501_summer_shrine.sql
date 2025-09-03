/*
  # Financial Tracking System with INR Currency

  1. New Tables
    - `transactions` - Central transaction log for all financial activities
      - `id` (uuid, primary key)
      - `type` (text) - 'income' or 'expense'
      - `category` (text) - 'salary', 'project', 'company_payment', 'labor_expense', 'project_expense', 'other'
      - `amount` (numeric) - Amount in INR
      - `description` (text) - Transaction description
      - `reference_id` (uuid) - Reference to related entity
      - `reference_type` (text) - Type of reference ('company', 'labor', 'project', 'invoice')
      - `date` (timestamptz) - Transaction date
      - `created_at` (timestamptz)

  2. Schema Updates
    - Update all amount fields to use INR
    - Add transaction tracking for all financial operations

  3. Security
    - Enable RLS on transactions table
    - Add policies for public access
*/

-- Create transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL CHECK (type IN ('income', 'expense')),
  category text NOT NULL CHECK (category IN ('salary', 'project', 'company_payment', 'labor_expense', 'project_expense', 'other')),
  amount numeric(12,2) NOT NULL,
  description text NOT NULL,
  reference_id uuid,
  reference_type text CHECK (reference_type IN ('company', 'labor', 'project', 'invoice')),
  date timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- Add policies
CREATE POLICY "Public can manage transactions"
  ON transactions
  FOR ALL
  TO public
  USING (true)
  WITH CHECK (true);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
CREATE INDEX IF NOT EXISTS idx_transactions_reference ON transactions(reference_id, reference_type);