const DEFAULT_BASE_URL = '';

export function getApiBaseUrl() {
  return localStorage.getItem('hrms_api_base_url') ?? DEFAULT_BASE_URL;
}

export function setApiBaseUrl(url) {
  const cleaned = url.trim().replace(/\/+$/, '');
  localStorage.setItem('hrms_api_base_url', cleaned);
  return cleaned;
}

async function request(path, options = {}) {
  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}${path}`;

  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...options.headers,
  };

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const rawText = await response.text();

  let data = rawText;
  if (rawText && contentType.includes('application/json')) {
    try {
      data = JSON.parse(rawText);
    } catch {
      data = rawText;
    }
  } else if (rawText) {
    try {
      data = JSON.parse(rawText);
    } catch {
      data = rawText;
    }
  }

  if (!response.ok) {
    const message =
      (typeof data === 'object' && data !== null && (data.message || data.error)) ||
      (typeof data === 'string' && data) ||
      `HTTP ${response.status} ${response.statusText}`;
    const err = new Error(message);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

// ==========================================
// 1. EmployeeController (/v1/user/api)
// ==========================================
export const employeeApi = {
  // GET /v1/user/api/
  getWelcomeMessage: () => request('/v1/user/api/'),

  // POST /v1/user/api/addemp
  addEmployee: (employee) =>
    request('/v1/user/api/addemp', {
      method: 'POST',
      body: JSON.stringify({
        empId: Number(employee.empId),
        empName: employee.empName,
        designation: employee.designation,
        stack: employee.stack,
        email: employee.email,
        password: employee.password,
      }),
    }),

  // POST /v1/user/api/login?empid=...&password=...
  login: (empid, password) => {
    const params = new URLSearchParams({
      empid: String(empid),
      password: String(password),
    });
    return request(`/v1/user/api/login?${params.toString()}`, {
      method: 'POST',
    });
  },

  // GET /v1/user/api/findbyid/{empid}
  getEmployeeById: (empid) =>
    request(`/v1/user/api/findbyid/${encodeURIComponent(empid)}`),
};

// ==========================================
// 2. AttendanceController (/v1/user/api/attendance)
// ==========================================
export const attendanceApi = {
  // POST /v1/user/api/attendance/markattendance
  markAttendance: ({ empId, attendancedate, inTime, outTime, comment }) =>
    request('/v1/user/api/attendance/markattendance', {
      method: 'POST',
      body: JSON.stringify({
        employee: { empId: Number(empId) },
        attendancedate,
        inTime: inTime || null,
        outTime: outTime || null,
        comment: comment || '',
      }),
    }),

  // GET /v1/user/api/attendance/employee/{empId}/monthly?month=...&year=...
  getMonthlyAttendance: (empId, month, year) => {
    const params = new URLSearchParams({
      month: String(month),
      year: String(year),
    });
    return request(
      `/v1/user/api/attendance/employee/${encodeURIComponent(empId)}/monthly?${params.toString()}`
    );
  },
};

// ==========================================
// 3. PayrollController (/api/payroll)
// ==========================================
export const payrollApi = {
  // POST /api/payroll/structure
  addSalaryStructure: (structure) =>
    request('/api/payroll/structure', {
      method: 'POST',
      body: JSON.stringify({
        employeeId: Number(structure.employeeId),
        basicSalary: Number(structure.basicSalary),
        hra: Number(structure.hra || 0),
        otherAllowance: Number(structure.otherAllowance || 0),
        pf: Number(structure.pf || 0),
        esi: Number(structure.esi || 0),
      }),
    }),

  // GET /api/payroll/structure/{employeeId}
  getSalaryStructure: (employeeId) =>
    request(`/api/payroll/structure/${encodeURIComponent(employeeId)}`),

  // POST /api/payroll/calculate
  calculateSalary: ({ employeeId, month, year, totalWorkingDays, presentDays }) => {
    const params = new URLSearchParams({
      employeeId: String(employeeId),
      month: String(month),
      year: String(year),
      totalWorkingDays: String(totalWorkingDays),
      presentDays: String(presentDays),
    });
    return request(`/api/payroll/calculate?${params.toString()}`, {
      method: 'POST',
    });
  },

  // POST /api/payroll/calculate-from-attendance
  calculateFromAttendance: ({ empId, month, year, totalWorkingDays }) => {
    const params = new URLSearchParams({
      empId: String(empId),
      month: String(month),
      year: String(year),
      totalWorkingDays: String(totalWorkingDays),
    });
    return request(`/api/payroll/calculate-from-attendance?${params.toString()}`, {
      method: 'POST',
    });
  },

  // GET /api/payroll/history/{employeeId}
  getPayrollHistory: (employeeId) =>
    request(`/api/payroll/history/${encodeURIComponent(employeeId)}`),
};

