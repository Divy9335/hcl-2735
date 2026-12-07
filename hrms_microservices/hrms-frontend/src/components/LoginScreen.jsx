import { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  DollarSign,
  LogIn,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { employeeApi } from '../api/hrmsApi';

export default function LoginScreen({ onAuthenticated, notify }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [loginForm, setLoginForm] = useState({ identifier: '', password: '' });
  const [loginLoading, setLoginLoading] = useState(false);
  const [error, setError] = useState('');

  const [regForm, setRegForm] = useState({
    empId: '',
    empName: '',
    designation: '',
    department: 'Engineering',
    stack: '',
    email: '',
    phone: '',
    password: '',
    role: 'EMPLOYEE',
  });
  const [regLoading, setRegLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoginLoading(true);
    try {
      const res = await employeeApi.login(loginForm.identifier, loginForm.password);
      notify?.('success', res.message || 'Signed in successfully');
      onAuthenticated({
        mode: 'employee',
        user: res.employee,
      });
    } catch (err) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setRegLoading(true);
    try {
      const res = await employeeApi.add(regForm);
      const created = res.employee || res;
      notify?.('success', `Account created for ${created.empName}`);
      onAuthenticated({
        mode: 'employee',
        user: created,
      });
    } catch (err) {
      setError(err.message || 'Failed to register employee');
    } finally {
      setRegLoading(false);
    }
  };

  const handleHrAdminEnter = () => {
    notify?.('info', 'Entered HR Operations Workspace');
    onAuthenticated({
      mode: 'admin',
      user: {
        empId: null,
        empName: 'HR Administrator',
        designation: 'People Operations',
        department: 'Human Resources',
        role: 'ADMIN',
      },
    });
  };

  return (
    <div className="auth-shell">
      <section className="auth-hero">
        <div className="auth-brand">
          <div className="auth-brand-badge">
            <Building2 size={22} />
          </div>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em' }}>PulseHR</div>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>People, Attendance &amp; Payroll</div>
          </div>
        </div>

        <div className="auth-hero-copy">
          <h1>Modern workforce operations, unified in one portal.</h1>
          <p>
            Manage your entire organization across employee onboarding, real-time attendance
            tracking, salary structures, and automated monthly payroll runs.
          </p>

          <div className="auth-feature-list">
            <div className="auth-feature-item">
              <Users size={19} color="#818cf8" style={{ marginTop: 2 }} />
              <div>
                <strong>Employee Directory &amp; Profiles</strong>
                <span>Searchable org directory with department, tech stack, and role management.</span>
              </div>
            </div>
            <div className="auth-feature-item">
              <CalendarCheck size={19} color="#34d399" style={{ marginTop: 2 }} />
              <div>
                <strong>Live Timeclock &amp; Monthly Calendar</strong>
                <span>One-click check-in/out, shift hour tracking, and monthly attendance heatmaps.</span>
              </div>
            </div>
            <div className="auth-feature-item">
              <DollarSign size={19} color="#38bdf8" style={{ marginTop: 2 }} />
              <div>
                <strong>Automated Payroll &amp; Printable Payslips</strong>
                <span>Attendance-synced salary calculation with PF, ESI, and instant PDF payslips.</span>
              </div>
            </div>
          </div>
        </div>

        <div style={{ fontSize: 12, color: '#64748b' }}>
          Connected via Spring Cloud Gateway · Eureka Discovery · Attendance &amp; Payroll Services
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 21, fontWeight: 800 }}>
                {mode === 'login' ? 'Sign in to PulseHR' : 'Register Employee'}
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
                {mode === 'login'
                  ? 'Use your Employee ID or work email'
                  : 'Create an employee account in the directory'}
              </p>
            </div>
          </div>

          <div className="tabs" style={{ width: '100%', marginBottom: 18 }}>
            <button
              type="button"
              className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              <LogIn size={15} /> Sign In
            </button>
            <button
              type="button"
              className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              <UserPlus size={15} /> Register
            </button>
          </div>

          {error && (
            <div
              style={{
                background: 'var(--danger-soft)',
                color: '#991b1b',
                border: '1px solid #fecaca',
                borderRadius: 9,
                padding: '10px 12px',
                fontSize: 13,
                marginBottom: 14,
              }}
            >
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="field">
                  <label>Employee ID or Email *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 101 or aarav@company.com"
                    value={loginForm.identifier}
                    onChange={(e) => setLoginForm({ ...loginForm, identifier: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Password *</label>
                  <input
                    type="password"
                    required
                    placeholder="Enter your password"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-actions" style={{ marginTop: 20 }}>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  disabled={loginLoading}
                >
                  <LogIn size={16} />
                  {loginLoading ? 'Signing in...' : 'Sign In'}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegister}>
              <div className="form-grid">
                <div className="field">
                  <label>Employee ID *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="101"
                    value={regForm.empId}
                    onChange={(e) => setRegForm({ ...regForm, empId: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Aarav Sharma"
                    value={regForm.empName}
                    onChange={(e) => setRegForm({ ...regForm, empName: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Designation *</label>
                  <input
                    type="text"
                    required
                    placeholder="Software Engineer"
                    value={regForm.designation}
                    onChange={(e) => setRegForm({ ...regForm, designation: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Department</label>
                  <input
                    type="text"
                    placeholder="Engineering"
                    value={regForm.department}
                    onChange={(e) => setRegForm({ ...regForm, department: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Tech Stack *</label>
                  <input
                    type="text"
                    required
                    placeholder="Java / Spring / React"
                    value={regForm.stack}
                    onChange={(e) => setRegForm({ ...regForm, stack: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Role</label>
                  <select
                    value={regForm.role}
                    onChange={(e) => setRegForm({ ...regForm, role: e.target.value })}
                  >
                    <option value="EMPLOYEE">Employee</option>
                    <option value="ADMIN">HR / Admin</option>
                  </select>
                </div>
                <div className="field full">
                  <label>Work Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="aarav@company.com"
                    value={regForm.email}
                    onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                  />
                </div>
                <div className="field full">
                  <label>Password *</label>
                  <input
                    type="password"
                    required
                    placeholder="Create password"
                    value={regForm.password}
                    onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-actions">
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  disabled={regLoading}
                >
                  <UserPlus size={16} />
                  {regLoading ? 'Creating account...' : 'Create Account & Continue'}
                </button>
              </div>
            </form>
          )}

          <div
            style={{
              marginTop: 22,
              paddingTop: 18,
              borderTop: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <button
              type="button"
              className="btn btn-secondary"
              style={{ width: '100%', justifyContent: 'space-between' }}
              onClick={handleHrAdminEnter}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={16} color="var(--primary)" />
                Continue as HR Admin Workspace
              </span>
              <ArrowRight size={15} />
            </button>
            <span style={{ fontSize: 11.5, color: 'var(--text-muted)', textAlign: 'center' }}>
              Manage employees, attendance, salary structures, and payroll directly.
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
