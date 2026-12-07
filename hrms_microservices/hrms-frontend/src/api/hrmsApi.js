const DEFAULT_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/+$/, '');

export function getApiBaseUrl() {
  return localStorage.getItem('hrms_api_base_url') ?? DEFAULT_BASE_URL;
}

export function setApiBaseUrl(url) {
  const cleaned = (url || '').trim().replace(/\/+$/, '');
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

  const rawText = await response.text();
  let data = rawText;

  if (rawText) {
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
// Employee & Auth Service (/v1/user/api)
// ==========================================
export const employeeApi = {
  getHealth: () => request('/v1/user/api/'),

  getAll: (search = '') => {
    const qs = search.trim()
      ? `?search=${encodeURIComponent(search.trim())}`
      : '';
    return request(`/v1/user/api/employees${qs}`);
  },

  getById: (empid) =>
    request(`/v1/user/api/findbyid/${encodeURIComponent(empid)}`),

  add: (employee) =>
    request('/v1/user/api/addemp', {
      method: 'POST',
      body: JSON.stringify({
        empId: Number(employee.empId),
        empName: employee.empName,
        designation: employee.designation,
        department: employee.department || 'Engineering',
        stack: employee.stack,
        email: employee.email,
        phone: employee.phone || '',
        joiningDate: employee.joiningDate || null,
        role: employee.role || 'EMPLOYEE',
        status: employee.status || 'ACTIVE',
        password: employee.password,
      }),
    }),

  update: (empid, employee) =>
    request(`/v1/user/api/employees/${encodeURIComponent(empid)}`, {
      method: 'PUT',
      body: JSON.stringify({
        empName: employee.empName,
        designation: employee.designation,
        department: employee.department,
        stack: employee.stack,
        email: employee.email,
        phone: employee.phone,
        joiningDate: employee.joiningDate || null,
        role: employee.role,
        status: employee.status,
        ...(employee.password ? { password: employee.password } : {}),
      }),
    }),

  remove: (empid) =>
    request(`/v1/user/api/employees/${encodeURIComponent(empid)}`, {
      method: 'DELETE',
    }),

  login: (identifier, password) =>
    request('/v1/user/api/login', {
      method: 'POST',
      body: JSON.stringify({
        identifier: String(identifier).trim(),
        password: String(password),
      }),
    }),

  getStats: () => request('/v1/user/api/stats'),
};

// ==========================================
// Attendance Service (/v1/user/api/attendance)
// ==========================================
export const attendanceApi = {
  mark: ({ empId, attendancedate, inTime, outTime, comment }) =>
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

  checkIn: (empId, comment = '') => {
    const params = new URLSearchParams({ empId: String(empId) });
    if (comment) params.set('comment', comment);
    return request(`/v1/user/api/attendance/check-in?${params.toString()}`, {
      method: 'POST',
    });
  },

  checkOut: (empId, comment = '') => {
    const params = new URLSearchParams({ empId: String(empId) });
    if (comment) params.set('comment', comment);
    return request(`/v1/user/api/attendance/check-out?${params.toString()}`, {
      method: 'POST',
    });
  },

  getMonthlySummary: (empId, month, year) => {
    const params = new URLSearchParams({
      month: String(month),
      year: String(year),
    });
    return request(
      `/v1/user/api/attendance/employee/${encodeURIComponent(empId)}/monthly?${params.toString()}`
    );
  },

  getLogs: ({ empId, month, year, date } = {}) => {
    const params = new URLSearchParams();
    if (empId) params.set('empId', String(empId));
    if (month) params.set('month', String(month));
    if (year) params.set('year', String(year));
    if (date) params.set('date', date);
    const qs = params.toString();
    return request(`/v1/user/api/attendance/logs${qs ? `?${qs}` : ''}`);
  },

  update: (attendanceId, { attendancedate, inTime, outTime, comment }) =>
    request(`/v1/user/api/attendance/${encodeURIComponent(attendanceId)}`, {
      method: 'PUT',
      body: JSON.stringify({
        attendancedate,
        inTime: inTime || null,
        outTime: outTime || null,
        comment: comment || '',
      }),
    }),

  remove: (attendanceId) =>
    request(`/v1/user/api/attendance/${encodeURIComponent(attendanceId)}`, {
      method: 'DELETE',
    }),
};

// ==========================================
// Payroll Service (/api/payroll)
// ==========================================
export const payrollApi = {
  getHealth: () => request('/api/payroll/'),

  getAllStructures: () => request('/api/payroll/structures'),

  getStructure: (employeeId) =>
    request(`/api/payroll/structure/${encodeURIComponent(employeeId)}`),

  addStructure: (structure) =>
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

  updateStructure: (employeeId, structure) =>
    request(`/api/payroll/structure/${encodeURIComponent(employeeId)}`, {
      method: 'PUT',
      body: JSON.stringify({
        basicSalary: Number(structure.basicSalary),
        hra: Number(structure.hra || 0),
        otherAllowance: Number(structure.otherAllowance || 0),
        pf: Number(structure.pf || 0),
        esi: Number(structure.esi || 0),
      }),
    }),

  deleteStructure: (employeeId) =>
    request(`/api/payroll/structure/${encodeURIComponent(employeeId)}`, {
      method: 'DELETE',
    }),

  calculateManual: ({ employeeId, month, year, totalWorkingDays, presentDays }) => {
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

  getHistory: (employeeId) =>
    request(`/api/payroll/history/${encodeURIComponent(employeeId)}`),

  getAllPayrolls: ({ month, year } = {}) => {
    const params = new URLSearchParams();
    if (month) params.set('month', String(month));
    if (year) params.set('year', String(year));
    const qs = params.toString();
    return request(`/api/payroll/all${qs ? `?${qs}` : ''}`);
  },

  deletePayroll: (payrollId) =>
    request(`/api/payroll/${encodeURIComponent(payrollId)}`, {
      method: 'DELETE',
    }),

  getSummary: (month, year) => {
    const params = new URLSearchParams({
      month: String(month),
      year: String(year),
    });
    return request(`/api/payroll/summary?${params.toString()}`);
  },
};
