package com.edutech.controller;

import com.edutech.model.Guest;
import com.edutech.model.HousekeepingTask;
import com.edutech.model.Reservation;
import com.edutech.model.Room;
import com.edutech.model.RoomType;
import com.edutech.service.HotelOperationsService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class HotelOperationsController {

    private final HotelOperationsService service;

    public HotelOperationsController(HotelOperationsService service) {
        this.service = service;
    }

    // --- Dashboard ---
    @GetMapping("/dashboard")
    public Map<String, Object> getDashboard() {
        return service.getDashboardSummary();
    }

    // --- Room Types ---
    @GetMapping("/room-types")
    public List<RoomType> getAllRoomTypes() {
        return service.getAllRoomTypes();
    }

    @PostMapping("/room-types")
    public ResponseEntity<RoomType> createRoomType(@RequestBody RoomType roomType) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createRoomType(roomType));
    }

    // --- Rooms & Availability ---
    @GetMapping("/rooms")
    public List<Room> getAllRooms() {
        return service.getAllRooms();
    }

    @PostMapping("/rooms")
    public ResponseEntity<Room> createRoom(@RequestBody Room room) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createRoom(room));
    }

    @PutMapping("/rooms/{id}/status")
    public ResponseEntity<Room> updateRoomStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(service.updateRoomStatus(id, body.get("roomStatus")));
    }

    @GetMapping("/rooms/availability")
    public List<Room> getAvailableRooms(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return service.getAvailableRooms(from, to);
    }

    // --- Guests ---
    @GetMapping("/guests")
    public List<Guest> getAllGuests() {
        return service.getAllGuests();
    }

    @PostMapping("/guests")
    public ResponseEntity<Guest> createGuest(@RequestBody Guest guest) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createGuest(guest));
    }

    @PutMapping("/guests/{id}")
    public ResponseEntity<Guest> updateGuest(@PathVariable Long id, @RequestBody Guest guest) {
        return ResponseEntity.ok(service.updateGuest(id, guest));
    }

    @DeleteMapping("/guests/{id}")
    public ResponseEntity<Void> deleteGuest(@PathVariable Long id) {
        service.deleteGuest(id);
        return ResponseEntity.noContent().build();
    }

    // --- Reservations ---
    @GetMapping("/reservations")
    public List<Reservation> getAllReservations() {
        return service.getAllReservations();
    }

    @PostMapping("/reservations")
    public ResponseEntity<Reservation> createReservation(@RequestBody Reservation reservation) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createReservation(reservation));
    }

    @PostMapping("/reservations/direct")
    public ResponseEntity<List<Reservation>> createDirectReservation(@RequestBody Map<String, Object> body) {
        String reservationNumber = String.valueOf(body.get("reservationNumber"));
        String guestName = String.valueOf(body.get("guestName"));
        String mobileNumber = String.valueOf(body.get("mobileNumber"));
        String email = body.get("email") != null ? String.valueOf(body.get("email")) : "";
        LocalDate checkInDate = LocalDate.parse(String.valueOf(body.get("checkInDate")));
        LocalDate checkOutDate = LocalDate.parse(String.valueOf(body.get("checkOutDate")));
        int guestCount = Integer.parseInt(String.valueOf(body.get("guestCount")));

        List<String> roomNumbers = new ArrayList<>();
        Object rawList = body.get("roomNumbers");
        if (rawList instanceof List<?> list) {
            for (Object item : list) {
                roomNumbers.add(String.valueOf(item));
            }
        } else if (body.get("roomNumber") != null) {
            roomNumbers.add(String.valueOf(body.get("roomNumber")));
        }

        List<Reservation> created = service.createDirectReservation(
                reservationNumber, guestName, mobileNumber, email, roomNumbers,
                checkInDate, checkOutDate, guestCount
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/reservations/{id}")
    public ResponseEntity<Reservation> updateReservation(
            @PathVariable Long id,
            @RequestBody Reservation reservation) {
        return ResponseEntity.ok(service.updateReservation(id, reservation));
    }

    @DeleteMapping("/reservations/{id}")
    public ResponseEntity<Void> deleteReservation(@PathVariable Long id) {
        service.deleteReservation(id);
        return ResponseEntity.noContent().build();
    }

    // --- Housekeeping Tasks ---
    @GetMapping("/housekeeping-tasks")
    public List<HousekeepingTask> getAllHousekeepingTasks() {
        return service.getAllHousekeepingTasks();
    }

    @PostMapping("/housekeeping-tasks")
    public ResponseEntity<HousekeepingTask> createHousekeepingTask(@RequestBody HousekeepingTask task) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createHousekeepingTask(task));
    }

    @PutMapping("/housekeeping-tasks/{id}")
    public ResponseEntity<HousekeepingTask> updateHousekeepingTask(
            @PathVariable Long id,
            @RequestBody HousekeepingTask task) {
        return ResponseEntity.ok(service.updateHousekeepingTask(id, task));
    }
}