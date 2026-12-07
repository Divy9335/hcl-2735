package com.abes.hrmsPayroll.dto;

import java.math.BigDecimal;

public class PayrollSummaryResponse {
    private int month;
    private int year;
    private int totalProcessed;
    private BigDecimal totalGross;
    private BigDecimal totalDeductions;
    private BigDecimal totalNet;

    public PayrollSummaryResponse() {}

    public PayrollSummaryResponse(
            int month,
            int year,
            int totalProcessed,
            BigDecimal totalGross,
            BigDecimal totalDeductions,
            BigDecimal totalNet) {
        this.month = month;
        this.year = year;
        this.totalProcessed = totalProcessed;
        this.totalGross = totalGross;
        this.totalDeductions = totalDeductions;
        this.totalNet = totalNet;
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

    public int getTotalProcessed() {
        return totalProcessed;
    }

    public void setTotalProcessed(int totalProcessed) {
        this.totalProcessed = totalProcessed;
    }

    public BigDecimal getTotalGross() {
        return totalGross;
    }

    public void setTotalGross(BigDecimal totalGross) {
        this.totalGross = totalGross;
    }

    public BigDecimal getTotalDeductions() {
        return totalDeductions;
    }

    public void setTotalDeductions(BigDecimal totalDeductions) {
        this.totalDeductions = totalDeductions;
    }

    public BigDecimal getTotalNet() {
        return totalNet;
    }

    public void setTotalNet(BigDecimal totalNet) {
        this.totalNet = totalNet;
    }
}
