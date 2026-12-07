package com.abes.hrmsPayroll.controller;



import java.util.List;

import com.abes.hrmsPayroll.entity.Payroll;
import com.abes.hrmsPayroll.entity.SalaryStructure;
import com.abes.hrmsPayroll.service.PayrollService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;



@RestController
@RequestMapping("/api/payroll")
public class PayrollController {

    private final PayrollService payrollService;

    public PayrollController(PayrollService payrollService) {
        this.payrollService = payrollService;
    }

    // Add Salary Structure

    @PostMapping("/structure")
    public ResponseEntity<SalaryStructure> addSalaryStructure(
            @RequestBody SalaryStructure salaryStructure) {

        return ResponseEntity.ok(
                payrollService.addSalaryStructure(salaryStructure)
        );
    }

    // Get Salary Structure

    @GetMapping("/structure/{employeeId}")
    public ResponseEntity<SalaryStructure> getSalaryStructure(
            @PathVariable Long employeeId) {

        return ResponseEntity.ok(
                payrollService.getSalaryStructure(employeeId)
        );
    }

    // Calculate Salary

    @PostMapping("/calculate")
    public ResponseEntity<Payroll> calculateSalary(
            @RequestParam Long employeeId,
            @RequestParam int month,
            @RequestParam int year,
            @RequestParam int totalWorkingDays,
            @RequestParam int presentDays) {

        return ResponseEntity.ok(
                payrollService.calculateSalary(
                        employeeId,
                        month,
                        year,
                        totalWorkingDays,
                        presentDays
                )
        );
    }

    // Get Payroll History

    @GetMapping("/history/{employeeId}")
    public ResponseEntity<List<Payroll>> getPayrollHistory(
            @PathVariable Long employeeId) {

        return ResponseEntity.ok(
                payrollService.getPayrollHistory(employeeId)
        );
    }


    @PostMapping("/calculate-from-attendance")
    public ResponseEntity<Payroll> calculateFromAttendance(
            @RequestParam long empId,
            @RequestParam int month,
            @RequestParam int year,
            @RequestParam int totalWorkingDays) {

        return ResponseEntity.ok(
                payrollService.calculateSalaryFromAttendance(
                        empId,
                        month,
                        year,
                        totalWorkingDays
                )
        );
    }

}