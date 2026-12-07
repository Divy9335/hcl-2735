package com.abes.hrmsdatabase.dto;

import java.util.Map;

public class EmployeeStatsResponse {
    private long totalEmployees;
    private long activeEmployees;
    private long presentToday;
    private Map<String, Long> departmentCounts;
    private Map<String, Long> stackCounts;

    public EmployeeStatsResponse() {}

    public EmployeeStatsResponse(
            long totalEmployees,
            long activeEmployees,
            long presentToday,
            Map<String, Long> departmentCounts,
            Map<String, Long> stackCounts) {
        this.totalEmployees = totalEmployees;
        this.activeEmployees = activeEmployees;
        this.presentToday = presentToday;
        this.departmentCounts = departmentCounts;
        this.stackCounts = stackCounts;
    }

    public long getTotalEmployees() {
        return totalEmployees;
    }

    public void setTotalEmployees(long totalEmployees) {
        this.totalEmployees = totalEmployees;
    }

    public long getActiveEmployees() {
        return activeEmployees;
    }

    public void setActiveEmployees(long activeEmployees) {
        this.activeEmployees = activeEmployees;
    }

    public long getPresentToday() {
        return presentToday;
    }

    public void setPresentToday(long presentToday) {
        this.presentToday = presentToday;
    }

    public Map<String, Long> getDepartmentCounts() {
        return departmentCounts;
    }

    public void setDepartmentCounts(Map<String, Long> departmentCounts) {
        this.departmentCounts = departmentCounts;
    }

    public Map<String, Long> getStackCounts() {
        return stackCounts;
    }

    public void setStackCounts(Map<String, Long> stackCounts) {
        this.stackCounts = stackCounts;
    }
}
