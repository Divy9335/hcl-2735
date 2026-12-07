package com.abes.hrmsPayroll.controller;

import com.abes.hrmsPayroll.dto.PayrollSummaryResponse;
import com.abes.hrmsPayroll.entity.Payroll;
import com.abes.hrmsPayroll.entity.SalaryStructure;
import com.abes.hrmsPayroll.service.PayrollService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@CrossOrigin(origins = "*")
@RequestMapping("/api/payroll")
public class PayrollController {

    private final PayrollService payrollService;

    public PayrollController(PayrollService payrollService) {
        this.payrollService = payrollService;
    }

    @GetMapping("/")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(Map.of(
                "service", "payroll-service",
                "status", "UP",
                "message", "HRMS Payroll Service is running"
        ));
    }

    @PostMapping("/structure")
    public ResponseEntity<SalaryStructure> addSalaryStructure(
            @RequestBody SalaryStructure salaryStructure) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(payrollService.addSalaryStructure(salaryStructure));
    }

    @GetMapping("/structures")
    public ResponseEntity<List<SalaryStructure>> getAllSalaryStructures() {
        return ResponseEntity.ok(payrollService.getAllSalaryStructures());
    }

    @GetMapping("/structure/{employeeId}")
    public ResponseEntity<SalaryStructure> getSalaryStructure(
            @PathVariable Long employeeId) {
        return ResponseEntity.ok(payrollService.getSalaryStructure(employeeId));
    }

    @PutMapping("/structure/{employeeId}")
    public ResponseEntity<SalaryStructure> updateSalaryStructure(
            @PathVariable Long employeeId,
            @RequestBody SalaryStructure salaryStructure) {
        return ResponseEntity.ok(payrollService.updateSalaryStructure(employeeId, salaryStructure));
    }

    @DeleteMapping("/structure/{employeeId}")
    public ResponseEntity<Map<String, Object>> deleteSalaryStructure(
            @PathVariable Long employeeId) {
        payrollService.deleteSalaryStructure(employeeId);
        return ResponseEntity.ok(Map.of("message", "Salary structure deleted for Employee #" + employeeId));
    }

    @PostMapping("/calculate")
    public ResponseEntity<Payroll> calculateSalary(
            @RequestParam Long employeeId,
            @RequestParam int month,
            @RequestParam int year,
            @RequestParam int totalWorkingDays,
            @RequestParam int presentDays) {
        return ResponseEntity.ok(
                payrollService.calculateSalary(employeeId, month, year, totalWorkingDays, presentDays)
        );
    }

    @PostMapping("/calculate-from-attendance")
    public ResponseEntity<Payroll> calculateFromAttendance(
            @RequestParam long empId,
            @RequestParam int month,
            @RequestParam int year,
            @RequestParam int totalWorkingDays) {
        return ResponseEntity.ok(
                payrollService.calculateSalaryFromAttendance(empId, month, year, totalWorkingDays)
        );
    }

    @GetMapping("/history/{employeeId}")
    public ResponseEntity<List<Payroll>> getPayrollHistory(
            @PathVariable Long employeeId) {
        return ResponseEntity.ok(payrollService.getPayrollHistory(employeeId));
    }

    @GetMapping("/all")
    public ResponseEntity<List<Payroll>> getAllPayrolls(
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year) {
        return ResponseEntity.ok(payrollService.getAllPayrolls(month, year));
    }

    @DeleteMapping("/{payrollId}")
    public ResponseEntity<Map<String, Object>> deletePayroll(@PathVariable Long payrollId) {
        payrollService.deletePayroll(payrollId);
        return ResponseEntity.ok(Map.of("message", "Payroll record #" + payrollId + " deleted"));
    }

    @GetMapping("/summary")
    public ResponseEntity<PayrollSummaryResponse> getPayrollSummary(
            @RequestParam int month,
            @RequestParam int year) {
        return ResponseEntity.ok(payrollService.getPayrollSummary(month, year));
    }
}
