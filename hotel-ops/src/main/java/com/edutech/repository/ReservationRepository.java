package com.edutech.repository;

import com.edutech.model.Reservation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    boolean existsByReservationNumber(String reservationNumber);

    @Query("""
        SELECT COUNT(res) > 0 FROM Reservation res
        WHERE res.room.roomId = :roomId
          AND res.bookingStatus IN ('Confirmed', 'CheckedIn')
          AND res.checkInDate < :checkOutDate
          AND res.checkOutDate > :checkInDate
          AND (:excludeReservationId IS NULL OR res.reservationId <> :excludeReservationId)
        """)
    boolean existsOverlappingReservation(
        @Param("roomId") Long roomId,
        @Param("checkInDate") LocalDate checkInDate,
        @Param("checkOutDate") LocalDate checkOutDate,
        @Param("excludeReservationId") Long excludeReservationId
    );

    List<Reservation> findByRoom_RoomIdOrderByCheckInDateDesc(Long roomId);
}
