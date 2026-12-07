package com.abes.hrmsdatabase.controller;

import com.abes.hrmsdatabase.dto.MonthlyAttendanceResponse;
import com.abes.hrmsdatabase.model.Attendance;
import com.abes.hrmsdatabase.service.AttendanceService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/v1/user/api/attendance")
public class AttendanceController {

    @Autowired
    private AttendanceService attendanceService;

    @PostMapping("/markattendance")
    public String markAttendance(@RequestBody Attendance attendance){
        System.out.println("Hi Inside markattedance");
        return  attendanceService.markAttendance(attendance);

    }

    @GetMapping("/employee/{empId}/monthly")
    public ResponseEntity<MonthlyAttendanceResponse> getMonthlyAttendance(@PathVariable long empId,@RequestParam int month,@RequestParam int year) {

        return ResponseEntity.ok(
                attendanceService.getMonthlyAttendance(
                        empId, month, year
                )
        );
    }



}