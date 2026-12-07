package com.abes.hrmsPayroll.repository;

import com.abes.hrmsPayroll.*;

import java.util.Optional;

import com.abes.hrmsPayroll.entity.SalaryStructure;
import org.springframework.data.jpa.repository.JpaRepository;



public interface SalaryStructureRepository
        extends JpaRepository<SalaryStructure, Long> {

    Optional<SalaryStructure> findByEmployeeId(Long employeeId);
}