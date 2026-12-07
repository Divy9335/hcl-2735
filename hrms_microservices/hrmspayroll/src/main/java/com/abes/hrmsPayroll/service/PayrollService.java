package com.abes.hrmsPayroll.service;

import com.abes.hrmsPayroll.client.AttendanceClient;
import com.abes.hrmsPayroll.client.AttendanceResponse;
import com.abes.hrmsPayroll.dto.PayrollSummaryResponse;
import com.abes.hrmsPayroll.entity.Payroll;
import com.abes.hrmsPayroll.entity.SalaryStructure;
import com.abes.hrmsPayroll.exception.ApiException;
import com.abes.hrmsPayroll.repository.PayrollRepository;
import com.abes.hrmsPayroll.repository.SalaryStructureRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class PayrollService {

    private final SalaryStructureRepository salaryRepository;
    private final PayrollRepository payrollRepository;
    private final AttendanceClient attendanceClient;

    public PayrollService(
            SalaryStructureRepository salaryRepository,
            PayrollRepository payrollRepository,
            AttendanceClient attendanceClient) {
        this.salaryRepository = salaryRepository;
        this.payrollRepository = payrollRepository;
        this.attendanceClient = attendanceClient;
    }

    public Payroll calculateSalaryFromAttendance(
            Long empId,
            int month,
            int year,
            int totalWorkingDays) {

        AttendanceResponse attendance = attendanceClient.getMonthlyAttendance(empId, month, year);
        int presentDays = attendance != null ? attendance.getPresentDays() : 0;

        if (presentDays > totalWorkingDays) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Present days (" + presentDays + ") cannot exceed total working days (" + totalWorkingDays + ")."
            );
        }

        return calculateSalary(empId, month, year, totalWorkingDays, presentDays);
    }

    public SalaryStructure addSalaryStructure(SalaryStructure salaryStructure) {
        if (salaryStructure.getEmployeeId() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Employee ID is required.");
        }
        if (salaryStructure.getBasicSalary() == null || salaryStructure.getBasicSalary().signum() < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Valid basic salary is required.");
        }
        if (salaryRepository.findByEmployeeId(salaryStructure.getEmployeeId()).isPresent()) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "Salary structure already exists for Employee #" + salaryStructure.getEmployeeId()
            );
        }

        normalizeStructure(salaryStructure);
        return salaryRepository.save(salaryStructure);
    }

    public SalaryStructure updateSalaryStructure(Long employeeId, SalaryStructure updated) {
        SalaryStructure existing = salaryRepository.findByEmployeeId(employeeId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "Salary structure not found for Employee #" + employeeId
                ));

        if (updated.getBasicSalary() != null) {
            existing.setBasicSalary(updated.getBasicSalary());
        }
        if (updated.getHra() != null) {
            existing.setHra(updated.getHra());
        }
        if (updated.getOtherAllowance() != null) {
            existing.setOtherAllowance(updated.getOtherAllowance());
        }
        if (updated.getPf() != null) {
            existing.setPf(updated.getPf());
        }
        if (updated.getEsi() != null) {
            existing.setEsi(updated.getEsi());
        }

        normalizeStructure(existing);
        return salaryRepository.save(existing);
    }

    public void deleteSalaryStructure(Long employeeId) {
        SalaryStructure existing = salaryRepository.findByEmployeeId(employeeId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "Salary structure not found for Employee #" + employeeId
                ));
        salaryRepository.delete(existing);
    }

    public SalaryStructure getSalaryStructure(Long employeeId) {
        return salaryRepository.findByEmployeeId(employeeId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "Salary structure not found for Employee #" + employeeId
                ));
    }

    public List<SalaryStructure> getAllSalaryStructures() {
        return salaryRepository.findAllByOrderByEmployeeIdAsc();
    }

    @Transactional
    public Payroll calculateSalary(
            Long empId,
            int month,
            int year,
            int totalWorkingDays,
            int presentDays) {

        if (month < 1 || month > 12) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid month: " + month);
        }
        if (year < 2000) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid year: " + year);
        }
        if (totalWorkingDays <= 0 || presentDays < 0 || presentDays > totalWorkingDays) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid working or present days.");
        }

        if (payrollRepository.findByEmployeeIdAndMonthAndYear(empId, month, year).isPresent()) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "Payroll already calculated for Employee #" + empId + " for " + month + "/" + year
            );
        }

        SalaryStructure structure = getSalaryStructure(empId);

        BigDecimal basic = zeroIfNull(structure.getBasicSalary());
        BigDecimal hra = zeroIfNull(structure.getHra());
        BigDecimal allowance = zeroIfNull(structure.getOtherAllowance());
        BigDecimal pf = zeroIfNull(structure.getPf());
        BigDecimal esi = zeroIfNull(structure.getEsi());

        BigDecimal grossSalary = basic.add(hra).add(allowance);
        BigDecimal perDaySalary = grossSalary.divide(
                BigDecimal.valueOf(totalWorkingDays),
                2,
                RoundingMode.HALF_UP
        );

        int absentDays = totalWorkingDays - presentDays;
        BigDecimal absentDeduction = perDaySalary.multiply(BigDecimal.valueOf(absentDays));
        BigDecimal netSalary = grossSalary
                .subtract(absentDeduction)
                .subtract(pf)
                .subtract(esi);

        if (netSalary.signum() < 0) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Calculated net salary cannot be negative (check deductions or present days)."
            );
        }

        Payroll payroll = new Payroll();
        payroll.setEmployeeId(empId);
        payroll.setMonth(month);
        payroll.setYear(year);
        payroll.setTotalWorkingDays(totalWorkingDays);
        payroll.setPresentDays(presentDays);
        payroll.setAbsentDays(absentDays);
        payroll.setGrossSalary(grossSalary);
        payroll.setAbsentDeduction(absentDeduction);
        payroll.setPf(pf);
        payroll.setEsi(esi);
        payroll.setNetSalary(netSalary);
        payroll.setCalculatedAt(LocalDateTime.now());

        return payrollRepository.save(payroll);
    }

    public List<Payroll> getPayrollHistory(Long employeeId) {
        return payrollRepository.findByEmployeeIdOrderByYearDescMonthDesc(employeeId);
    }

    public List<Payroll> getAllPayrolls(Integer month, Integer year) {
        if (month != null && year != null) {
            return payrollRepository.findByMonthAndYearOrderByEmployeeIdAsc(month, year);
        }
        return payrollRepository.findAllByOrderByYearDescMonthDescEmployeeIdAsc();
    }

    public void deletePayroll(Long payrollId) {
        if (!payrollRepository.existsById(payrollId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Payroll record not found: " + payrollId);
        }
        payrollRepository.deleteById(payrollId);
    }

    public PayrollSummaryResponse getPayrollSummary(int month, int year) {
        List<Payroll> rows = payrollRepository.findByMonthAndYearOrderByEmployeeIdAsc(month, year);
        BigDecimal totalGross = BigDecimal.ZERO;
        BigDecimal totalDeductions = BigDecimal.ZERO;
        BigDecimal totalNet = BigDecimal.ZERO;

        for (Payroll p : rows) {
            totalGross = totalGross.add(zeroIfNull(p.getGrossSalary()));
            totalDeductions = totalDeductions
                    .add(zeroIfNull(p.getAbsentDeduction()))
                    .add(zeroIfNull(p.getPf()))
                    .add(zeroIfNull(p.getEsi()));
            totalNet = totalNet.add(zeroIfNull(p.getNetSalary()));
        }

        return new PayrollSummaryResponse(month, year, rows.size(), totalGross, totalDeductions, totalNet);
    }

    private void normalizeStructure(SalaryStructure s) {
        s.setBasicSalary(zeroIfNull(s.getBasicSalary()));
        s.setHra(zeroIfNull(s.getHra()));
        s.setOtherAllowance(zeroIfNull(s.getOtherAllowance()));
        s.setPf(zeroIfNull(s.getPf()));
        s.setEsi(zeroIfNull(s.getEsi()));
    }

    private BigDecimal zeroIfNull(BigDecimal v) {
        return v != null ? v : BigDecimal.ZERO;
    }
}
