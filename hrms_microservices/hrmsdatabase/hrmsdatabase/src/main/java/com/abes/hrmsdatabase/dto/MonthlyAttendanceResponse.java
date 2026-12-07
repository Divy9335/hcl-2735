package com.abes.hrmsdatabase.dto;



public class MonthlyAttendanceResponse {

    private long empId;
    private String empName;
    private String designation;

    private int month;
    private int year;

    private int presentDays;

    public long getEmpId() {
        return empId;
    }

    public void setEmpId(long empId) {
        this.empId = empId;
    }

    public String getEmpName() {
        return empName;
    }

    public void setEmpName(String empName) {
        this.empName = empName;
    }

    public String getDesignation() {
        return designation;
    }

    public void setDesignation(String designation) {
        this.designation = designation;
    }

    public int getMonth() {
        return month;
    }

    public void setMonth(int month) {
        this.month = month;
    }

    public int getYear() {
        return year;
    }

    public void setYear(int year) {
        this.year = year;
    }

    public int getPresentDays() {
        return presentDays;
    }

    public void setPresentDays(int presentDays) {
        this.presentDays = presentDays;
    }

    public MonthlyAttendanceResponse() {
    }

    public MonthlyAttendanceResponse(
            long empId,
            String empName,
            String designation,
            int month,
            int year,
            int presentDays) {

        this.empId = empId;
        this.empName = empName;
        this.designation = designation;
        this.month = month;
        this.year = year;
        this.presentDays = presentDays;
    }


}