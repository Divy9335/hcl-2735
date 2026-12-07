
package com.abes.hrmsdatabase.repository;

import com.abes.hrmsdatabase.model.Employee;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface EmployeeRepository extends JpaRepository<Employee, Long> {

    // Check whether employee exists using email
    boolean existsByEmail(String email);

}
