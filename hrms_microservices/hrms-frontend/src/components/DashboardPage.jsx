import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Building,
  CalendarCheck,
  Clock,
  DollarSign,
  Landmark,
  LogIn,
  LogOut,
  RefreshCw,
  Users,
} from 'lucide-react';
import { attendanceApi, employeeApi, payrollApi } from '../api/hrmsApi';
import { fmtCurrency, fmtTime, getInitials, MONTHS } from '../utils/format';

export default function DashboardPage({
  session,
  employees,
  activeEmployee,
  onSelectEmployee,
  onNavigate,
  notify,
}) {
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const [clockText, setClockText] = useState(
    now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );
  const [stats, setStats] = useState(null);
  const [todayLogs, setTodayLogs] = useState([]);
  const [structures, setStructures] = useState([]);
  const [payrollSummary, setPayrollSummary] = useState(null);
  const [recentPayrolls, setRecentPayrolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [punchLoading, setPunchLoading] = useState(false);

  const targetEmp = activeEmployee || (session?.user?.empId ? session.user : employees[0] || null);

  useEffect(() => {
    const timer = setInterval(() => {
      setClockText(
        new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const loadDashboard = async () => {
    setLoading(true);
    const [statsRes, logsRes, structRes, sumRes, payRes] = await Promise.allSettled([
      employeeApi.getStats(),
      attendanceApi.getLogs({ date: todayStr }),
      payrollApi.getAllStructures(),
      payrollApi.getSummary(currentMonth, currentYear),
      payrollApi.getAllPayrolls({}),
    ]);

    if (statsRes.status === 'fulfilled') setStats(statsRes.value);
    if (logsRes.status === 'fulfilled') setTodayLogs(Array.isArray(logsRes.value) ? logsRes.value : []);
    if (structRes.status === 'fulfilled') setStructures(Array.isArray(structRes.value) ? structRes.value : []);
    if (sumRes.status === 'fulfilled') setPayrollSummary(sumRes.value);
    if (payRes.status === 'fulfilled') {
      const list = Array.isArray(payRes.value) ? payRes.value : [];
      setRecentPayrolls(list.slice(0, 5));
    }
    setLoading(false);
  };

  useEffect(() => {
    loadDashboard();
  }, [employees.length]);

  const targetTodayLog = targetEmp
    ? todayLogs.find((l) => Number(l.empId) === Number(targetEmp.empId))
    : null;

  const handleClockIn = async () => {
    if (!targetEmp?.empId) return;
    setPunchLoading(true);
    try {
      await attendanceApi.checkIn(targetEmp.empId, 'Quick check-in from Dashboard');
      notify('success', `${targetEmp.empName} clocked in`);
      await loadDashboard();
    } catch (err) {
      notify('error', 'Clock in failed', err.message);
    } finally {
      setPunchLoading(false);
    }
  };

  const handleClockOut = async () => {
    if (!targetEmp?.empId) return;
    setPunchLoading(true);
    try {
      await attendanceApi.checkOut(targetEmp.empId, 'Quick check-out from Dashboard');
      notify('success', `${targetEmp.empName} clocked out`);
      await loadDashboard();
    } catch (err) {
      notify('error', 'Clock out failed', err.message);
    } finally {
      setPunchLoading(false);
    }
  };

  const deptEntries = Object.entries(stats?.departmentCounts || {});
  const maxDeptCount = Math.max(1, ...deptEntries.map(([, c]) => c));

  const employeeNameById = new Map(employees.map((e) => [Number(e.empId), e.empName]));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Hero Banner with Live Timeclock */}
      <div className="hero-banner">
        <div>
          <h2>
            Welcome back, {session?.user?.empName || 'HR Team'}
          </h2>
          <p>
            {now.toLocaleDateString('en-IN', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}{' '}
            · Organization overview &amp; daily operations
          </p>
        </div>

        <div className="timeclock-box">
          <div>
            <div style={{ fontSize: 11, color: '#c7d2fe', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Live Timeclock
            </div>
            <div className="mono tabular-nums" style={{ fontSize: 22, fontWeight: 700 }}>
              {clockText}
            </div>
          </div>

          {targetEmp?.empId ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ fontSize: 12.5 }}>
                <div style={{ fontWeight: 700 }}>{targetEmp.empName}</div>
                <div style={{ color: '#c7d2fe', fontSize: 11.5 }}>
                  {targetTodayLog?.outTime
                    ? `Out at ${fmtTime(targetTodayLog.outTime)}`
                    : targetTodayLog?.inTime
                    ? `In since ${fmtTime(targetTodayLog.inTime)}`
                    : 'Not clocked in today'}
                </div>
              </div>
              {!targetTodayLog?.inTime ? (
                <button
                  type="button"
                  className="btn btn-success btn-sm"
                  onClick={handleClockIn}
                  disabled={punchLoading}
                >
                  <LogIn size={14} /> Clock In
                </button>
              ) : !targetTodayLog?.outTime ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleClockOut}
                  disabled={punchLoading}
                >
                  <LogOut size={14} /> Clock Out
                </button>
              ) : (
                <span className="badge badge-success">Shift Completed</span>
              )}
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('employees')}
            >
              Add First Employee
            </button>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid-4">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Total Workforce</div>
            <div className="kpi-value tabular-nums">{stats?.totalEmployees ?? employees.length}</div>
            <div className="kpi-sub">
              {stats?.activeEmployees ?? employees.length} active employees
            </div>
          </div>
          <div className="kpi-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
            <Users size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Present Today</div>
            <div className="kpi-value tabular-nums">{stats?.presentToday ?? todayLogs.length}</div>
            <div className="kpi-sub">
              {todayLogs.filter((l) => l.status === 'CHECKED_IN').length} currently clocked in
            </div>
          </div>
          <div className="kpi-icon" style={{ background: 'var(--success-soft)', color: 'var(--success)' }}>
            <CalendarCheck size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Salary Structures</div>
            <div className="kpi-value tabular-nums">{structures.length}</div>
            <div className="kpi-sub">
              {Math.max(0, (stats?.totalEmployees ?? employees.length) - structures.length)} pending setup
            </div>
          </div>
          <div className="kpi-icon" style={{ background: 'var(--sky-soft)', color: 'var(--sky)' }}>
            <Landmark size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">{MONTHS[currentMonth - 1]} Net Payroll</div>
            <div className="kpi-value tabular-nums" style={{ fontSize: 21 }}>
              {fmtCurrency(payrollSummary?.totalNet || 0)}
            </div>
            <div className="kpi-sub">
              {payrollSummary?.totalProcessed || 0} payslips processed
            </div>
          </div>
          <div className="kpi-icon" style={{ background: 'var(--warning-soft)', color: 'var(--warning)' }}>
            <DollarSign size={20} />
          </div>
        </div>
      </div>

      {/* Analytics Row */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <Building size={17} color="var(--primary)" />
                Department Headcount
              </h3>
              <p className="card-subtitle">Distribution across teams</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={loadDashboard}
              disabled={loading}
            >
              <RefreshCw size={14} /> Refresh
            </button>
          </div>

          {deptEntries.length === 0 ? (
            <div className="empty-state">
              <h4>No department data yet</h4>
              <p>Add employees to visualize your organization structure.</p>
            </div>
          ) : (
            <div>
              {deptEntries.map(([dept, count]) => (
                <div className="bar-row" key={dept}>
                  <div className="bar-meta">
                    <span>{dept}</span>
                    <span className="tabular-nums">{count}</span>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{ width: `${Math.round((count / maxDeptCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <DollarSign size={17} color="var(--primary)" />
                {MONTHS[currentMonth - 1]} {currentYear} Payroll Breakdown
              </h3>
              <p className="card-subtitle">Gross earnings vs deductions &amp; net disbursement</p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('payroll')}
            >
              Open Payroll <ArrowRight size={14} />
            </button>
          </div>

          <div className="kv-list tabular-nums">
            <div className="kv-item">
              <span>Total Gross</span>
              <strong>{fmtCurrency(payrollSummary?.totalGross || 0)}</strong>
            </div>
            <div className="kv-item">
              <span>Total Deductions</span>
              <strong style={{ color: 'var(--danger)' }}>
                -{fmtCurrency(payrollSummary?.totalDeductions || 0)}
              </strong>
            </div>
            <div className="kv-item">
              <span>Net Payable</span>
              <strong style={{ color: 'var(--success)', fontSize: 16 }}>
                {fmtCurrency(payrollSummary?.totalNet || 0)}
              </strong>
            </div>
            <div className="kv-item">
              <span>Processed Employees</span>
              <strong>{payrollSummary?.totalProcessed || 0}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Activity Row */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <Clock size={17} color="var(--primary)" />
                Today&apos;s Attendance Feed
              </h3>
              <p className="card-subtitle">Check-ins recorded for {todayStr}</p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('attendance')}
            >
              View All <ArrowRight size={14} />
            </button>
          </div>

          {todayLogs.length === 0 ? (
            <div className="empty-state">
              <h4>No check-ins recorded today</h4>
              <p>Use the Live Timeclock above or open Attendance to log shifts.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>In</th>
                    <th>Out</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {todayLogs.slice(0, 6).map((log) => (
                    <tr
                      key={log.attendanceId}
                      style={{ cursor: 'pointer' }}
                      onClick={() => {
                        const emp = employees.find((e) => Number(e.empId) === Number(log.empId));
                        if (emp) onSelectEmployee(emp);
                      }}
                    >
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <div className="avatar" style={{ width: 30, height: 30, fontSize: 11 }}>
                            {getInitials(log.empName)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600 }}>{log.empName}</div>
                            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                              #{log.empId}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="mono">{fmtTime(log.inTime)}</td>
                      <td className="mono">{fmtTime(log.outTime)}</td>
                      <td>
                        <span
                          className={`badge ${
                            log.status === 'COMPLETED'
                              ? 'badge-success'
                              : log.status === 'CHECKED_IN'
                              ? 'badge-primary'
                              : 'badge-neutral'
                          }`}
                        >
                          {log.status === 'CHECKED_IN' ? 'Working' : log.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <Landmark size={17} color="var(--primary)" />
                Recent Payroll Runs
              </h3>
              <p className="card-subtitle">Latest salary disbursements</p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('payroll')}
            >
              Manage <ArrowRight size={14} />
            </button>
          </div>

          {recentPayrolls.length === 0 ? (
            <div className="empty-state">
              <h4>No payroll runs yet</h4>
              <p>Configure a salary structure and run monthly payroll to see slips here.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="tabular-nums">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Period</th>
                    <th>Present</th>
                    <th>Net Salary</th>
                  </tr>
                </thead>
                <tbody>
                  {recentPayrolls.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>
                          {employeeNameById.get(Number(p.employeeId)) || `Employee #${p.employeeId}`}
                        </div>
                        <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          #{p.employeeId}
                        </div>
                      </td>
                      <td>
                        {MONTHS[(p.month || 1) - 1]?.slice(0, 3)} {p.year}
                      </td>
                      <td>
                        {p.presentDays}/{p.totalWorkingDays}d
                      </td>
                      <td style={{ fontWeight: 700, color: 'var(--success)' }}>
                        {fmtCurrency(p.netSalary)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
