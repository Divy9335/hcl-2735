package com.abes.hrmsPayroll;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;

@SpringBootApplication
@EnableFeignClients(basePackages = "com.abes.hrmsPayroll.client")
public class HrmsPayrollApplication {

	public static void main(String[] args) {
		SpringApplication.run(HrmsPayrollApplication.class, args);
		System.out.println("Payroll service started");
	}
}