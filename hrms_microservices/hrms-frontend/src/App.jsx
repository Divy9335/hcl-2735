import { useState } from 'react';
import {
  Building2,
  CalendarCheck,
  DollarSign,
  LayoutDashboard,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { getApiBaseUrl, setApiBaseUrl } from './api/hrmsApi';
import DashboardPage from './components/DashboardPage';
import EmployeePage from './components/EmployeePage';
import AttendancePage from './components/AttendancePage';
import PayrollPage from './components/PayrollPage';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Overview & Endpoints', icon: LayoutDashboard },
  { id: 'employees', label: 'Employees', icon: Users },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
  { id: 'payroll', label: 'Payroll & Salary', icon: DollarSign },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [activeEmployee, setActiveEmployee] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [gatewayUrl, setGatewayUrl] = useState(getApiBaseUrl());

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  const handleSaveGateway = (e) => {
    e.preventDefault();
    const saved = setApiBaseUrl(gatewayUrl);
    setGatewayUrl(saved);
    setShowSettings(false);
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Building2 size={20} />
          </div>
          <div>
            <div className="brand-title">HRMS Portal</div>
            <div className="brand-sub">Microservices Console</div>
          </div>
        </div>

        <nav className="nav-list">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          {activeEmployee ? (
            <div className="active-emp-pill">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Active Employee</span>
                <button
                  type="button"
                  onClick={() => setActiveEmployee(null)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                  title="Clear active employee"
                >
                  <X size={13} />
                </button>
              </div>
              <strong>
                #{activeEmployee.empId} · {activeEmployee.empName}
              </strong>
              <span style={{ fontSize: 11 }}>{activeEmployee.designation}</span>
            </div>
          ) : (
            <div style={{ marginBottom: 10 }}>
              No active employee selected. Find or add one in Employees.
            </div>
          )}
          <div>Gateway: {gatewayUrl || 'Vite Proxy (:8080)'}</div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-title">
            <h1>{currentNav.label}</h1>
            <p>
              Connected to <span className="mono">attendance-service</span> &amp;{' '}
              <span className="mono">payroll-service</span> via{' '}
              <span className="mono">hrmsApiGateway</span>
            </p>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowSettings((v) => !v)}
            >
              <Settings size={14} /> API Gateway Settings
            </button>
          </div>
        </header>

        <main className="content">
          {showSettings && (
            <div className="card" style={{ marginBottom: 20 }}>
              <div className="card-header">
                <div>
                  <h2 className="card-title">API Gateway Base URL</h2>
                  <p className="card-subtitle">
                    Leave blank to use Vite&apos;s built-in proxy to{' '}
                    <span className="mono">http://localhost:8080</span> (recommended to avoid CORS).
                  </p>
                </div>
              </div>
              <form onSubmit={handleSaveGateway} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <input
                  type="text"
                  placeholder="Blank for Vite proxy, or http://localhost:8080"
                  value={gatewayUrl}
                  onChange={(e) => setGatewayUrl(e.target.value)}
                  style={{
                    flex: 1,
                    minWidth: 260,
                    padding: '9px 12px',
                    border: '1px solid var(--border-strong)',
                    borderRadius: 8,
                    fontSize: 13.5,
                  }}
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  Save
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setGatewayUrl('');
                    setApiBaseUrl('');
                    setShowSettings(false);
                  }}
                >
                  Reset to Proxy
                </button>
              </form>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardPage activeEmployee={activeEmployee} onNavigate={setActiveTab} />
          )}
          {activeTab === 'employees' && (
            <EmployeePage
              activeEmployee={activeEmployee}
              onSelectEmployee={setActiveEmployee}
            />
          )}
          {activeTab === 'attendance' && (
            <AttendancePage activeEmployee={activeEmployee} />
          )}
          {activeTab === 'payroll' && <PayrollPage activeEmployee={activeEmployee} />}
        </main>
      </div>
    </div>
  );
}

