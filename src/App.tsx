import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import MobileNavigation from './components/ui/MobileNavigation';
import Dashboard from './pages/Dashboard';
import Companies from './pages/Companies';
import Labor from './pages/Labor';
import Projects from './pages/Projects';
import Invoices from './pages/Invoices';
import Transactions from './pages/Transactions';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Overview from './pages/Overview';
import PersonalFinance from './pages/PersonalFinance';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <div className="flex">
          <Sidebar />
          <div className="flex-1 flex flex-col">
            <Header />
            <main className="flex-1 p-4 lg:p-6 pb-20 lg:pb-6">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/overview" element={<Overview />} />
                <Route path="/companies" element={<Companies />} />
                <Route path="/labor" element={<Labor />} />
                <Route path="/projects" element={<Projects />} />
                <Route path="/invoices" element={<Invoices />} />
                <Route path="/transactions" element={<Transactions />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/personal-finance" element={<PersonalFinance />} />
                <Route path="/settings" element={<Settings />} />
              </Routes>
            </main>
          </div>
        </div>
        <MobileNavigation />
      </div>
    </Router>
  );
}

export default App;