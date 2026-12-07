package com.abes.hrmsdatabase.service;

import com.abes.hrmsdatabase.dto.EmployeeStatsResponse;
import com.abes.hrmsdatabase.dto.LoginResponse;
import com.abes.hrmsdatabase.exception.ApiException;
import com.abes.hrmsdatabase.model.Employee;
import com.abes.hrmsdatabase.repository.AttendanceRepository;
import com.abes.hrmsdatabase.repository.EmployeeRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class EmployeeService {

    private final EmployeeRepository employeeRepository;
    private final AttendanceRepository attendanceRepository;

    public EmployeeService(EmployeeRepository employeeRepository, AttendanceRepository attendanceRepository) {
        this.employeeRepository = employeeRepository;
        this.attendanceRepository = attendanceRepository;
    }

    public Employee createNewEmployee(Employee newEmp) {
        if (newEmp.getEmpId() <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Employee ID must be a positive number.");
        }
        if (isBlank(newEmp.getEmpName())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Employee name is required.");
        }
        if (isBlank(newEmp.getEmail())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Email is required.");
        }
        if (isBlank(newEmp.getPassword())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Password is required.");
        }
        if (employeeRepository.existsById(newEmp.getEmpId())) {
            throw new ApiException(HttpStatus.CONFLICT, "Employee ID " + newEmp.getEmpId() + " already exists.");
        }
        if (employeeRepository.existsByEmail(newEmp.getEmail().trim())) {
            throw new ApiException(HttpStatus.CONFLICT, "Email " + newEmp.getEmail() + " is already registered.");
        }

        newEmp.setEmail(newEmp.getEmail().trim());
        newEmp.setEmpName(newEmp.getEmpName().trim());
        if (isBlank(newEmp.getDepartment())) {
            newEmp.setDepartment("Engineering");
        }
        if (isBlank(newEmp.getRole())) {
            newEmp.setRole("EMPLOYEE");
        }
        if (isBlank(newEmp.getStatus())) {
            newEmp.setStatus("ACTIVE");
        }
        if (newEmp.getJoiningDate() == null) {
            newEmp.setJoiningDate(LocalDate.now());
        }
        return employeeRepository.save(newEmp);
    }

    public Employee getEmployeeById(long empid) {
        return employeeRepository.findById(empid)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Employee not found with ID " + empid));
    }

    public List<Employee> getAllEmployees(String search) {
        List<Employee> all = employeeRepository.findAllByOrderByEmpIdAsc();
        if (isBlank(search)) {
            return all;
        }
        String q = search.trim().toLowerCase(Locale.ROOT);
        return all.stream()
                .filter(e -> String.valueOf(e.getEmpId()).contains(q)
                        || containsIgnoreCase(e.getEmpName(), q)
                        || containsIgnoreCase(e.getEmail(), q)
                        || containsIgnoreCase(e.getDesignation(), q)
                        || containsIgnoreCase(e.getDepartment(), q)
                        || containsIgnoreCase(e.getStack(), q))
                .toList();
    }

    public Employee updateEmployee(long empid, Employee updated) {
        Employee existing = getEmployeeById(empid);

        if (!isBlank(updated.getEmail()) && !updated.getEmail().trim().equalsIgnoreCase(existing.getEmail())) {
            if (employeeRepository.existsByEmail(updated.getEmail().trim())) {
                throw new ApiException(HttpStatus.CONFLICT, "Email " + updated.getEmail() + " is already in use.");
            }
            existing.setEmail(updated.getEmail().trim());
        }
        if (!isBlank(updated.getEmpName())) {
            existing.setEmpName(updated.getEmpName().trim());
        }
        if (updated.getDesignation() != null) {
            existing.setDesignation(updated.getDesignation().trim());
        }
        if (updated.getDepartment() != null) {
            existing.setDepartment(updated.getDepartment().trim());
        }
        if (updated.getStack() != null) {
            existing.setStack(updated.getStack().trim());
        }
        if (updated.getPhone() != null) {
            existing.setPhone(updated.getPhone().trim());
        }
        if (updated.getJoiningDate() != null) {
            existing.setJoiningDate(updated.getJoiningDate());
        }
        if (!isBlank(updated.getRole())) {
            existing.setRole(updated.getRole().trim().toUpperCase(Locale.ROOT));
        }
        if (!isBlank(updated.getStatus())) {
            existing.setStatus(updated.getStatus().trim().toUpperCase(Locale.ROOT));
        }
        if (!isBlank(updated.getPassword())) {
            existing.setPassword(updated.getPassword());
        }

        return employeeRepository.save(existing);
    }

    @Transactional
    public void deleteEmployee(long empid) {
        if (!employeeRepository.existsById(empid)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Employee not found with ID " + empid);
        }
        attendanceRepository.deleteByEmployeeEmpId(empid);
        employeeRepository.deleteById(empid);
    }

    public LoginResponse login(String identifier, String password) {
        if (isBlank(identifier) || isBlank(password)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Employee ID/Email and password are required.");
        }

        String trimmed = identifier.trim();
        Employee employee = null;

        try {
            long id = Long.parseLong(trimmed);
            employee = employeeRepository.findById(id).orElse(null);
        } catch (NumberFormatException ignored) {
            // Try email lookup below
        }

        if (employee == null) {
            employee = employeeRepository.findByEmailIgnoreCase(trimmed).orElse(null);
        }

        if (employee == null || employee.getPassword() == null || !employee.getPassword().equals(password)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid credentials. Check your Employee ID/email and password.");
        }

        if ("INACTIVE".equalsIgnoreCase(employee.getStatus())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "This employee account is inactive. Contact HR.");
        }

        return new LoginResponse(true, "Welcome back, " + employee.getEmpName(), employee);
    }

    public EmployeeStatsResponse getStats() {
        List<Employee> all = employeeRepository.findAll();
        long total = all.size();
        long active = all.stream()
                .filter(e -> !"INACTIVE".equalsIgnoreCase(e.getStatus()))
                .count();
        long presentToday = attendanceRepository.countDistinctEmployeesOnDate(LocalDate.now());

        Map<String, Long> deptCounts = new LinkedHashMap<>();
        Map<String, Long> stackCounts = new LinkedHashMap<>();
        for (Employee emp : all) {
            String dept = isBlank(emp.getDepartment()) ? "Unassigned" : emp.getDepartment().trim();
            deptCounts.merge(dept, 1L, Long::sum);

            String stack = isBlank(emp.getStack()) ? "General" : emp.getStack().trim();
            stackCounts.merge(stack, 1L, Long::sum);
        }

        return new EmployeeStatsResponse(total, active, presentToday, deptCounts, stackCounts);
    }

    private boolean isBlank(String s) {
        return s == null || s.trim().isEmpty();
    }

    private boolean containsIgnoreCase(String value, String q) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(q);
    }
}
