package com.abes.hrmsPayroll.repository;



import java.util.List;
import java.util.Optional;

import com.abes.hrmsPayroll.entity.Payroll;
import org.springframework.data.jpa.repository.JpaRepository;



public interface PayrollRepository
        extends JpaRepository<Payroll, Long> {

    Optional<Payroll> findByEmployeeIdAndMonthAndYear(
            Long employeeId, int month, int year
    );

    List<Payroll> findByEmployeeId(Long employeeId);
}