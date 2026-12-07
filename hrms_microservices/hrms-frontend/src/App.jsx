import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  CalendarCheck,
  DollarSign,
  LayoutDashboard,
  LogOut,
  Menu,
  Server,
  Users,
  X,
} from 'lucide-react';
import { employeeApi } from './api/hrmsApi';
import { getInitials } from './utils/format';
import LoginScreen from './components/LoginScreen';
import DashboardPage from './components/DashboardPage';
import EmployeePage from './components/EmployeePage';
import AttendancePage from './components/AttendancePage';
import PayrollPage from './components/PayrollPage';
import SettingsModal from './components/SettingsModal';
import ToastContainer from './components/ToastContainer';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', subtitle: 'Organization pulse & quick timeclock', icon: LayoutDashboard },
  { id: 'employees', label: 'Employees', subtitle: 'Directory, profiles & onboarding', icon: Users },
  { id: 'attendance', label: 'Attendance', subtitle: 'Shift logs, clock-in/out & calendar', icon: CalendarCheck },
  { id: 'payroll', label: 'Payroll', subtitle: 'Salary structures, runs & payslips', icon: DollarSign },
];

const SESSION_KEY = 'pulsehr_session';

export default function App() {
  const [session, setSession] = useState(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [employees, setEmployees] = useState([]);
  const [activeEmployee, setActiveEmployee] = useState(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [gatewayUp, setGatewayUp] = useState(null);

  const notify = useCallback((type, title, detail = '') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, title, detail }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const refreshEmployees = useCallback(async () => {
    try {
      const list = await employeeApi.getAll();
      const normalized = Array.isArray(list) ? list : [];
      setEmployees(normalized);
      setGatewayUp(true);
    } catch {
      setGatewayUp(false);
    }
  }, []);

  useEffect(() => {
    if (session) {
      refreshEmployees();
      if (session.user?.empId) {
        setActiveEmployee(session.user);
      }
    }
  }, [session, refreshEmployees]);

  const handleAuthenticated = (nextSession) => {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
    if (nextSession.user?.empId) {
      setActiveEmployee(nextSession.user);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setSession(null);
    setActiveEmployee(null);
    setActiveTab('dashboard');
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  if (!session) {
    return (
      <>
        <LoginScreen onAuthenticated={handleAuthenticated} notify={notify} />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="app-shell">
      {mobileNavOpen && (
        <div className="sidebar-backdrop" onClick={() => setMobileNavOpen(false)} />
      )}

      <aside className={`sidebar ${mobileNavOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-icon">
            <Building2 size={20} />
          </div>
          <div>
            <div className="brand-title">PulseHR</div>
            <div className="brand-sub">Workforce &amp; Payroll</div>
          </div>
        </div>

        <div className="nav-section-label">Workspace</div>
        <nav className="nav-list">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileNavOpen(false);
                }}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="user-session-card">
            <div className="avatar dark">{getInitials(session.user?.empName)}</div>
            <div className="user-session-info">
              <strong>{session.user?.empName || 'HR Admin'}</strong>
              <span>
                {session.user?.empId ? `#${session.user.empId} · ` : ''}
                {session.user?.designation || 'People Ops'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              style={{
                background: 'none',
                border: 'none',
                color: '#94a3b8',
                cursor: 'pointer',
                padding: 4,
              }}
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn btn-secondary btn-icon mobile-menu-btn"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-label="Toggle navigation"
            >
              {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <div className="topbar-title">
              <h1>{currentNav.label}</h1>
              <p>{currentNav.subtitle}</p>
            </div>
          </div>

          <div className="topbar-actions">
            {employees.length > 0 && (
              <select
                className="input-inline"
                style={{ width: 210, padding: '6px 10px', fontSize: 12.5 }}
                value={activeEmployee?.empId ? String(activeEmployee.empId) : ''}
                onChange={(e) => {
                  const found = employees.find((emp) => String(emp.empId) === e.target.value);
                  setActiveEmployee(found || null);
                }}
                title="Active employee context"
              >
                <option value="">Active Employee: None</option>
                {employees.map((emp) => (
                  <option key={emp.empId} value={String(emp.empId)}>
                    #{emp.empId} · {emp.empName}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSettingsOpen(true)}
            >
              <span className={`status-dot ${gatewayUp === false ? 'down' : 'up'}`} />
              <Server size={14} /> System
            </button>
          </div>
        </header>

        <main className="content">
          {activeTab === 'dashboard' && (
            <DashboardPage
              session={session}
              employees={employees}
              activeEmployee={activeEmployee}
              onSelectEmployee={setActiveEmployee}
              onNavigate={setActiveTab}
              notify={notify}
            />
          )}
          {activeTab === 'employees' && (
            <EmployeePage
              employees={employees}
              activeEmployee={activeEmployee}
              onSelectEmployee={setActiveEmployee}
              onRefreshEmployees={refreshEmployees}
              onNavigate={setActiveTab}
              notify={notify}
            />
          )}
          {activeTab === 'attendance' && (
            <AttendancePage
              employees={employees}
              activeEmployee={activeEmployee}
              notify={notify}
            />
          )}
          {activeTab === 'payroll' && (
            <PayrollPage
              employees={employees}
              activeEmployee={activeEmployee}
              notify={notify}
            />
          )}
        </main>
      </div>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSaved={() => {
          notify('info', 'Gateway URL updated');
          refreshEmployees();
        }}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
