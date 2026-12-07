package com.abes.hrmsdatabase.service;

import com.abes.hrmsdatabase.dto.AttendanceLogResponse;
import com.abes.hrmsdatabase.dto.MonthlyAttendanceResponse;
import com.abes.hrmsdatabase.exception.ApiException;
import com.abes.hrmsdatabase.model.Attendance;
import com.abes.hrmsdatabase.model.Employee;
import com.abes.hrmsdatabase.repository.AttendanceRepository;
import com.abes.hrmsdatabase.repository.EmployeeRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.List;
import java.util.Optional;

@Service
public class AttendanceService {

    private final AttendanceRepository attendanceRepository;
    private final EmployeeRepository employeeRepository;

    public AttendanceService(AttendanceRepository attendanceRepository, EmployeeRepository employeeRepository) {
        this.attendanceRepository = attendanceRepository;
        this.employeeRepository = employeeRepository;
    }

    public AttendanceLogResponse markAttendance(Attendance attendance) {
        if (attendance.getEmployee() == null || attendance.getEmployee().getEmpId() <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Valid employee ID is required.");
        }
        long empId = attendance.getEmployee().getEmpId();
        Employee employee = employeeRepository.findById(empId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Employee not found with ID " + empId));

        LocalDate date = attendance.getAttendancedate() != null
                ? attendance.getAttendancedate()
                : LocalDate.now();

        Optional<Attendance> existingOpt = attendanceRepository.findByEmployeeEmpIdAndAttendancedate(empId, date);
        Attendance record = existingOpt.orElseGet(Attendance::new);
        record.setEmployee(employee);
        record.setAttendancedate(date);
        record.setInTime(attendance.getInTime());
        record.setOutTime(attendance.getOutTime());
        record.setComment(attendance.getComment());

        Attendance saved = attendanceRepository.save(record);
        return toLogResponse(saved);
    }

    public AttendanceLogResponse checkIn(long empId, String comment) {
        Employee employee = employeeRepository.findById(empId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Employee not found with ID " + empId));

        LocalDate today = LocalDate.now();
        Optional<Attendance> existingOpt = attendanceRepository.findByEmployeeEmpIdAndAttendancedate(empId, today);
        if (existingOpt.isPresent() && existingOpt.get().getInTime() != null) {
            throw new ApiException(HttpStatus.CONFLICT, "Employee #" + empId + " has already checked in today.");
        }

        Attendance record = existingOpt.orElseGet(Attendance::new);
        record.setEmployee(employee);
        record.setAttendancedate(today);
        record.setInTime(LocalDateTime.now());
        record.setComment(comment != null && !comment.isBlank() ? comment.trim() : "Checked in via HRMS");

        return toLogResponse(attendanceRepository.save(record));
    }

    public AttendanceLogResponse checkOut(long empId, String comment) {
        if (!employeeRepository.existsById(empId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Employee not found with ID " + empId);
        }

        LocalDate today = LocalDate.now();
        Attendance record = attendanceRepository.findByEmployeeEmpIdAndAttendancedate(empId, today)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "No check-in found for today. Please check in first."));

        record.setOutTime(LocalDateTime.now());
        if (comment != null && !comment.isBlank()) {
            record.setComment(comment.trim());
        }

        return toLogResponse(attendanceRepository.save(record));
    }

    public MonthlyAttendanceResponse getMonthlyAttendance(long empId, int month, int year) {
        if (month < 1 || month > 12) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid month: " + month);
        }

        YearMonth yearMonth = YearMonth.of(year, month);
        LocalDate startDate = yearMonth.atDay(1);
        LocalDate endDate = yearMonth.atEndOfMonth();

        Employee employee = employeeRepository.findById(empId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Employee not found with ID " + empId));

        long presentDays = attendanceRepository.countPresentDays(empId, startDate, endDate);

        return new MonthlyAttendanceResponse(
                employee.getEmpId(),
                employee.getEmpName(),
                employee.getDesignation(),
                month,
                year,
                Math.toIntExact(presentDays)
        );
    }

    public List<AttendanceLogResponse> getAttendanceLogs(Long empId, Integer month, Integer year, LocalDate date) {
        List<Attendance> records;

        if (date != null && empId == null) {
            records = attendanceRepository.findByAttendancedateOrderByEmployeeEmpIdAsc(date);
        } else if (empId != null && month != null && year != null) {
            YearMonth ym = YearMonth.of(year, month);
            records = attendanceRepository.findByEmployeeEmpIdAndAttendancedateBetweenOrderByAttendancedateDesc(
                    empId, ym.atDay(1), ym.atEndOfMonth()
            );
        } else if (empId != null) {
            records = attendanceRepository.findByEmployeeEmpIdOrderByAttendancedateDesc(empId);
        } else if (month != null && year != null) {
            YearMonth ym = YearMonth.of(year, month);
            records = attendanceRepository.findByAttendancedateBetweenOrderByAttendancedateDesc(
                    ym.atDay(1), ym.atEndOfMonth()
            );
        } else {
            records = attendanceRepository.findAllByOrderByAttendancedateDesc();
        }

        return records.stream().map(this::toLogResponse).toList();
    }

    public AttendanceLogResponse updateAttendance(Long attendanceId, Attendance updated) {
        Attendance existing = attendanceRepository.findById(attendanceId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Attendance record not found: " + attendanceId));

        if (updated.getAttendancedate() != null) {
            existing.setAttendancedate(updated.getAttendancedate());
        }
        existing.setInTime(updated.getInTime());
        existing.setOutTime(updated.getOutTime());
        if (updated.getComment() != null) {
            existing.setComment(updated.getComment());
        }

        return toLogResponse(attendanceRepository.save(existing));
    }

    public void deleteAttendance(Long attendanceId) {
        if (!attendanceRepository.existsById(attendanceId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Attendance record not found: " + attendanceId);
        }
        attendanceRepository.deleteById(attendanceId);
    }

    private AttendanceLogResponse toLogResponse(Attendance a) {
        AttendanceLogResponse dto = new AttendanceLogResponse();
        dto.setAttendanceId(a.getAttendanceId());
        if (a.getEmployee() != null) {
            dto.setEmpId(a.getEmployee().getEmpId());
            dto.setEmpName(a.getEmployee().getEmpName());
            dto.setDesignation(a.getEmployee().getDesignation());
            dto.setDepartment(a.getEmployee().getDepartment());
        }
        dto.setAttendancedate(a.getAttendancedate());
        dto.setInTime(a.getInTime());
        dto.setOutTime(a.getOutTime());
        dto.setComment(a.getComment());

        if (a.getInTime() != null && a.getOutTime() != null) {
            long minutes = Duration.between(a.getInTime(), a.getOutTime()).toMinutes();
            double hours = Math.round((Math.max(0, minutes) / 60.0) * 100.0) / 100.0;
            dto.setWorkHours(hours);
            dto.setStatus("COMPLETED");
        } else if (a.getInTime() != null) {
            dto.setStatus("CHECKED_IN");
        } else {
            dto.setStatus("PRESENT");
        }
        return dto;
    }
}
