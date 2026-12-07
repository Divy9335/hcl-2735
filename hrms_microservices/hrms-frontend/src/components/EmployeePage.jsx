import { useMemo, useState } from 'react';
import {
  CalendarCheck,
  DollarSign,
  Edit3,
  LayoutGrid,
  List,
  Mail,
  Phone,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { employeeApi } from '../api/hrmsApi';
import { fmtDate, getInitials } from '../utils/format';
import ConfirmModal from './ConfirmModal';

const EMPTY_FORM = {
  empId: '',
  empName: '',
  designation: '',
  department: 'Engineering',
  stack: '',
  email: '',
  phone: '',
  joiningDate: new Date().toISOString().slice(0, 10),
  role: 'EMPLOYEE',
  status: 'ACTIVE',
  password: '',
};

export default function EmployeePage({
  employees,
  activeEmployee,
  onSelectEmployee,
  onRefreshEmployees,
  onNavigate,
  notify,
}) {
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'grid'

  // Add / Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Profile modal
  const [profileEmp, setProfileEmp] = useState(null);

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const departments = useMemo(() => {
    const set = new Set(employees.map((e) => e.department || 'Unassigned'));
    return ['ALL', ...Array.from(set)];
  }, [employees]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((emp) => {
      const dept = emp.department || 'Unassigned';
      if (deptFilter !== 'ALL' && dept !== deptFilter) return false;
      if (!q) return true;
      return (
        String(emp.empId).includes(q) ||
        (emp.empName || '').toLowerCase().includes(q) ||
        (emp.email || '').toLowerCase().includes(q) ||
        (emp.designation || '').toLowerCase().includes(q) ||
        (emp.stack || '').toLowerCase().includes(q) ||
        dept.toLowerCase().includes(q)
      );
    });
  }, [employees, search, deptFilter]);

  const openAddModal = () => {
    setEditingEmp(null);
    setForm({
      ...EMPTY_FORM,
      joiningDate: new Date().toISOString().slice(0, 10),
    });
    setModalOpen(true);
  };

  const openEditModal = (emp) => {
    setEditingEmp(emp);
    setForm({
      empId: String(emp.empId),
      empName: emp.empName || '',
      designation: emp.designation || '',
      department: emp.department || 'Engineering',
      stack: emp.stack || '',
      email: emp.email || '',
      phone: emp.phone || '',
      joiningDate: emp.joiningDate || '',
      role: emp.role || 'EMPLOYEE',
      status: emp.status || 'ACTIVE',
      password: '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingEmp) {
        const updated = await employeeApi.update(editingEmp.empId, form);
        notify('success', `Updated ${updated.empName}`);
        if (activeEmployee?.empId === updated.empId) {
          onSelectEmployee(updated);
        }
        if (profileEmp?.empId === updated.empId) {
          setProfileEmp(updated);
        }
      } else {
        const res = await employeeApi.add(form);
        const created = res.employee || res;
        notify('success', `Added ${created.empName} (#${created.empId})`);
        onSelectEmployee(created);
      }
      setModalOpen(false);
      await onRefreshEmployees();
    } catch (err) {
      notify('error', editingEmp ? 'Update failed' : 'Create failed', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await employeeApi.remove(deleteTarget.empId);
      notify('success', `Removed ${deleteTarget.empName} from directory`);
      if (activeEmployee?.empId === deleteTarget.empId) {
        onSelectEmployee(null);
      }
      if (profileEmp?.empId === deleteTarget.empId) {
        setProfileEmp(null);
      }
      setDeleteTarget(null);
      await onRefreshEmployees();
    } catch (err) {
      notify('error', 'Failed to delete employee', err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Toolbar */}
      <div className="card" style={{ padding: '16px 20px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div className="input-search-wrap" style={{ maxWidth: 380 }}>
            <Search size={16} />
            <input
              type="text"
              className="input-inline"
              placeholder="Search by ID, name, email, stack, or role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div className="tabs">
              <button
                type="button"
                className={`tab-btn ${viewMode === 'table' ? 'active' : ''}`}
                onClick={() => setViewMode('table')}
              >
                <List size={15} /> Table
              </button>
              <button
                type="button"
                className={`tab-btn ${viewMode === 'grid' ? 'active' : ''}`}
                onClick={() => setViewMode('grid')}
              >
                <LayoutGrid size={15} /> Cards
              </button>
            </div>

            <button type="button" className="btn btn-primary" onClick={openAddModal}>
              <Plus size={16} /> Add Employee
            </button>
          </div>
        </div>

        <div className="pill-row" style={{ marginTop: 14 }}>
          {departments.map((dept) => (
            <button
              key={dept}
              type="button"
              className={`pill-btn ${deptFilter === dept ? 'active' : ''}`}
              onClick={() => setDeptFilter(dept)}
            >
              {dept === 'ALL' ? `All (${employees.length})` : dept}
            </button>
          ))}
        </div>
      </div>

      {/* Directory Content */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <Users size={30} color="var(--text-muted)" />
          <h4>No employees match your filter</h4>
          <p>Try clearing the search query or add a new employee to your workforce.</p>
          <div style={{ marginTop: 14 }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={openAddModal}>
              <Plus size={14} /> Add Employee
            </button>
          </div>
        </div>
      ) : viewMode === 'table' ? (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department &amp; Role</th>
                  <th>Tech Stack</th>
                  <th>Contact</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((emp) => {
                  const isActive = activeEmployee?.empId === emp.empId;
                  return (
                    <tr key={emp.empId}>
                      <td>
                        <div
                          style={{ display: 'flex', alignItems: 'center', gap: 11, cursor: 'pointer' }}
                          onClick={() => setProfileEmp(emp)}
                        >
                          <div className={`avatar ${isActive ? 'dark' : ''}`}>
                            {getInitials(emp.empName)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700 }}>{emp.empName}</div>
                            <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                              #{emp.empId} · {emp.designation || 'Team Member'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{emp.department || 'Engineering'}</div>
                        <span className="badge badge-neutral" style={{ marginTop: 3 }}>
                          {emp.role || 'EMPLOYEE'}
                        </span>
                      </td>
                      <td>
                        <span className="badge badge-primary">{emp.stack || 'General'}</span>
                      </td>
                      <td>
                        <div style={{ fontSize: 12.5 }}>{emp.email}</div>
                        {emp.phone && (
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            {emp.phone}
                          </div>
                        )}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            emp.status === 'INACTIVE' ? 'badge-danger' : 'badge-success'
                          }`}
                        >
                          {emp.status || 'ACTIVE'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                          <button
                            type="button"
                            className={`btn btn-sm ${isActive ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={() => {
                              onSelectEmployee(emp);
                              notify('info', `Selected ${emp.empName} as active employee`);
                            }}
                            title="Set as active employee across modules"
                          >
                            <UserCheck size={14} />
                            {isActive ? 'Active' : 'Select'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm btn-icon"
                            onClick={() => openEditModal(emp)}
                            title="Edit employee"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm btn-icon"
                            onClick={() => setDeleteTarget(emp)}
                            title="Delete employee"
                            style={{ color: 'var(--danger)' }}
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
        </div>
      ) : (
        <div className="grid-3">
          {filtered.map((emp) => {
            const isActive = activeEmployee?.empId === emp.empId;
            return (
              <div className="card" key={emp.empId} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}
                    onClick={() => setProfileEmp(emp)}
                  >
                    <div className={`avatar lg ${isActive ? 'dark' : ''}`}>
                      {getInitials(emp.empName)}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>{emp.empName}</div>
                      <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                        {emp.designation || 'Employee'}
                      </div>
                      <div className="mono" style={{ fontSize: 11.5, color: 'var(--primary)' }}>
                        ID #{emp.empId}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`badge ${
                      emp.status === 'INACTIVE' ? 'badge-danger' : 'badge-success'
                    }`}
                  >
                    {emp.status || 'ACTIVE'}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span className="badge badge-neutral">{emp.department || 'Engineering'}</span>
                  <span className="badge badge-primary">{emp.stack || 'General'}</span>
                </div>

                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', display: 'grid', gap: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <Mail size={13} color="var(--text-muted)" /> {emp.email}
                  </div>
                  {emp.phone && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <Phone size={13} color="var(--text-muted)" /> {emp.phone}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${isActive ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ flex: 1 }}
                    onClick={() => onSelectEmployee(emp)}
                  >
                    <UserCheck size={14} /> {isActive ? 'Active' : 'Select'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm btn-icon"
                    onClick={() => openEditModal(emp)}
                  >
                    <Edit3 size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm btn-icon"
                    style={{ color: 'var(--danger)' }}
                    onClick={() => setDeleteTarget(emp)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Employee Modal */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingEmp ? `Edit Employee #${editingEmp.empId}` : 'Add New Employee'}</h3>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="form-grid">
                <div className="field">
                  <label>Employee ID *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    disabled={Boolean(editingEmp)}
                    placeholder="e.g. 101"
                    value={form.empId}
                    onChange={(e) => setForm({ ...form, empId: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Aarav Sharma"
                    value={form.empName}
                    onChange={(e) => setForm({ ...form, empName: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Designation *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Senior Software Engineer"
                    value={form.designation}
                    onChange={(e) => setForm({ ...form, designation: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Department</label>
                  <input
                    type="text"
                    placeholder="e.g. Engineering, HR, Finance"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Tech Stack / Skillset *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Java Spring Boot / React"
                    value={form.stack}
                    onChange={(e) => setForm({ ...form, stack: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Work Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="aarav@company.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Phone Number</label>
                  <input
                    type="text"
                    placeholder="+91 98765 43210"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Joining Date</label>
                  <input
                    type="date"
                    value={form.joiningDate}
                    onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Role</label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                  >
                    <option value="EMPLOYEE">EMPLOYEE</option>
                    <option value="MANAGER">MANAGER</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>
                <div className="field">
                  <label>Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>
                <div className="field full">
                  <label>
                    {editingEmp ? 'New Password (leave blank to keep unchanged)' : 'Password *'}
                  </label>
                  <input
                    type="password"
                    required={!editingEmp}
                    placeholder="••••••••"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-actions" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingEmp ? 'Save Changes' : 'Create Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Profile Inspector Modal */}
      {profileEmp && (
        <div className="modal-backdrop" onClick={() => setProfileEmp(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="avatar lg dark">{getInitials(profileEmp.empName)}</div>
                <div>
                  <h3 style={{ margin: 0 }}>{profileEmp.empName}</h3>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                    #{profileEmp.empId} · {profileEmp.designation}
                  </div>
                </div>
              </div>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setProfileEmp(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="kv-list">
              <div className="kv-item">
                <span>Department</span>
                <strong>{profileEmp.department || 'Engineering'}</strong>
              </div>
              <div className="kv-item">
                <span>Tech Stack</span>
                <strong>{profileEmp.stack || '—'}</strong>
              </div>
              <div className="kv-item">
                <span>Email</span>
                <strong>{profileEmp.email}</strong>
              </div>
              <div className="kv-item">
                <span>Phone</span>
                <strong>{profileEmp.phone || '—'}</strong>
              </div>
              <div className="kv-item">
                <span>Joining Date</span>
                <strong>{fmtDate(profileEmp.joiningDate)}</strong>
              </div>
              <div className="kv-item">
                <span>Role &amp; Status</span>
                <strong>
                  {profileEmp.role || 'EMPLOYEE'} · {profileEmp.status || 'ACTIVE'}
                </strong>
              </div>
            </div>

            <div className="form-actions" style={{ justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    onSelectEmployee(profileEmp);
                    setProfileEmp(null);
                    onNavigate('attendance');
                  }}
                >
                  <CalendarCheck size={14} /> Attendance
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    onSelectEmployee(profileEmp);
                    setProfileEmp(null);
                    onNavigate('payroll');
                  }}
                >
                  <DollarSign size={14} /> Payroll
                </button>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  const emp = profileEmp;
                  setProfileEmp(null);
                  openEditModal(emp);
                }}
              >
                <Edit3 size={14} /> Edit Profile
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Employee"
        message={
          deleteTarget
            ? `Are you sure you want to remove ${deleteTarget.empName} (#${deleteTarget.empId})? This will also delete their attendance logs.`
            : ''
        }
        confirmLabel="Delete Employee"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
