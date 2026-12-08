package com.edutech.repository;

import com.edutech.model.Room;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;

public interface RoomRepository extends JpaRepository<Room, Long> {

    boolean existsByRoomNumber(String roomNumber);

    @Query("""
        SELECT r FROM Room r
        WHERE r.active = true
          AND r.roomStatus <> 'OutOfService'
          AND r.roomId NOT IN (
            SELECT res.room.roomId FROM Reservation res
            WHERE res.bookingStatus IN ('Confirmed', 'CheckedIn')
              AND res.checkInDate < :toDate
              AND res.checkOutDate > :fromDate
          )
        ORDER BY r.floor ASC, r.roomNumber ASC
        """)
    List<Room> findAvailableRoomsForRange(
        @Param("fromDate") LocalDate fromDate,
        @Param("toDate") LocalDate toDate
    );
}
