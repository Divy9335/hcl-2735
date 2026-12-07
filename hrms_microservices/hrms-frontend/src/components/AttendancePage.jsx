import { useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck,
  Clock,
  Edit3,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { attendanceApi } from '../api/hrmsApi';
import {
  fmtDate,
  fmtTime,
  MONTHS,
  toInputDateTime,
  toIsoLocalDateTime,
} from '../utils/format';
import ConfirmModal from './ConfirmModal';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function AttendancePage({ employees, activeEmployee, notify }) {
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);

  const [selectedEmpId, setSelectedEmpId] = useState(
    activeEmployee?.empId ? String(activeEmployee.empId) : employees[0]?.empId ? String(employees[0].empId) : ''
  );
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [year, setYear] = useState(String(now.getFullYear()));
  const [scopeAllEmployees, setScopeAllEmployees] = useState(false);

  const [monthlySummary, setMonthlySummary] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  // Quick Timeclock
  const [clockNote, setClockNote] = useState('');
  const [punchLoading, setPunchLoading] = useState(false);

  // Mark / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState(null);
  const [markForm, setMarkForm] = useState({
    empId: selectedEmpId,
    attendancedate: todayStr,
    inTime: `${todayStr}T09:00`,
    outTime: `${todayStr}T18:00`,
    comment: 'Regular shift',
  });
  const [saving, setSaving] = useState(false);

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (activeEmployee?.empId) {
      setSelectedEmpId(String(activeEmployee.empId));
    } else if (!selectedEmpId && employees[0]?.empId) {
      setSelectedEmpId(String(employees[0].empId));
    }
  }, [activeEmployee, employees]);

  const loadAttendanceData = async () => {
    setLoading(true);
    try {
      const logParams = {
        month: Number(month),
        year: Number(year),
        ...(scopeAllEmployees || !selectedEmpId ? {} : { empId: Number(selectedEmpId) }),
      };

      const promises = [attendanceApi.getLogs(logParams)];
      if (selectedEmpId) {
        promises.push(attendanceApi.getMonthlySummary(selectedEmpId, month, year));
      }

      const [logsRes, summaryRes] = await Promise.allSettled(promises);

      if (logsRes.status === 'fulfilled') {
        setLogs(Array.isArray(logsRes.value) ? logsRes.value : []);
      }
      if (summaryRes && summaryRes.status === 'fulfilled') {
        setMonthlySummary(summaryRes.value);
      } else if (!selectedEmpId) {
        setMonthlySummary(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAttendanceData();
  }, [selectedEmpId, month, year, scopeAllEmployees]);

  const selectedEmp = employees.find((e) => String(e.empId) === String(selectedEmpId));

  const todayRecordForSelected = useMemo(() => {
    if (!selectedEmpId) return null;
    return logs.find(
      (l) => String(l.empId) === String(selectedEmpId) && l.attendancedate === todayStr
    );
  }, [logs, selectedEmpId, todayStr]);

  const totalHoursInPeriod = useMemo(() => {
    return logs
      .filter((l) => (selectedEmpId ? String(l.empId) === String(selectedEmpId) : true))
      .reduce((acc, l) => acc + Number(l.workHours || 0), 0);
  }, [logs, selectedEmpId]);

  // Calendar grid cells for selected employee + month + year
  const calendarCells = useMemo(() => {
    const m = Number(month);
    const y = Number(year);
    const firstDay = new Date(y, m - 1, 1).getDay();
    const daysInMonth = new Date(y, m, 0).getDate();

    const logByDate = new Map();
    logs
      .filter((l) => !selectedEmpId || String(l.empId) === String(selectedEmpId))
      .forEach((l) => {
        if (l.attendancedate) logByDate.set(l.attendancedate, l);
      });

    const cells = [];
    for (let i = 0; i < firstDay; i++) {
      cells.push({ empty: true, key: `pad-${i}` });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({
        empty: false,
        key: iso,
        day,
        iso,
        log: logByDate.get(iso) || null,
      });
    }
    return cells;
  }, [logs, month, year, selectedEmpId]);

  const handleClockIn = async () => {
    if (!selectedEmpId) return;
    setPunchLoading(true);
    try {
      await attendanceApi.checkIn(selectedEmpId, clockNote);
      notify('success', `Checked in Employee #${selectedEmpId}`);
      setClockNote('');
      await loadAttendanceData();
    } catch (err) {
      notify('error', 'Check-in failed', err.message);
    } finally {
      setPunchLoading(false);
    }
  };

  const handleClockOut = async () => {
    if (!selectedEmpId) return;
    setPunchLoading(true);
    try {
      await attendanceApi.checkOut(selectedEmpId, clockNote);
      notify('success', `Checked out Employee #${selectedEmpId}`);
      setClockNote('');
      await loadAttendanceData();
    } catch (err) {
      notify('error', 'Check-out failed', err.message);
    } finally {
      setPunchLoading(false);
    }
  };

  const openMarkModal = (dateOverride = todayStr) => {
    setEditingLog(null);
    setMarkForm({
      empId: selectedEmpId || '',
      attendancedate: dateOverride,
      inTime: `${dateOverride}T09:00`,
      outTime: `${dateOverride}T18:00`,
      comment: 'Regular shift',
    });
    setModalOpen(true);
  };

  const openEditModal = (log) => {
    setEditingLog(log);
    setMarkForm({
      empId: String(log.empId),
      attendancedate: log.attendancedate || todayStr,
      inTime: toInputDateTime(log.inTime) || `${log.attendancedate}T09:00`,
      outTime: toInputDateTime(log.outTime) || '',
      comment: log.comment || '',
    });
    setModalOpen(true);
  };

  const handleSaveMark = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingLog) {
        await attendanceApi.update(editingLog.attendanceId, {
          attendancedate: markForm.attendancedate,
          inTime: toIsoLocalDateTime(markForm.inTime),
          outTime: toIsoLocalDateTime(markForm.outTime),
          comment: markForm.comment,
        });
        notify('success', 'Attendance record updated');
      } else {
        await attendanceApi.mark({
          empId: markForm.empId,
          attendancedate: markForm.attendancedate,
          inTime: toIsoLocalDateTime(markForm.inTime),
          outTime: toIsoLocalDateTime(markForm.outTime),
          comment: markForm.comment,
        });
        notify('success', `Attendance marked for Employee #${markForm.empId}`);
      }
      setModalOpen(false);
      await loadAttendanceData();
    } catch (err) {
      notify('error', 'Failed to save attendance', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLog = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await attendanceApi.remove(deleteTarget.attendanceId);
      notify('success', 'Attendance entry removed');
      setDeleteTarget(null);
      await loadAttendanceData();
    } catch (err) {
      notify('error', 'Delete failed', err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Filter & Actions Bar */}
      <div className="card" style={{ padding: '16px 20px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 14,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', flex: 1 }}>
            <div className="field" style={{ minWidth: 220 }}>
              <label>Employee</label>
              {employees.length > 0 ? (
                <select
                  value={selectedEmpId}
                  onChange={(e) => setSelectedEmpId(e.target.value)}
                >
                  {employees.map((emp) => (
                    <option key={emp.empId} value={String(emp.empId)}>
                      #{emp.empId} — {emp.empName}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="number"
                  placeholder="Enter Employee ID"
                  value={selectedEmpId}
                  onChange={(e) => setSelectedEmpId(e.target.value)}
                />
              )}
            </div>

            <div className="field" style={{ minWidth: 150 }}>
              <label>Month</label>
              <select value={month} onChange={(e) => setMonth(e.target.value)}>
                {MONTHS.map((m, i) => (
                  <option key={m} value={i + 1}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="field" style={{ width: 105 }}>
              <label>Year</label>
              <input
                type="number"
                min="2000"
                max="2100"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={loadAttendanceData}
              disabled={loading}
            >
              <RefreshCw size={15} /> Refresh
            </button>
            <button type="button" className="btn btn-primary" onClick={() => openMarkModal(todayStr)}>
              <Plus size={15} /> Mark Attendance
            </button>
          </div>
        </div>
      </div>

      {/* Timeclock + Monthly Calendar */}
      <div className="grid-2">
        {/* Left: Live Timeclock + Summary */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">
                  <Clock size={18} color="var(--primary)" />
                  Daily Shift Timeclock
                </h3>
                <p className="card-subtitle">
                  {selectedEmp
                    ? `${selectedEmp.empName} (#${selectedEmp.empId}) · ${todayStr}`
                    : `Today (${todayStr})`}
                </p>
              </div>
              {todayRecordForSelected ? (
                <span
                  className={`badge ${
                    todayRecordForSelected.outTime ? 'badge-success' : 'badge-primary'
                  }`}
                >
                  {todayRecordForSelected.outTime ? 'Completed' : 'Checked In'}
                </span>
              ) : (
                <span className="badge badge-neutral">Not Checked In</span>
              )}
            </div>

            <div className="field">
              <label>Shift Note (optional)</label>
              <input
                type="text"
                placeholder="e.g. Working from office / Sprint planning"
                value={clockNote}
                onChange={(e) => setClockNote(e.target.value)}
              />
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="btn btn-success"
                disabled={!selectedEmpId || punchLoading || Boolean(todayRecordForSelected?.inTime)}
                onClick={handleClockIn}
              >
                <LogIn size={15} /> Clock In Now
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={
                  !selectedEmpId ||
                  punchLoading ||
                  !todayRecordForSelected?.inTime ||
                  Boolean(todayRecordForSelected?.outTime)
                }
                onClick={handleClockOut}
              >
                <LogOut size={15} /> Clock Out Now
              </button>
            </div>

            {todayRecordForSelected && (
              <div className="kv-list" style={{ marginTop: 16 }}>
                <div className="kv-item">
                  <span>In Time</span>
                  <strong className="mono">{fmtTime(todayRecordForSelected.inTime)}</strong>
                </div>
                <div className="kv-item">
                  <span>Out Time</span>
                  <strong className="mono">{fmtTime(todayRecordForSelected.outTime)}</strong>
                </div>
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">
                  <CalendarCheck size={18} color="var(--primary)" />
                  {MONTHS[Number(month) - 1]} {year} Summary
                </h3>
                <p className="card-subtitle">Monthly attendance totals</p>
              </div>
            </div>

            <div className="grid-3">
              <div style={{ padding: 12, background: 'var(--success-soft)', borderRadius: 10 }}>
                <div style={{ fontSize: 11.5, color: '#065f46', fontWeight: 600 }}>Present Days</div>
                <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 800, color: '#047857' }}>
                  {monthlySummary?.presentDays ?? 0}
                </div>
              </div>
              <div style={{ padding: 12, background: 'var(--primary-soft)', borderRadius: 10 }}>
                <div style={{ fontSize: 11.5, color: '#3730a3', fontWeight: 600 }}>Total Hours</div>
                <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 800, color: '#3730a3' }}>
                  {totalHoursInPeriod.toFixed(1)}h
                </div>
              </div>
              <div style={{ padding: 12, background: 'var(--surface-subtle)', borderRadius: 10, border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>Avg / Day</div>
                <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 800 }}>
                  {monthlySummary?.presentDays
                    ? (totalHoursInPeriod / monthlySummary.presentDays).toFixed(1)
                    : '0.0'}
                  h
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Monthly Calendar Heatmap */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Attendance Calendar</h3>
              <p className="card-subtitle">Click any date to mark or edit attendance</p>
            </div>
            <span className="badge badge-success">
              {MONTHS[Number(month) - 1]} {year}
            </span>
          </div>

          <div className="cal-grid">
            {WEEKDAYS.map((w) => (
              <div key={w} className="cal-weekday">
                {w}
              </div>
            ))}
            {calendarCells.map((cell) =>
              cell.empty ? (
                <div key={cell.key} className="cal-cell empty" />
              ) : (
                <div
                  key={cell.key}
                  className={`cal-cell ${
                    cell.log
                      ? cell.log.status === 'CHECKED_IN'
                        ? 'active-in'
                        : 'present'
                      : ''
                  }`}
                  onClick={() => (cell.log ? openEditModal(cell.log) : openMarkModal(cell.iso))}
                  title={cell.log ? `${cell.iso}: ${cell.log.workHours || 0}h` : `Mark ${cell.iso}`}
                >
                  <span className="cal-day-num">{cell.day}</span>
                  {cell.log && (
                    <span className="cal-day-tag">
                      {cell.log.workHours ? `${cell.log.workHours}h` : 'In'}
                    </span>
                  )}
                </div>
              )
            )}
          </div>
        </div>
      </div>

      {/* Attendance Logs Table */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Attendance Logs</h3>
            <p className="card-subtitle">
              Showing {logs.length} record{logs.length === 1 ? '' : 's'} for{' '}
              {MONTHS[Number(month) - 1]} {year}
            </p>
          </div>

          <div className="tabs">
            <button
              type="button"
              className={`tab-btn ${!scopeAllEmployees ? 'active' : ''}`}
              onClick={() => setScopeAllEmployees(false)}
            >
              Selected Employee
            </button>
            <button
              type="button"
              className={`tab-btn ${scopeAllEmployees ? 'active' : ''}`}
              onClick={() => setScopeAllEmployees(true)}
            >
              All Employees
            </button>
          </div>
        </div>

        {logs.length === 0 ? (
          <div className="empty-state">
            <h4>No attendance logs found</h4>
            <p>Mark daily attendance or click a day on the calendar to create a log.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="tabular-nums">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Employee</th>
                  <th>In Time</th>
                  <th>Out Time</th>
                  <th>Hours</th>
                  <th>Comment</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.attendanceId}>
                    <td style={{ fontWeight: 600 }}>{fmtDate(log.attendancedate)}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{log.empName || `Employee #${log.empId}`}</div>
                      <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        #{log.empId}
                      </div>
                    </td>
                    <td className="mono">{fmtTime(log.inTime)}</td>
                    <td className="mono">{fmtTime(log.outTime)}</td>
                    <td style={{ fontWeight: 600 }}>
                      {log.workHours != null ? `${log.workHours} hrs` : '—'}
                    </td>
                    <td style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {log.comment || '—'}
                    </td>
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
                        {log.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm btn-icon"
                          onClick={() => openEditModal(log)}
                          title="Edit log"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm btn-icon"
                          style={{ color: 'var(--danger)' }}
                          onClick={() => setDeleteTarget(log)}
                          title="Delete log"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Mark / Edit Attendance Modal */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingLog ? 'Edit Attendance Log' : 'Mark Attendance'}</h3>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveMark}>
              <div className="form-grid">
                <div className="field">
                  <label>Employee *</label>
                  {employees.length > 0 && !editingLog ? (
                    <select
                      required
                      value={markForm.empId}
                      onChange={(e) => setMarkForm({ ...markForm, empId: e.target.value })}
                    >
                      <option value="">Select Employee</option>
                      {employees.map((emp) => (
                        <option key={emp.empId} value={String(emp.empId)}>
                          #{emp.empId} — {emp.empName}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="number"
                      required
                      disabled={Boolean(editingLog)}
                      value={markForm.empId}
                      onChange={(e) => setMarkForm({ ...markForm, empId: e.target.value })}
                    />
                  )}
                </div>

                <div className="field">
                  <label>Date *</label>
                  <input
                    type="date"
                    required
                    value={markForm.attendancedate}
                    onChange={(e) => setMarkForm({ ...markForm, attendancedate: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label>In Time</label>
                  <input
                    type="datetime-local"
                    value={markForm.inTime}
                    onChange={(e) => setMarkForm({ ...markForm, inTime: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label>Out Time</label>
                  <input
                    type="datetime-local"
                    value={markForm.outTime}
                    onChange={(e) => setMarkForm({ ...markForm, outTime: e.target.value })}
                  />
                </div>

                <div className="field full">
                  <label>Comment</label>
                  <input
                    type="text"
                    placeholder="Shift details or regularization note"
                    value={markForm.comment}
                    onChange={(e) => setMarkForm({ ...markForm, comment: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-actions" style={{ justifyContent: 'space-between' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    setMarkForm((prev) => ({
                      ...prev,
                      inTime: `${prev.attendancedate || todayStr}T09:00`,
                      outTime: `${prev.attendancedate || todayStr}T18:00`,
                    }))
                  }
                >
                  <Clock size={14} /> Fill 09:00–18:00
                </button>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Saving...' : editingLog ? 'Update Log' : 'Save Attendance'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Attendance Record"
        message={
          deleteTarget
            ? `Delete attendance log for #${deleteTarget.empId} on ${deleteTarget.attendancedate}?`
            : ''
        }
        confirmLabel="Delete Record"
        loading={deleting}
        onConfirm={handleDeleteLog}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
