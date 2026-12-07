package com.abes.hrmsdatabase.controller;

import com.abes.hrmsdatabase.dto.EmployeeStatsResponse;
import com.abes.hrmsdatabase.dto.LoginRequest;
import com.abes.hrmsdatabase.dto.LoginResponse;
import com.abes.hrmsdatabase.model.Employee;
import com.abes.hrmsdatabase.service.EmployeeService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@CrossOrigin(origins = "*")
@RequestMapping("/v1/user/api")
public class EmployeeController {

    private final EmployeeService employeeService;

    public EmployeeController(EmployeeService employeeService) {
        this.employeeService = employeeService;
    }

    @GetMapping("/")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(Map.of(
                "service", "attendance-service",
                "status", "UP",
                "message", "HRMS Employee & Attendance Service is running"
        ));
    }

    @PostMapping("/addemp")
    public ResponseEntity<Map<String, Object>> addNewEmployee(@RequestBody Employee emp) {
        Employee saved = employeeService.createNewEmployee(emp);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "message", "Employee created successfully",
                "employee", saved
        ));
    }

    @PostMapping(value = "/login", consumes = "application/json")
    public ResponseEntity<LoginResponse> loginJson(@RequestBody LoginRequest req) {
        String identifier = req.getIdentifier();
        if (identifier == null || identifier.isBlank()) {
            identifier = req.getEmpid() != null ? String.valueOf(req.getEmpid()) : req.getEmail();
        }
        return ResponseEntity.ok(employeeService.login(identifier, req.getPassword()));
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> loginParams(
            @RequestParam long empid,
            @RequestParam String password) {
        return ResponseEntity.ok(employeeService.login(String.valueOf(empid), password));
    }

    @GetMapping("/findbyid/{empid}")
    public ResponseEntity<Employee> getEmpById(@PathVariable long empid) {
        return ResponseEntity.ok(employeeService.getEmployeeById(empid));
    }

    @GetMapping("/employees")
    public ResponseEntity<List<Employee>> getAllEmployees(
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(employeeService.getAllEmployees(search));
    }

    @PutMapping("/employees/{empid}")
    public ResponseEntity<Employee> updateEmployee(
            @PathVariable long empid,
            @RequestBody Employee updated) {
        return ResponseEntity.ok(employeeService.updateEmployee(empid, updated));
    }

    @DeleteMapping("/employees/{empid}")
    public ResponseEntity<Map<String, Object>> deleteEmployee(@PathVariable long empid) {
        employeeService.deleteEmployee(empid);
        return ResponseEntity.ok(Map.of(
                "message", "Employee #" + empid + " deleted successfully"
        ));
    }

    @GetMapping("/stats")
    public ResponseEntity<EmployeeStatsResponse> getStats() {
        return ResponseEntity.ok(employeeService.getStats());
    }
}
