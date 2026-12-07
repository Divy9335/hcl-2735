import { useEffect, useState } from 'react';
import { CalendarCheck, CalendarSearch, Clock } from 'lucide-react';
import { attendanceApi } from '../api/hrmsApi';
import StatusAlert from './StatusAlert';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function toIsoLocalDateTime(val) {
  if (!val) return null;
  return val.length === 16 ? `${val}:00` : val;
}

export default function AttendancePage({ activeEmployee }) {
  const today = new Date().toISOString().slice(0, 10);
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();

  const [markForm, setMarkForm] = useState({
    empId: activeEmployee?.empId ? String(activeEmployee.empId) : '',
    attendancedate: today,
    inTime: `${today}T09:00`,
    outTime: `${today}T18:00`,
    comment: 'Regular shift',
  });
  const [markStatus, setMarkStatus] = useState(null);
  const [markLoading, setMarkLoading] = useState(false);

  const [reportForm, setReportForm] = useState({
    empId: activeEmployee?.empId ? String(activeEmployee.empId) : '',
    month: String(currentMonth),
    year: String(currentYear),
  });
  const [reportData, setReportData] = useState(null);
  const [reportStatus, setReportStatus] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);

  useEffect(() => {
    if (activeEmployee?.empId) {
      const idStr = String(activeEmployee.empId);
      setMarkForm((prev) => ({ ...prev, empId: prev.empId || idStr }));
      setReportForm((prev) => ({ ...prev, empId: prev.empId || idStr }));
    }
  }, [activeEmployee]);

  const fillStandardShift = () => {
    const d = markForm.attendancedate || today;
    setMarkForm((prev) => ({
      ...prev,
      inTime: `${d}T09:00`,
      outTime: `${d}T18:00`,
    }));
  };

  const handleMarkAttendance = async (e) => {
    e.preventDefault();
    setMarkLoading(true);
    setMarkStatus(null);
    try {
      const res = await attendanceApi.markAttendance({
        empId: markForm.empId,
        attendancedate: markForm.attendancedate,
        inTime: toIsoLocalDateTime(markForm.inTime),
        outTime: toIsoLocalDateTime(markForm.outTime),
        comment: markForm.comment,
      });
      setMarkStatus({
        type: 'success',
        message: typeof res === 'string' && res ? res : 'Attendance marked successfully!',
      });
    } catch (err) {
      setMarkStatus({
        type: 'error',
        message: 'Failed to mark attendance',
        detail: err.message,
      });
    } finally {
      setMarkLoading(false);
    }
  };

  const handleFetchMonthly = async (e) => {
    e.preventDefault();
    setReportLoading(true);
    setReportStatus(null);
    setReportData(null);
    try {
      const data = await attendanceApi.getMonthlyAttendance(
        reportForm.empId,
        reportForm.month,
        reportForm.year
      );
      setReportData(data);
    } catch (err) {
      setReportStatus({
        type: 'error',
        message: 'Failed to fetch monthly attendance',
        detail: err.message,
      });
    } finally {
      setReportLoading(false);
    }
  };

  return (
    <div className="grid-2">
      {/* Mark Attendance */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <CalendarCheck size={18} color="var(--primary)" />
              Mark Daily Attendance
            </h2>
            <p className="card-subtitle">
              <span className="endpoint-tag">POST /v1/user/api/attendance/markattendance</span>
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={fillStandardShift}
          >
            <Clock size={14} /> 09:00–18:00
          </button>
        </div>

        <form onSubmit={handleMarkAttendance}>
          <div className="form-grid">
            <div className="field">
              <label>Employee ID *</label>
              <input
                type="number"
                required
                placeholder="e.g. 101"
                value={markForm.empId}
                onChange={(e) => setMarkForm({ ...markForm, empId: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Attendance Date *</label>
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
                placeholder="Optional note (e.g. Work from office)"
                value={markForm.comment}
                onChange={(e) => setMarkForm({ ...markForm, comment: e.target.value })}
              />
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={markLoading}>
              <CalendarCheck size={15} />
              {markLoading ? 'Submitting...' : 'Mark Attendance'}
            </button>
          </div>
        </form>

        {markStatus && <StatusAlert {...markStatus} />}
      </div>

      {/* Monthly Attendance */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <CalendarSearch size={18} color="var(--primary)" />
              Monthly Attendance Summary
            </h2>
            <p className="card-subtitle">
              <span className="endpoint-tag">
                GET /v1/user/api/attendance/employee/{'{empId}'}/monthly
              </span>
            </p>
          </div>
        </div>

        <form onSubmit={handleFetchMonthly}>
          <div className="form-grid-3">
            <div className="field">
              <label>Employee ID *</label>
              <input
                type="number"
                required
                placeholder="e.g. 101"
                value={reportForm.empId}
                onChange={(e) => setReportForm({ ...reportForm, empId: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Month *</label>
              <select
                value={reportForm.month}
                onChange={(e) => setReportForm({ ...reportForm, month: e.target.value })}
              >
                {MONTHS.map((m, idx) => (
                  <option key={m} value={idx + 1}>
                    {idx + 1} — {m}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Year *</label>
              <input
                type="number"
                required
                min="2000"
                max="2100"
                value={reportForm.year}
                onChange={(e) => setReportForm({ ...reportForm, year: e.target.value })}
              />
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={reportLoading}>
              <CalendarSearch size={15} />
              {reportLoading ? 'Loading...' : 'Get Monthly Attendance'}
            </button>
          </div>
        </form>

        {reportStatus && <StatusAlert {...reportStatus} />}

        {reportData && (
          <div className="kv-list">
            <div className="kv-item">
              <span>Employee</span>
              <strong>
                #{reportData.empId} — {reportData.empName}
              </strong>
            </div>
            <div className="kv-item">
              <span>Designation</span>
              <strong>{reportData.designation || '—'}</strong>
            </div>
            <div className="kv-item">
              <span>Period</span>
              <strong>
                {MONTHS[(reportData.month || 1) - 1]} {reportData.year}
              </strong>
            </div>
            <div className="kv-item">
              <span>Present Days</span>
              <strong style={{ color: 'var(--success)', fontSize: 18 }} className="tabular-nums">
                {reportData.presentDays} days
              </strong>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

