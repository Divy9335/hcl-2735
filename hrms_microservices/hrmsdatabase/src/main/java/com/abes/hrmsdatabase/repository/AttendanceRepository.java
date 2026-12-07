package com.abes.hrmsdatabase.repository;

import com.abes.hrmsdatabase.model.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface AttendanceRepository extends JpaRepository<Attendance, Long> {

    @Query("""
                SELECT COUNT(DISTINCT a.attendancedate)
                FROM attendance a
                WHERE a.employee.empId = :empId
                AND a.attendancedate BETWEEN :startDate AND :endDate
            """)
    long countPresentDays(
            @Param("empId") long empId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    @Query("""
                SELECT COUNT(DISTINCT a.employee.empId)
                FROM attendance a
                WHERE a.attendancedate = :date
            """)
    long countDistinctEmployeesOnDate(@Param("date") LocalDate date);

    Optional<Attendance> findByEmployeeEmpIdAndAttendancedate(long empId, LocalDate attendancedate);

    List<Attendance> findByEmployeeEmpIdOrderByAttendancedateDesc(long empId);

    List<Attendance> findByEmployeeEmpIdAndAttendancedateBetweenOrderByAttendancedateDesc(
            long empId, LocalDate startDate, LocalDate endDate
    );

    List<Attendance> findByAttendancedateOrderByEmployeeEmpIdAsc(LocalDate date);

    List<Attendance> findByAttendancedateBetweenOrderByAttendancedateDesc(
            LocalDate startDate, LocalDate endDate
    );

    List<Attendance> findAllByOrderByAttendancedateDesc();

    void deleteByEmployeeEmpId(long empId);
}
