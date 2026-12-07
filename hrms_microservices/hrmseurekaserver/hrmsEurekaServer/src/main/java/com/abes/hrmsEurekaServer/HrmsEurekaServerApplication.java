package com.abes.hrmsEurekaServer;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.netflix.eureka.server.EnableEurekaServer;

@SpringBootApplication
@EnableEurekaServer
public class HrmsEurekaServerApplication {

	public static void main(String[] args) {
		SpringApplication.run(HrmsEurekaServerApplication.class, args);
		System.out.println("Application started");
	}

}
