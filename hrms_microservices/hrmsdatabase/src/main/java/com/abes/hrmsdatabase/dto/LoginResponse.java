package com.abes.hrmsdatabase.dto;

import com.abes.hrmsdatabase.model.Employee;

public class LoginResponse {
    private boolean authenticated;
    private String message;
    private Employee employee;

    public LoginResponse() {}

    public LoginResponse(boolean authenticated, String message, Employee employee) {
        this.authenticated = authenticated;
        this.message = message;
        this.employee = employee;
    }

    public boolean isAuthenticated() {
        return authenticated;
    }

    public void setAuthenticated(boolean authenticated) {
        this.authenticated = authenticated;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public Employee getEmployee() {
        return employee;
    }

    public void setEmployee(Employee employee) {
        this.employee = employee;
    }
}
