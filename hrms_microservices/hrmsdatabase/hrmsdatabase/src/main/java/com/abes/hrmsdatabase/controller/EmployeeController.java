package com.abes.hrmsdatabase.controller;

import com.abes.hrmsdatabase.model.Employee;
import com.abes.hrmsdatabase.service.EmployeeService;
import org.springframework.aop.scope.ScopedProxyUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

@RestController
@CrossOrigin("http://localhost:5173/")
@RequestMapping("/v1/user/api")
public class EmployeeController {
    @Autowired
    private EmployeeService employeeService;
    @GetMapping("/")
    public String msg(){
        return "<h2>Welcome to Sptinboot App development</h2>";
    }

    @PostMapping("/addemp")
    public String addnewEmployee(@RequestBody Employee emp){
        System.out.println("Inside addemp endpoint");
        System.out.println(emp.getEmail());
        return  employeeService.createNewEmployee(emp);
    }

    @PostMapping("/login")
    public String login(@RequestParam long empid, @RequestParam String password){

        return "";

    }

    @GetMapping("findbyid/{empid}")
    public Employee getEmpById(@PathVariable long empid){
        System.out.println("Employee id:"+empid);
        return employeeService.getEmployeeById(empid);
    }


}