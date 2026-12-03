package org.abes.hrmsapigateway;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class HrmsapigatewayApplication {

    public static void main(String[] args){
        SpringApplication.run(HrmsapigatewayApplication.class, args);
        System.out.println("This is HrmsApi Gateway");
    }

}
