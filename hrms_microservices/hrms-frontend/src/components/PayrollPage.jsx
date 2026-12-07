import { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  DollarSign,
  Edit3,
  FileText,
  History,
  Landmark,
  Play,
  Plus,
  Printer,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { payrollApi } from '../api/hrmsApi';
import { fmtCurrency, MONTHS } from '../utils/format';
import ConfirmModal from './ConfirmModal';

const EMPTY_STRUCT = {
  employeeId: '',
  basicSalary: '50000',
  hra: '20000',
  otherAllowance: '5000',
  pf: '1800',
  esi: '500',
};

export default function PayrollPage({ employees, activeEmployee, notify }) {
  const now = new Date();
  const [subTab, setSubTab] = useState('run'); // 'run' | 'structures' | 'history'

  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [year, setYear] = useState(String(now.getFullYear()));
  const [workingDays, setWorkingDays] = useState('22');

  const [structures, setStructures] = useState([]);
  const [allPayrolls, setAllPayrolls] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  // Single calculation state
  const [calcMode, setCalcMode] = useState('attendance'); // 'attendance' | 'manual'
  const [calcEmpId, setCalcEmpId] = useState(
    activeEmployee?.empId ? String(activeEmployee.empId) : employees[0]?.empId ? String(employees[0].empId) : ''
  );
  const [manualPresentDays, setManualPresentDays] = useState('20');
  const [calcLoading, setCalcLoading] = useState(false);
  const [batchLoading, setBatchLoading] = useState(false);

  // Salary structure modal
  const [structModalOpen, setStructModalOpen] = useState(false);
  const [editingStruct, setEditingStruct] = useState(null);
  const [structForm, setStructForm] = useState(EMPTY_STRUCT);
  const [structSaving, setStructSaving] = useState(false);

  // History filter & Payslip
  const [historyFilterEmpId, setHistoryFilterEmpId] = useState('ALL');
  const [payslip, setPayslip] = useState(null);

  // Delete confirm
  const [deleteConfirm, setDeleteConfirm] = useState(null); // { kind: 'structure' | 'payroll', item }
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (activeEmployee?.empId) {
      setCalcEmpId(String(activeEmployee.empId));
    } else if (!calcEmpId && employees[0]?.empId) {
      setCalcEmpId(String(employees[0].empId));
    }
  }, [activeEmployee, employees]);

  const loadPayrollData = async () => {
    setLoading(true);
    const [structRes, allRes, sumRes] = await Promise.allSettled([
      payrollApi.getAllStructures(),
      payrollApi.getAllPayrolls({}),
      payrollApi.getSummary(Number(month), Number(year)),
    ]);

    if (structRes.status === 'fulfilled') {
      setStructures(Array.isArray(structRes.value) ? structRes.value : []);
    }
    if (allRes.status === 'fulfilled') {
      setAllPayrolls(Array.isArray(allRes.value) ? allRes.value : []);
    }
    if (sumRes.status === 'fulfilled') {
      setSummary(sumRes.value);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadPayrollData();
  }, [month, year]);

  const empMap = useMemo(
    () => new Map(employees.map((e) => [Number(e.empId), e])),
    [employees]
  );

  const periodPayrollsMap = useMemo(() => {
    const map = new Map();
    allPayrolls
      .filter((p) => Number(p.month) === Number(month) && Number(p.year) === Number(year))
      .forEach((p) => map.set(Number(p.employeeId), p));
    return map;
  }, [allPayrolls, month, year]);

  const filteredHistory = useMemo(() => {
    return allPayrolls.filter((p) => {
      if (historyFilterEmpId !== 'ALL' && String(p.employeeId) !== String(historyFilterEmpId)) {
        return false;
      }
      return true;
    });
  }, [allPayrolls, historyFilterEmpId]);

  const selectedStruct = structures.find((s) => String(s.employeeId) === String(calcEmpId));

  const handleRunSingle = async (e) => {
    e.preventDefault();
    if (!calcEmpId) return;
    setCalcLoading(true);
    try {
      const result =
        calcMode === 'attendance'
          ? await payrollApi.calculateFromAttendance({
              empId: calcEmpId,
              month,
              year,
              totalWorkingDays: workingDays,
            })
          : await payrollApi.calculateManual({
              employeeId: calcEmpId,
              month,
              year,
              totalWorkingDays: workingDays,
              presentDays: manualPresentDays,
            });
      notify('success', `Payroll calculated for Employee #${result.employeeId}`);
      setPayslip(result);
      await loadPayrollData();
    } catch (err) {
      notify('error', 'Payroll calculation failed', err.message);
    } finally {
      setCalcLoading(false);
    }
  };

  const handleRunOneFromChecklist = async (employeeId) => {
    setBatchLoading(true);
    try {
      const res = await payrollApi.calculateFromAttendance({
        empId: employeeId,
        month,
        year,
        totalWorkingDays: workingDays,
      });
      notify('success', `Processed payroll for Employee #${employeeId}`, `Net: ${fmtCurrency(res.netSalary)}`);
      await loadPayrollData();
    } catch (err) {
      notify('error', `Failed for Employee #${employeeId}`, err.message);
    } finally {
      setBatchLoading(false);
    }
  };

  const handleRunAllPending = async () => {
    const pending = structures.filter((s) => !periodPayrollsMap.has(Number(s.employeeId)));
    if (pending.length === 0) {
      notify('info', 'All configured employees already processed for this period');
      return;
    }
    setBatchLoading(true);
    let ok = 0;
    let fail = 0;
    for (const s of pending) {
      try {
        await payrollApi.calculateFromAttendance({
          empId: s.employeeId,
          month,
          year,
          totalWorkingDays: workingDays,
        });
        ok++;
      } catch {
        fail++;
      }
    }
    notify(
      fail === 0 ? 'success' : 'info',
      `Batch complete: ${ok} processed${fail > 0 ? `, ${fail} failed` : ''}`
    );
    await loadPayrollData();
    setBatchLoading(false);
  };

  const openAddStructure = (prefillEmpId = '') => {
    setEditingStruct(null);
    setStructForm({
      ...EMPTY_STRUCT,
      employeeId: prefillEmpId ? String(prefillEmpId) : calcEmpId || '',
    });
    setStructModalOpen(true);
  };

  const openEditStructure = (struct) => {
    setEditingStruct(struct);
    setStructForm({
      employeeId: String(struct.employeeId),
      basicSalary: String(struct.basicSalary ?? 0),
      hra: String(struct.hra ?? 0),
      otherAllowance: String(struct.otherAllowance ?? 0),
      pf: String(struct.pf ?? 0),
      esi: String(struct.esi ?? 0),
    });
    setStructModalOpen(true);
  };

  const handleSaveStructure = async (e) => {
    e.preventDefault();
    setStructSaving(true);
    try {
      if (editingStruct) {
        await payrollApi.updateStructure(editingStruct.employeeId, structForm);
        notify('success', `Updated salary structure for Employee #${editingStruct.employeeId}`);
      } else {
        await payrollApi.addStructure(structForm);
        notify('success', `Created salary structure for Employee #${structForm.employeeId}`);
      }
      setStructModalOpen(false);
      await loadPayrollData();
    } catch (err) {
      notify('error', 'Failed to save salary structure', err.message);
    } finally {
      setStructSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      if (deleteConfirm.kind === 'structure') {
        await payrollApi.deleteStructure(deleteConfirm.item.employeeId);
        notify('success', `Deleted salary structure for #${deleteConfirm.item.employeeId}`);
      } else {
        await payrollApi.deletePayroll(deleteConfirm.item.id);
        notify('success', `Deleted payroll record #${deleteConfirm.item.id}`);
      }
      setDeleteConfirm(null);
      await loadPayrollData();
    } catch (err) {
      notify('error', 'Delete failed', err.message);
    } finally {
      setDeleting(false);
    }
  };

  const previewGross =
    Number(structForm.basicSalary || 0) +
    Number(structForm.hra || 0) +
    Number(structForm.otherAllowance || 0);
  const previewDed = Number(structForm.pf || 0) + Number(structForm.esi || 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Sub-navigation + Period Bar */}
      <div className="card" style={{ padding: '16px 20px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
            flexWrap: 'wrap',
          }}
        >
          <div className="tabs">
            <button
              type="button"
              className={`tab-btn ${subTab === 'run' ? 'active' : ''}`}
              onClick={() => setSubTab('run')}
            >
              <Calculator size={15} /> Run Payroll
            </button>
            <button
              type="button"
              className={`tab-btn ${subTab === 'structures' ? 'active' : ''}`}
              onClick={() => setSubTab('structures')}
            >
              <Landmark size={15} /> Salary Structures ({structures.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${subTab === 'history' ? 'active' : ''}`}
              onClick={() => setSubTab('history')}
            >
              <History size={15} /> Ledger &amp; Payslips ({allPayrolls.length})
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <select
              className="input-inline"
              style={{ width: 135 }}
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            >
              {MONTHS.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m}
                </option>
              ))}
            </select>
            <input
              type="number"
              className="input-inline"
              style={{ width: 90 }}
              min="2000"
              value={year}
              onChange={(e) => setYear(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={loadPayrollData}
              disabled={loading}
            >
              <RefreshCw size={14} /> Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Period Summary KPIs */}
      <div className="grid-4">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Pay Period</div>
            <div className="kpi-value" style={{ fontSize: 20 }}>
              {MONTHS[Number(month) - 1]} {year}
            </div>
            <div className="kpi-sub">{summary?.totalProcessed ?? 0} employees paid</div>
          </div>
          <div className="kpi-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
            <FileText size={19} />
          </div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Gross Payout</div>
            <div className="kpi-value tabular-nums" style={{ fontSize: 20 }}>
              {fmtCurrency(summary?.totalGross || 0)}
            </div>
            <div className="kpi-sub">Before deductions</div>
          </div>
          <div className="kpi-icon" style={{ background: 'var(--sky-soft)', color: 'var(--sky)' }}>
            <Landmark size={19} />
          </div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Total Deductions</div>
            <div className="kpi-value tabular-nums" style={{ fontSize: 20, color: 'var(--danger)' }}>
              {fmtCurrency(summary?.totalDeductions || 0)}
            </div>
            <div className="kpi-sub">Absent + PF + ESI</div>
          </div>
          <div className="kpi-icon" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}>
            <Calculator size={19} />
          </div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Net Disbursed</div>
            <div className="kpi-value tabular-nums" style={{ fontSize: 20, color: 'var(--success)' }}>
              {fmtCurrency(summary?.totalNet || 0)}
            </div>
            <div className="kpi-sub">Payable to employees</div>
          </div>
          <div className="kpi-icon" style={{ background: 'var(--success-soft)', color: 'var(--success)' }}>
            <DollarSign size={19} />
          </div>
        </div>
      </div>

      {/* TAB 1: RUN PAYROLL */}
      {subTab === 'run' && (
        <div className="grid-2">
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">
                  <Sparkles size={18} color="var(--primary)" />
                  Calculate Individual Payroll
                </h3>
                <p className="card-subtitle">
                  Fetch attendance automatically or specify present days
                </p>
              </div>
              <div className="tabs">
                <button
                  type="button"
                  className={`tab-btn ${calcMode === 'attendance' ? 'active' : ''}`}
                  onClick={() => setCalcMode('attendance')}
                >
                  Auto Attendance
                </button>
                <button
                  type="button"
                  className={`tab-btn ${calcMode === 'manual' ? 'active' : ''}`}
                  onClick={() => setCalcMode('manual')}
                >
                  Manual Days
                </button>
              </div>
            </div>

            <form onSubmit={handleRunSingle}>
              <div className="form-grid">
                <div className="field full">
                  <label>Employee *</label>
                  {employees.length > 0 ? (
                    <select
                      required
                      value={calcEmpId}
                      onChange={(e) => setCalcEmpId(e.target.value)}
                    >
                      <option value="">Select Employee</option>
                      {employees.map((emp) => (
                        <option key={emp.empId} value={String(emp.empId)}>
                          #{emp.empId} — {emp.empName} ({emp.designation})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="number"
                      required
                      placeholder="Employee ID"
                      value={calcEmpId}
                      onChange={(e) => setCalcEmpId(e.target.value)}
                    />
                  )}
                </div>

                <div className="field">
                  <label>Total Working Days *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="31"
                    value={workingDays}
                    onChange={(e) => setWorkingDays(e.target.value)}
                  />
                </div>

                {calcMode === 'manual' && (
                  <div className="field">
                    <label>Present Days *</label>
                    <input
                      type="number"
                      required
                      min="0"
                      max="31"
                      value={manualPresentDays}
                      onChange={(e) => setManualPresentDays(e.target.value)}
                    />
                  </div>
                )}
              </div>

              {selectedStruct ? (
                <div className="kv-list tabular-nums" style={{ marginTop: 14 }}>
                  <div className="kv-item">
                    <span>Configured Gross</span>
                    <strong>
                      {fmtCurrency(
                        Number(selectedStruct.basicSalary || 0) +
                          Number(selectedStruct.hra || 0) +
                          Number(selectedStruct.otherAllowance || 0)
                      )}
                    </strong>
                  </div>
                  <div className="kv-item">
                    <span>Fixed Deductions (PF + ESI)</span>
                    <strong>
                      {fmtCurrency(
                        Number(selectedStruct.pf || 0) + Number(selectedStruct.esi || 0)
                      )}
                    </strong>
                  </div>
                </div>
              ) : (
                calcEmpId && (
                  <div
                    style={{
                      marginTop: 14,
                      padding: 12,
                      borderRadius: 9,
                      background: 'var(--warning-soft)',
                      color: '#92400e',
                      fontSize: 13,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <span>No salary structure found for Employee #{calcEmpId}.</span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => openAddStructure(calcEmpId)}
                    >
                      <Plus size={14} /> Setup
                    </button>
                  </div>
                )
              )}

              <div className="form-actions">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={calcLoading || !calcEmpId}
                >
                  <Play size={15} />
                  {calcLoading ? 'Calculating...' : 'Calculate & Generate Payslip'}
                </button>
              </div>
            </form>
          </div>

          {/* Organization Checklist for Current Month */}
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">
                  {MONTHS[Number(month) - 1]} {year} Organization Checklist
                </h3>
                <p className="card-subtitle">
                  Employees with configured salary structures ({workingDays} working days)
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleRunAllPending}
                disabled={batchLoading || structures.length === 0}
              >
                <Sparkles size={14} /> Process All Pending
              </button>
            </div>

            {structures.length === 0 ? (
              <div className="empty-state">
                <h4>No salary structures configured</h4>
                <p>Add a salary structure first to enable automated payroll runs.</p>
                <div style={{ marginTop: 12 }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => openAddStructure()}
                  >
                    <Plus size={14} /> Add Salary Structure
                  </button>
                </div>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="tabular-nums">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Gross</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {structures.map((s) => {
                      const emp = empMap.get(Number(s.employeeId));
                      const existing = periodPayrollsMap.get(Number(s.employeeId));
                      const gross =
                        Number(s.basicSalary || 0) +
                        Number(s.hra || 0) +
                        Number(s.otherAllowance || 0);
                      return (
                        <tr key={s.id || s.employeeId}>
                          <td>
                            <div style={{ fontWeight: 600 }}>
                              {emp?.empName || `Employee #${s.employeeId}`}
                            </div>
                            <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                              #{s.employeeId}
                            </div>
                          </td>
                          <td>{fmtCurrency(gross)}</td>
                          <td>
                            {existing ? (
                              <span className="badge badge-success">
                                <CheckCircle2 size={12} /> Paid ({fmtCurrency(existing.netSalary)})
                              </span>
                            ) : (
                              <span className="badge badge-warning">Pending</span>
                            )}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            {existing ? (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => setPayslip(existing)}
                              >
                                <FileText size={13} /> Payslip
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                disabled={batchLoading}
                                onClick={() => handleRunOneFromChecklist(s.employeeId)}
                              >
                                <Play size={13} /> Run
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SALARY STRUCTURES */}
      {subTab === 'structures' && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Employee Salary Structures</h3>
              <p className="card-subtitle">Base compensation, allowances, and statutory deductions</p>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => openAddStructure()}>
              <Plus size={15} /> Configure Salary Structure
            </button>
          </div>

          {structures.length === 0 ? (
            <div className="empty-state">
              <h4>No salary structures found</h4>
              <p>Create a compensation package for your employees.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="tabular-nums">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Basic</th>
                    <th>HRA</th>
                    <th>Allowances</th>
                    <th>Gross</th>
                    <th>PF</th>
                    <th>ESI</th>
                    <th>Full Net</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {structures.map((s) => {
                    const emp = empMap.get(Number(s.employeeId));
                    const gross =
                      Number(s.basicSalary || 0) +
                      Number(s.hra || 0) +
                      Number(s.otherAllowance || 0);
                    const net = gross - Number(s.pf || 0) - Number(s.esi || 0);
                    return (
                      <tr key={s.id || s.employeeId}>
                        <td>
                          <div style={{ fontWeight: 600 }}>
                            {emp?.empName || `Employee #${s.employeeId}`}
                          </div>
                          <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            #{s.employeeId} {emp?.designation ? `· ${emp.designation}` : ''}
                          </div>
                        </td>
                        <td>{fmtCurrency(s.basicSalary)}</td>
                        <td>{fmtCurrency(s.hra)}</td>
                        <td>{fmtCurrency(s.otherAllowance)}</td>
                        <td style={{ fontWeight: 700 }}>{fmtCurrency(gross)}</td>
                        <td>{fmtCurrency(s.pf)}</td>
                        <td>{fmtCurrency(s.esi)}</td>
                        <td style={{ fontWeight: 700, color: 'var(--success)' }}>
                          {fmtCurrency(net)}
                        </td>
                        <td>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm btn-icon"
                              onClick={() => openEditStructure(s)}
                              title="Edit structure"
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm btn-icon"
                              style={{ color: 'var(--danger)' }}
                              onClick={() => setDeleteConfirm({ kind: 'structure', item: s })}
                              title="Delete structure"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PAYROLL HISTORY & PAYSLIPS */}
      {subTab === 'history' && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Payroll Ledger &amp; Payslips</h3>
              <p className="card-subtitle">Complete history across all processed payroll runs</p>
            </div>
            <select
              className="input-inline"
              style={{ width: 240 }}
              value={historyFilterEmpId}
              onChange={(e) => setHistoryFilterEmpId(e.target.value)}
            >
              <option value="ALL">All Employees ({allPayrolls.length})</option>
              {employees.map((emp) => (
                <option key={emp.empId} value={String(emp.empId)}>
                  #{emp.empId} — {emp.empName}
                </option>
              ))}
            </select>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="empty-state">
              <h4>No payroll records yet</h4>
              <p>Run payroll for a month to view payslips here.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="tabular-nums">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Employee</th>
                    <th>Period</th>
                    <th>Attendance</th>
                    <th>Gross</th>
                    <th>Absent Ded.</th>
                    <th>PF + ESI</th>
                    <th>Net Payable</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredHistory.map((row) => {
                    const emp = empMap.get(Number(row.employeeId));
                    return (
                      <tr key={row.id}>
                        <td className="mono">#{row.id}</td>
                        <td>
                          <div style={{ fontWeight: 600 }}>
                            {emp?.empName || `Employee #${row.employeeId}`}
                          </div>
                          <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            #{row.employeeId}
                          </div>
                        </td>
                        <td>
                          {MONTHS[(row.month || 1) - 1]} {row.year}
                        </td>
                        <td>
                          {row.presentDays}/{row.totalWorkingDays}d (Abs: {row.absentDays})
                        </td>
                        <td>{fmtCurrency(row.grossSalary)}</td>
                        <td style={{ color: 'var(--danger)' }}>
                          -{fmtCurrency(row.absentDeduction)}
                        </td>
                        <td>
                          {fmtCurrency(Number(row.pf || 0) + Number(row.esi || 0))}
                        </td>
                        <td style={{ fontWeight: 700, color: 'var(--success)' }}>
                          {fmtCurrency(row.netSalary)}
                        </td>
                        <td>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setPayslip(row)}
                            >
                              <FileText size={13} /> Payslip
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm btn-icon"
                              style={{ color: 'var(--danger)' }}
                              onClick={() => setDeleteConfirm({ kind: 'payroll', item: row })}
                              title="Delete payroll record"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Salary Structure Modal */}
      {structModalOpen && (
        <div className="modal-backdrop" onClick={() => setStructModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                {editingStruct
                  ? `Edit Salary Structure — #${editingStruct.employeeId}`
                  : 'Configure Salary Structure'}
              </h3>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setStructModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveStructure}>
              <div className="form-grid">
                <div className="field full">
                  <label>Employee *</label>
                  {employees.length > 0 && !editingStruct ? (
                    <select
                      required
                      value={structForm.employeeId}
                      onChange={(e) =>
                        setStructForm({ ...structForm, employeeId: e.target.value })
                      }
                    >
                      <option value="">Select Employee</option>
                      {employees.map((emp) => (
                        <option key={emp.empId} value={String(emp.empId)}>
                          #{emp.empId} — {emp.empName} ({emp.designation})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="number"
                      required
                      disabled={Boolean(editingStruct)}
                      value={structForm.employeeId}
                      onChange={(e) =>
                        setStructForm({ ...structForm, employeeId: e.target.value })
                      }
                    />
                  )}
                </div>

                <div className="field">
                  <label>Basic Salary *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={structForm.basicSalary}
                    onChange={(e) =>
                      setStructForm({ ...structForm, basicSalary: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <label>HRA</label>
                  <input
                    type="number"
                    step="0.01"
                    value={structForm.hra}
                    onChange={(e) => setStructForm({ ...structForm, hra: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Other Allowances</label>
                  <input
                    type="number"
                    step="0.01"
                    value={structForm.otherAllowance}
                    onChange={(e) =>
                      setStructForm({ ...structForm, otherAllowance: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <label>PF Deduction</label>
                  <input
                    type="number"
                    step="0.01"
                    value={structForm.pf}
                    onChange={(e) => setStructForm({ ...structForm, pf: e.target.value })}
                  />
                </div>
                <div className="field full">
                  <label>ESI Deduction</label>
                  <input
                    type="number"
                    step="0.01"
                    value={structForm.esi}
                    onChange={(e) => setStructForm({ ...structForm, esi: e.target.value })}
                  />
                </div>
              </div>

              <div className="kv-list tabular-nums" style={{ marginTop: 14 }}>
                <div className="kv-item">
                  <span>Estimated Gross</span>
                  <strong>{fmtCurrency(previewGross)}</strong>
                </div>
                <div className="kv-item">
                  <span>Full-Attendance Net</span>
                  <strong style={{ color: 'var(--success)' }}>
                    {fmtCurrency(previewGross - previewDed)}
                  </strong>
                </div>
              </div>

              <div className="form-actions" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setStructModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={structSaving}>
                  {structSaving ? 'Saving...' : 'Save Structure'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Enterprise Payslip Modal */}
      {payslip && (
        <div className="modal-backdrop" onClick={() => setPayslip(null)}>
          <div className="modal-card wide payslip-printable" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header no-print">
              <h3>Employee Payslip</h3>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
                  <Printer size={14} /> Print / Save PDF
                </button>
                <button type="button" className="btn btn-ghost btn-icon" onClick={() => setPayslip(null)}>
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="payslip-sheet tabular-nums">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  borderBottom: '2px solid var(--text)',
                  paddingBottom: 14,
                  marginBottom: 16,
                }}
              >
                <div>
                  <div style={{ fontSize: 19, fontWeight: 800 }}>PulseHR Technologies</div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                    Official Monthly Salary Statement
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>
                    {MONTHS[(payslip.month || 1) - 1]} {payslip.year}
                  </div>
                  <div className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    Payslip #{payslip.id}
                  </div>
                </div>
              </div>

              {(() => {
                const emp = empMap.get(Number(payslip.employeeId));
                return (
                  <div className="kv-list" style={{ marginBottom: 16 }}>
                    <div className="kv-item">
                      <span>Employee Name</span>
                      <strong>{emp?.empName || `Employee #${payslip.employeeId}`}</strong>
                    </div>
                    <div className="kv-item">
                      <span>Employee ID</span>
                      <strong className="mono">#{payslip.employeeId}</strong>
                    </div>
                    <div className="kv-item">
                      <span>Designation / Dept</span>
                      <strong>
                        {emp ? `${emp.designation} (${emp.department || 'Engineering'})` : '—'}
                      </strong>
                    </div>
                    <div className="kv-item">
                      <span>Attendance Summary</span>
                      <strong>
                        Present {payslip.presentDays} / {payslip.totalWorkingDays} days (Absent:{' '}
                        {payslip.absentDays})
                      </strong>
                    </div>
                  </div>
                );
              })()}

              <div className="table-wrap" style={{ marginBottom: 16 }}>
                <table>
                  <thead>
                    <tr>
                      <th>Component</th>
                      <th style={{ textAlign: 'right' }}>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Gross Monthly Earnings</td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>
                        {fmtCurrency(payslip.grossSalary)}
                      </td>
                    </tr>
                    <tr>
                      <td>Loss of Pay (Absent Deduction: {payslip.absentDays} days)</td>
                      <td style={{ textAlign: 'right', color: 'var(--danger)' }}>
                        -{fmtCurrency(payslip.absentDeduction)}
                      </td>
                    </tr>
                    <tr>
                      <td>Provident Fund (PF)</td>
                      <td style={{ textAlign: 'right', color: 'var(--danger)' }}>
                        -{fmtCurrency(payslip.pf)}
                      </td>
                    </tr>
                    <tr>
                      <td>Employee State Insurance (ESI)</td>
                      <td style={{ textAlign: 'right', color: 'var(--danger)' }}>
                        -{fmtCurrency(payslip.esi)}
                      </td>
                    </tr>
                    <tr style={{ background: 'var(--success-soft)' }}>
                      <td style={{ fontWeight: 800, fontSize: 15 }}>Net Salary Payable</td>
                      <td
                        style={{
                          textAlign: 'right',
                          fontWeight: 800,
                          fontSize: 17,
                          color: 'var(--success)',
                        }}
                      >
                        {fmtCurrency(payslip.netSalary)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
                <span>Generated on: {payslip.calculatedAt || 'System'}</span>
                <span>Computer-generated payslip · No signature required</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteConfirm)}
        title={
          deleteConfirm?.kind === 'structure' ? 'Delete Salary Structure' : 'Delete Payroll Record'
        }
        message={
          deleteConfirm?.kind === 'structure'
            ? `Remove salary structure for Employee #${deleteConfirm.item.employeeId}?`
            : deleteConfirm
            ? `Delete payroll slip #${deleteConfirm.item.id} for Employee #${deleteConfirm.item.employeeId}?`
            : ''
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteConfirm(null)}
      />
    </div>
  );
}
