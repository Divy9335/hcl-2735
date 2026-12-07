import { useState } from 'react';
import { LogIn, Search, UserCheck, UserPlus } from 'lucide-react';
import { employeeApi } from '../api/hrmsApi';
import StatusAlert from './StatusAlert';

export default function EmployeePage({ activeEmployee, onSelectEmployee }) {
  // Add Employee form state
  const [newEmp, setNewEmp] = useState({
    empId: '',
    empName: '',
    designation: '',
    stack: '',
    email: '',
    password: '',
  });
  const [addStatus, setAddStatus] = useState(null);
  const [addLoading, setAddLoading] = useState(false);

  // Find Employee by ID state
  const [searchId, setSearchId] = useState(activeEmployee?.empId ? String(activeEmployee.empId) : '');
  const [foundEmployee, setFoundEmployee] = useState(null);
  const [searchStatus, setSearchStatus] = useState(null);
  const [searchLoading, setSearchLoading] = useState(false);

  // Login state
  const [loginForm, setLoginForm] = useState({ empid: '', password: '' });
  const [loginStatus, setLoginStatus] = useState(null);
  const [loginLoading, setLoginLoading] = useState(false);

  const handleAddEmployee = async (e) => {
    e.preventDefault();
    setAddLoading(true);
    setAddStatus(null);
    try {
      const res = await employeeApi.addEmployee(newEmp);
      setAddStatus({
        type: 'success',
        message: typeof res === 'string' && res ? res : 'Employee added successfully',
      });
      onSelectEmployee({
        empId: Number(newEmp.empId),
        empName: newEmp.empName,
        designation: newEmp.designation,
        stack: newEmp.stack,
        email: newEmp.email,
      });
      setSearchId(String(newEmp.empId));
    } catch (err) {
      setAddStatus({ type: 'error', message: 'Failed to add employee', detail: err.message });
    } finally {
      setAddLoading(false);
    }
  };

  const handleFindEmployee = async (e) => {
    e.preventDefault();
    if (!searchId.trim()) return;
    setSearchLoading(true);
    setSearchStatus(null);
    setFoundEmployee(null);
    try {
      const emp = await employeeApi.getEmployeeById(searchId.trim());
      if (!emp || typeof emp !== 'object' || !emp.empId) {
        setSearchStatus({
          type: 'error',
          message: `No employee found with ID ${searchId}`,
        });
      } else {
        setFoundEmployee(emp);
        setSearchStatus({
          type: 'success',
          message: `Loaded employee #${emp.empId} (${emp.empName})`,
        });
      }
    } catch (err) {
      setSearchStatus({ type: 'error', message: 'Lookup failed', detail: err.message });
    } finally {
      setSearchLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginStatus(null);
    try {
      const res = await employeeApi.login(loginForm.empid, loginForm.password);
      setLoginStatus({
        type: 'info',
        message: 'POST /v1/user/api/login returned HTTP 200',
        detail:
          res === '' || res === null || res === undefined
            ? 'Backend EmployeeController.login() currently returns an empty string ("").'
            : `Response: ${String(res)}`,
      });
    } catch (err) {
      setLoginStatus({ type: 'error', message: 'Login request failed', detail: err.message });
    } finally {
      setLoginLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="grid-2">
        {/* Add Employee */}
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <UserPlus size={18} color="var(--primary)" />
                Add New Employee
              </h2>
              <p className="card-subtitle">
                <span className="endpoint-tag">POST /v1/user/api/addemp</span>
              </p>
            </div>
          </div>

          <form onSubmit={handleAddEmployee}>
            <div className="form-grid">
              <div className="field">
                <label>Employee ID *</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 101"
                  value={newEmp.empId}
                  onChange={(e) => setNewEmp({ ...newEmp, empId: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Aarav Sharma"
                  value={newEmp.empName}
                  onChange={(e) => setNewEmp({ ...newEmp, empName: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Designation *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Software Engineer"
                  value={newEmp.designation}
                  onChange={(e) => setNewEmp({ ...newEmp, designation: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Tech Stack *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Java Spring Boot / React"
                  value={newEmp.stack}
                  onChange={(e) => setNewEmp({ ...newEmp, stack: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Email *</label>
                <input
                  type="email"
                  required
                  placeholder="aarav@company.com"
                  value={newEmp.email}
                  onChange={(e) => setNewEmp({ ...newEmp, email: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Password *</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={newEmp.password}
                  onChange={(e) => setNewEmp({ ...newEmp, password: e.target.value })}
                />
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={addLoading}>
                <UserPlus size={15} />
                {addLoading ? 'Creating...' : 'Create Employee'}
              </button>
            </div>
          </form>

          {addStatus && <StatusAlert {...addStatus} />}
        </div>

        {/* Find Employee By ID */}
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <Search size={18} color="var(--primary)" />
                Find Employee by ID
              </h2>
              <p className="card-subtitle">
                <span className="endpoint-tag">GET /v1/user/api/findbyid/{'{empid}'}</span>
              </p>
            </div>
          </div>

          <form onSubmit={handleFindEmployee} style={{ display: 'flex', gap: 10 }}>
            <div className="field" style={{ flex: 1 }}>
              <input
                type="number"
                required
                placeholder="Enter Employee ID (e.g. 101)"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={searchLoading}>
              <Search size={15} />
              {searchLoading ? 'Searching...' : 'Find'}
            </button>
          </form>

          {searchStatus && <StatusAlert {...searchStatus} />}

          {foundEmployee && (
            <>
              <div className="kv-list">
                <div className="kv-item">
                  <span>Employee ID</span>
                  <strong className="mono">#{foundEmployee.empId}</strong>
                </div>
                <div className="kv-item">
                  <span>Name</span>
                  <strong>{foundEmployee.empName}</strong>
                </div>
                <div className="kv-item">
                  <span>Designation</span>
                  <strong>{foundEmployee.designation}</strong>
                </div>
                <div className="kv-item">
                  <span>Stack</span>
                  <strong>{foundEmployee.stack}</strong>
                </div>
                <div className="kv-item" style={{ gridColumn: '1 / -1' }}>
                  <span>Email</span>
                  <strong>{foundEmployee.email}</strong>
                </div>
              </div>
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onSelectEmployee(foundEmployee)}
                >
                  <UserCheck size={15} />
                  Set as Active Employee
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Employee Login Endpoint */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <LogIn size={18} color="var(--primary)" />
              Employee Login
            </h2>
            <p className="card-subtitle">
              <span className="endpoint-tag">POST /v1/user/api/login?empid=...&amp;password=...</span>
            </p>
          </div>
        </div>

        <form onSubmit={handleLogin}>
          <div className="form-grid" style={{ maxWidth: 640 }}>
            <div className="field">
              <label>Employee ID *</label>
              <input
                type="number"
                required
                placeholder="e.g. 101"
                value={loginForm.empid}
                onChange={(e) => setLoginForm({ ...loginForm, empid: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Password *</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
              />
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={loginLoading}>
              <LogIn size={15} />
              {loginLoading ? 'Signing in...' : 'Call Login Endpoint'}
            </button>
          </div>
        </form>

        {loginStatus && <StatusAlert {...loginStatus} />}
      </div>
    </div>
  );
}

