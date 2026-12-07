package com.abes.hrmsdatabase.controller;

import com.abes.hrmsdatabase.dto.AttendanceLogResponse;
import com.abes.hrmsdatabase.dto.MonthlyAttendanceResponse;
import com.abes.hrmsdatabase.model.Attendance;
import com.abes.hrmsdatabase.service.AttendanceService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@CrossOrigin(origins = "*")
@RequestMapping("/v1/user/api/attendance")
public class AttendanceController {

    private final AttendanceService attendanceService;

    public AttendanceController(AttendanceService attendanceService) {
        this.attendanceService = attendanceService;
    }

    @PostMapping("/markattendance")
    public ResponseEntity<Map<String, Object>> markAttendance(@RequestBody Attendance attendance) {
        AttendanceLogResponse saved = attendanceService.markAttendance(attendance);
        return ResponseEntity.ok(Map.of(
                "message", "Attendance marked successfully",
                "record", saved
        ));
    }

    @PostMapping("/check-in")
    public ResponseEntity<AttendanceLogResponse> checkIn(
            @RequestParam long empId,
            @RequestParam(required = false) String comment) {
        return ResponseEntity.ok(attendanceService.checkIn(empId, comment));
    }

    @PostMapping("/check-out")
    public ResponseEntity<AttendanceLogResponse> checkOut(
            @RequestParam long empId,
            @RequestParam(required = false) String comment) {
        return ResponseEntity.ok(attendanceService.checkOut(empId, comment));
    }

    @GetMapping("/employee/{empId}/monthly")
    public ResponseEntity<MonthlyAttendanceResponse> getMonthlyAttendance(
            @PathVariable long empId,
            @RequestParam int month,
            @RequestParam int year) {
        return ResponseEntity.ok(attendanceService.getMonthlyAttendance(empId, month, year));
    }

    @GetMapping("/logs")
    public ResponseEntity<List<AttendanceLogResponse>> getAttendanceLogs(
            @RequestParam(required = false) Long empId,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(attendanceService.getAttendanceLogs(empId, month, year, date));
    }

    @PutMapping("/{attendanceId}")
    public ResponseEntity<AttendanceLogResponse> updateAttendance(
            @PathVariable Long attendanceId,
            @RequestBody Attendance updated) {
        return ResponseEntity.ok(attendanceService.updateAttendance(attendanceId, updated));
    }

    @DeleteMapping("/{attendanceId}")
    public ResponseEntity<Map<String, Object>> deleteAttendance(@PathVariable Long attendanceId) {
        attendanceService.deleteAttendance(attendanceId);
        return ResponseEntity.ok(Map.of(
                "message", "Attendance record #" + attendanceId + " deleted"
        ));
    }
}
