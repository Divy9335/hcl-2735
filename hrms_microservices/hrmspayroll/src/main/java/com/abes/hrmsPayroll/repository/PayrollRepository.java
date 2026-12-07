package com.abes.hrmsPayroll.repository;

import com.abes.hrmsPayroll.entity.Payroll;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PayrollRepository extends JpaRepository<Payroll, Long> {

    Optional<Payroll> findByEmployeeIdAndMonthAndYear(Long employeeId, int month, int year);

    List<Payroll> findByEmployeeIdOrderByYearDescMonthDesc(Long employeeId);

    List<Payroll> findAllByOrderByYearDescMonthDescEmployeeIdAsc();

    List<Payroll> findByMonthAndYearOrderByEmployeeIdAsc(int month, int year);
}
