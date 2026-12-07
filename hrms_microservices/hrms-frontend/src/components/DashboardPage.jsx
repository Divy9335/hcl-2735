import { useState } from 'react';
import {
  Activity,
  ArrowRight,
  CalendarCheck,
  DollarSign,
  Server,
  Users,
  Wifi,
} from 'lucide-react';
import { employeeApi } from '../api/hrmsApi';
import StatusAlert from './StatusAlert';

export default function DashboardPage({ activeEmployee, onNavigate }) {
  const [pingResult, setPingResult] = useState(null);
  const [pingError, setPingError] = useState('');
  const [loading, setLoading] = useState(false);

  const testGateway = async () => {
    setLoading(true);
    setPingError('');
    setPingResult(null);
    try {
      const res = await employeeApi.getWelcomeMessage();
      setPingResult(res);
    } catch (err) {
      setPingError(err.message || 'Unable to reach API Gateway on port 8080');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="grid-4">
        <div className="stat-card">
          <div className="stat-label">Eureka Registry</div>
          <div className="stat-value mono">:8761</div>
          <div className="stat-hint">hrmsEurekaServer</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">API Gateway</div>
          <div className="stat-value mono">:8080</div>
          <div className="stat-hint">hrmsApiGateway</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Attendance &amp; Emp</div>
          <div className="stat-value mono">:8081</div>
          <div className="stat-hint">attendance-service</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Payroll Service</div>
          <div className="stat-value mono">:8082</div>
          <div className="stat-hint">payroll-service</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <Wifi size={18} color="var(--primary)" />
                Gateway Connectivity Check
              </h2>
              <p className="card-subtitle">
                Calls <span className="endpoint-tag">GET /v1/user/api/</span> through the API Gateway.
              </p>
            </div>
            <button className="btn btn-primary btn-sm" onClick={testGateway} disabled={loading}>
              <Activity size={15} />
              {loading ? 'Checking...' : 'Ping Gateway'}
            </button>
          </div>

          {pingResult && (
            <StatusAlert
              type="success"
              message="Connected to attendance-service via API Gateway"
              detail={`Raw response: ${pingResult}`}
            />
          )}
          {pingError && (
            <StatusAlert
              type="error"
              message="Gateway connection failed"
              detail={`${pingError}. Ensure Eureka (8761), Gateway (8080), Attendance (8081), and Payroll (8082) are running.`}
            />
          )}
          {!pingResult && !pingError && (
            <StatusAlert
              type="info"
              message="Vite dev proxy is configured for /v1/user/api and /api/payroll"
              detail="Requests from localhost:5173 are automatically proxied to http://localhost:8080."
            />
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <Server size={18} color="var(--primary)" />
                Quick Navigation
              </h2>
              <p className="card-subtitle">
                {activeEmployee
                  ? `Active Employee: #${activeEmployee.empId} — ${activeEmployee.empName}`
                  : 'Select or create an employee to pre-fill IDs across modules.'}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              className="btn btn-secondary"
              style={{ justifyContent: 'space-between' }}
              onClick={() => onNavigate('employees')}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Users size={16} /> Employee Management (4 endpoints)
              </span>
              <ArrowRight size={15} />
            </button>
            <button
              className="btn btn-secondary"
              style={{ justifyContent: 'space-between' }}
              onClick={() => onNavigate('attendance')}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CalendarCheck size={16} /> Attendance Tracking (2 endpoints)
              </span>
              <ArrowRight size={15} />
            </button>
            <button
              className="btn btn-secondary"
              style={{ justifyContent: 'space-between' }}
              onClick={() => onNavigate('payroll')}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <DollarSign size={16} /> Payroll &amp; Salary Structure (5 endpoints)
              </span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Complete Controller Endpoint Coverage</h2>
            <p className="card-subtitle">All 11 REST endpoints across 3 backend controllers</p>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Controller</th>
                <th>Method</th>
                <th>Path</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>EmployeeController</td>
                <td><span className="badge badge-success">GET</span></td>
                <td className="mono">/v1/user/api/</td>
                <td>Service welcome / health check</td>
              </tr>
              <tr>
                <td>EmployeeController</td>
                <td><span className="badge badge-primary">POST</span></td>
                <td className="mono">/v1/user/api/addemp</td>
                <td>Register new employee</td>
              </tr>
              <tr>
                <td>EmployeeController</td>
                <td><span className="badge badge-primary">POST</span></td>
                <td className="mono">/v1/user/api/login</td>
                <td>Employee login (empid &amp; password)</td>
              </tr>
              <tr>
                <td>EmployeeController</td>
                <td><span className="badge badge-success">GET</span></td>
                <td className="mono">/v1/user/api/findbyid/{'{empid}'}</td>
                <td>Fetch employee by ID</td>
              </tr>
              <tr>
                <td>AttendanceController</td>
                <td><span className="badge badge-primary">POST</span></td>
                <td className="mono">/v1/user/api/attendance/markattendance</td>
                <td>Mark daily attendance (in/out/comment)</td>
              </tr>
              <tr>
                <td>AttendanceController</td>
                <td><span className="badge badge-success">GET</span></td>
                <td className="mono">/v1/user/api/attendance/employee/{'{empId}'}/monthly</td>
                <td>Get monthly present days summary</td>
              </tr>
              <tr>
                <td>PayrollController</td>
                <td><span className="badge badge-primary">POST</span></td>
                <td className="mono">/api/payroll/structure</td>
                <td>Create employee salary structure</td>
              </tr>
              <tr>
                <td>PayrollController</td>
                <td><span className="badge badge-success">GET</span></td>
                <td className="mono">/api/payroll/structure/{'{employeeId}'}</td>
                <td>Get employee salary structure</td>
              </tr>
              <tr>
                <td>PayrollController</td>
                <td><span className="badge badge-primary">POST</span></td>
                <td className="mono">/api/payroll/calculate</td>
                <td>Calculate salary with manual present days</td>
              </tr>
              <tr>
                <td>PayrollController</td>
                <td><span className="badge badge-primary">POST</span></td>
                <td className="mono">/api/payroll/calculate-from-attendance</td>
                <td>Calculate salary via Feign AttendanceClient</td>
              </tr>
              <tr>
                <td>PayrollController</td>
                <td><span className="badge badge-success">GET</span></td>
                <td className="mono">/api/payroll/history/{'{employeeId}'}</td>
                <td>Get employee payroll history</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

