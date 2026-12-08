package com.edutech.repository;

import com.edutech.model.HousekeepingTask;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface HousekeepingTaskRepository extends JpaRepository<HousekeepingTask, Long> {

    List<HousekeepingTask> findAllByOrderByTaskDateDescTaskIdDesc();

    Optional<HousekeepingTask> findFirstByReservation_ReservationIdOrderByTaskIdDesc(Long reservationId);
}