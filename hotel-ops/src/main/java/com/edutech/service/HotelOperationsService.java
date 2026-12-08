package com.edutech.service;

import com.edutech.exception.ConflictException;
import com.edutech.exception.ResourceNotFoundException;
import com.edutech.model.Guest;
import com.edutech.model.HousekeepingTask;
import com.edutech.model.Reservation;
import com.edutech.model.Room;
import com.edutech.model.RoomType;
import com.edutech.repository.GuestRepository;
import com.edutech.repository.HousekeepingTaskRepository;
import com.edutech.repository.ReservationRepository;
import com.edutech.repository.RoomRepository;
import com.edutech.repository.RoomTypeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
@Transactional
public class HotelOperationsService {

    private static final Set<String> VALID_ROOM_STATUSES =
            Set.of("Available", "Occupied", "Cleaning", "OutOfService");

    private final RoomTypeRepository roomTypeRepository;
    private final RoomRepository roomRepository;
    private final GuestRepository guestRepository;
    private final ReservationRepository reservationRepository;
    private final HousekeepingTaskRepository housekeepingTaskRepository;

    public HotelOperationsService(
            RoomTypeRepository roomTypeRepository,
            RoomRepository roomRepository,
            GuestRepository guestRepository,
            ReservationRepository reservationRepository,
            HousekeepingTaskRepository housekeepingTaskRepository) {
        this.roomTypeRepository = roomTypeRepository;
        this.roomRepository = roomRepository;
        this.guestRepository = guestRepository;
        this.reservationRepository = reservationRepository;
        this.housekeepingTaskRepository = housekeepingTaskRepository;
    }

    // --- Dashboard Summary ---
    public Map<String, Object> getDashboardSummary() {
        List<Room> rooms = roomRepository.findAll();
        List<Reservation> reservations = reservationRepository.findAll();
        List<HousekeepingTask> tasks = housekeepingTaskRepository.findAll();

        long occupiedRooms = rooms.stream()
                .filter(r -> "Occupied".equalsIgnoreCase(r.getRoomStatus()))
                .count();
        long readyRooms = rooms.stream()
                .filter(r -> "Available".equalsIgnoreCase(r.getRoomStatus()))
                .count();
        long cleaningRooms = rooms.stream()
                .filter(r -> "Cleaning".equalsIgnoreCase(r.getRoomStatus()))
                .count();
        long activeReservations = reservations.stream()
                .filter(res -> "Confirmed".equalsIgnoreCase(res.getBookingStatus())
                        || "CheckedIn".equalsIgnoreCase(res.getBookingStatus()))
                .count();
        long pendingTasks = tasks.stream()
                .filter(t -> !"Completed".equalsIgnoreCase(t.getTaskStatus()))
                .count();

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalRooms", rooms.size());
        summary.put("occupiedRooms", occupiedRooms);
        summary.put("readyRooms", readyRooms);
        summary.put("cleaningRooms", cleaningRooms);
        summary.put("activeReservations", activeReservations);
        summary.put("pendingTasks", pendingTasks);
        return summary;
    }

    // --- Room Types ---
    public List<RoomType> getAllRoomTypes() {
        return roomTypeRepository.findAll();
    }

    public RoomType createRoomType(RoomType roomType) {
        if (roomType.getTypeName() == null || roomType.getTypeName().trim().isEmpty()) {
            throw new IllegalArgumentException("Room type name is required.");
        }
        if (roomType.getBaseRate() == null || roomType.getBaseRate().doubleValue() <= 0) {
            throw new IllegalArgumentException("Base rate must be greater than 0.");
        }
        boolean dup = roomTypeRepository.findAll().stream()
                .anyMatch(rt -> rt.getTypeName().equalsIgnoreCase(roomType.getTypeName().trim()));
        if (dup) {
            throw new ConflictException("Room type already exists: " + roomType.getTypeName());
        }
        roomType.setTypeName(roomType.getTypeName().trim());
        return roomTypeRepository.save(roomType);
    }

    // --- Rooms & Availability ---
    public List<Room> getAllRooms() {
        return roomRepository.findAll();
    }

    public Room createRoom(Room room) {
        if (room.getRoomNumber() == null || room.getRoomNumber().trim().isEmpty()) {
            throw new IllegalArgumentException("Room number is required.");
        }
        if (room.getRoomType() == null) {
            throw new IllegalArgumentException("Room type is required.");
        }
        String cleanNum = room.getRoomNumber().trim();
        boolean dup = roomRepository.findAll().stream()
                .anyMatch(r -> r.getRoomNumber().equalsIgnoreCase(cleanNum));
        if (dup) {
            throw new ConflictException("Room number already exists: " + cleanNum);
        }

        if (room.getFloor() == null) {
            char firstChar = cleanNum.charAt(0);
            room.setFloor(Character.isDigit(firstChar) && firstChar != '0'
                    ? Character.getNumericValue(firstChar)
                    : 1);
        }
        if (room.getFloor() < 1 || room.getFloor() > 50) {
            throw new IllegalArgumentException("Floor must be between 1 and 50.");
        }

        String status = (room.getRoomStatus() == null || room.getRoomStatus().trim().isEmpty())
                ? "Available"
                : normalizeRoomStatus(room.getRoomStatus());

        room.setRoomNumber(cleanNum);
        room.setRoomStatus(status);
        return roomRepository.save(room);
    }

    public Room updateRoomStatus(Long id, String status) {
        Room room = roomRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found with ID: " + id));
        room.setRoomStatus(normalizeRoomStatus(status));
        return roomRepository.save(room);
    }

    private String normalizeRoomStatus(String status) {
        if (status == null || status.trim().isEmpty()) {
            return "Available";
        }
        String s = status.trim();
        if ("Ready".equalsIgnoreCase(s) || "Available".equalsIgnoreCase(s)) return "Available";
        if ("Occupied".equalsIgnoreCase(s)) return "Occupied";
        if ("Cleaning".equalsIgnoreCase(s) || "CleaningRequired".equalsIgnoreCase(s)) return "Cleaning";
        if ("OutOfService".equalsIgnoreCase(s) || "Maintenance".equalsIgnoreCase(s)) return "OutOfService";
        if (!VALID_ROOM_STATUSES.contains(s)) {
            throw new IllegalArgumentException("Invalid room status. Allowed: Available, Occupied, Cleaning, OutOfService.");
        }
        return s;
    }

    public List<Room> getAvailableRooms(LocalDate from, LocalDate to) {
        if (from == null || to == null || !to.isAfter(from)) {
            throw new IllegalArgumentException("Check-out date must be after check-in date.");
        }

        List<Room> allRooms = roomRepository.findAll();
        List<Reservation> allReservations = reservationRepository.findAll();

        return allRooms.stream()
                .filter(room -> !"OutOfService".equalsIgnoreCase(room.getRoomStatus()))
                .filter(room -> isRoomAvailable(room.getRoomId(), from, to, allReservations))
                .toList();
    }

    private boolean isRoomAvailable(Long roomId, LocalDate from, LocalDate to, List<Reservation> reservations) {
        return reservations.stream().noneMatch(res ->
                res.getRoom() != null
                        && res.getRoom().getRoomId().equals(roomId)
                        && !"CheckedOut".equalsIgnoreCase(res.getBookingStatus())
                        && !"Cancelled".equalsIgnoreCase(res.getBookingStatus())
                        && res.getCheckInDate().isBefore(to)
                        && res.getCheckOutDate().isAfter(from)
        );
    }

    // --- Guests ---
    public List<Guest> getAllGuests() {
        return guestRepository.findAll();
    }

    public Guest createGuest(Guest guest) {
        if (guest.getFullName() == null || !guest.getFullName().trim().matches("^[A-Za-z ]{2,60}$")) {
            throw new IllegalArgumentException("Guest name must be 2-60 letters and spaces only.");
        }
        if (guest.getPhone() == null || !guest.getPhone().trim().matches("^[6-9]\\d{9}$")) {
            throw new IllegalArgumentException("Mobile number must be a valid 10-digit number starting with 6-9.");
        }
        if (guest.getEmail() == null || !guest.getEmail().trim().matches("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")) {
            throw new IllegalArgumentException("Please enter a valid Email address (e.g., name@gmail.com).");
        }
        String cleanPhone = guest.getPhone().trim();
        guest.setFullName(guest.getFullName().trim());
        guest.setPhone(cleanPhone);
        guest.setEmail(guest.getEmail().trim().toLowerCase());

        if (guest.getGuestCode() == null || guest.getGuestCode().trim().isEmpty()) {
            guest.setGuestCode("GST-" + cleanPhone);
        }
        if (guest.getIdentityType() == null || guest.getIdentityType().trim().isEmpty()) {
            guest.setIdentityType("Aadhaar");
        }
        if (guest.getIdentityReference() == null || guest.getIdentityReference().trim().isEmpty()) {
            guest.setIdentityReference(cleanPhone);
        }
        return guestRepository.save(guest);
    }

    public Guest updateGuest(Long id, Guest updated) {
        Guest existing = guestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Guest not found with ID: " + id));
        if (updated.getFullName() != null && !updated.getFullName().trim().isEmpty()) {
            if (!updated.getFullName().trim().matches("^[A-Za-z ]{2,60}$")) {
                throw new IllegalArgumentException("Guest name must be 2-60 letters and spaces only.");
            }
            existing.setFullName(updated.getFullName().trim());
        }
        if (updated.getPhone() != null && !updated.getPhone().trim().isEmpty()) {
            if (!updated.getPhone().trim().matches("^[6-9]\\d{9}$")) {
                throw new IllegalArgumentException("Mobile number must be 10 digits starting with 6-9.");
            }
            existing.setPhone(updated.getPhone().trim());
        }
        if (updated.getEmail() != null && !updated.getEmail().trim().isEmpty()) {
            existing.setEmail(updated.getEmail().trim());
        }
        return guestRepository.save(existing);
    }

    public void deleteGuest(Long id) {
        if (!guestRepository.existsById(id)) {
            throw new ResourceNotFoundException("Guest not found with ID: " + id);
        }
        boolean hasReservations = reservationRepository.findAll().stream()
                .anyMatch(r -> r.getGuest() != null && r.getGuest().getGuestId().equals(id));
        if (hasReservations) {
            throw new ConflictException("Cannot delete this guest because they have existing reservations. Delete their reservations first.");
        }
        guestRepository.deleteById(id);
    }

    // --- Reservations ---
    public List<Reservation> getAllReservations() {
        return reservationRepository.findAll();
    }

    public Reservation createReservation(Reservation reservation) {
        if (reservation.getCheckInDate() == null || reservation.getCheckOutDate() == null
                || !reservation.getCheckOutDate().isAfter(reservation.getCheckInDate())) {
            throw new IllegalArgumentException("Check-out date must be after check-in date.");
        }

        boolean dup = reservationRepository.findAll().stream()
                .anyMatch(r -> r.getReservationNumber().equalsIgnoreCase(reservation.getReservationNumber()));
        if (dup) {
            throw new ConflictException("Reservation number already exists: " + reservation.getReservationNumber());
        }

        Guest guest = guestRepository.findById(reservation.getGuest().getGuestId())
                .orElseThrow(() -> new ResourceNotFoundException("Guest not found"));
        Room room = roomRepository.findById(reservation.getRoom().getRoomId())
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));

        if (!isRoomAvailable(room.getRoomId(), reservation.getCheckInDate(), reservation.getCheckOutDate(), reservationRepository.findAll())) {
            throw new ConflictException("Room " + room.getRoomNumber() + " is already booked for the selected dates.");
        }

        long nights = ChronoUnit.DAYS.between(reservation.getCheckInDate(), reservation.getCheckOutDate());
        BigDecimal rate = new BigDecimal(String.valueOf(room.getRoomType().getBaseRate()));
        BigDecimal total = rate.multiply(BigDecimal.valueOf(nights));

        reservation.setGuest(guest);
        reservation.setRoom(room);
        reservation.setBookingStatus("Confirmed");
        reservation.setTotalAmount(total);

        return reservationRepository.save(reservation);
    }

    public List<Reservation> createDirectReservation(
            String reservationNumber,
            String guestName,
            String mobileNumber,
            String email,
            List<String> roomNumbers,
            LocalDate checkInDate,
            LocalDate checkOutDate,
            int guestCount) {

        if (reservationNumber == null || !reservationNumber.trim().matches("^RES-\\d{4}-\\d{3,4}$")) {
            throw new IllegalArgumentException("Reservation # must follow format RES-YYYY-NNN (e.g., RES-2026-015).");
        }
        if (guestName == null || !guestName.trim().matches("^[A-Za-z ]{2,60}$")) {
            throw new IllegalArgumentException("Guest Name must be 2-60 letters and spaces only.");
        }
        if (mobileNumber == null || !mobileNumber.trim().matches("^[6-9]\\d{9}$")) {
            throw new IllegalArgumentException("Mobile Number must be a valid 10-digit number starting with 6-9.");
        }
        if (email == null || !email.trim().matches("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")) {
            throw new IllegalArgumentException("Please enter a valid Email address (e.g., name@gmail.com).");
        }
        if (roomNumbers == null || roomNumbers.isEmpty() || roomNumbers.size() > 10) {
            throw new IllegalArgumentException("Please select between 1 and 10 rooms.");
        }
        if (checkInDate == null || checkOutDate == null || !checkOutDate.isAfter(checkInDate)) {
            throw new IllegalArgumentException("Check-out date must be after check-in date.");
        }
        if (guestCount < 1 || guestCount > 20) {
            throw new IllegalArgumentException("Guest count must be between 1 and 20.");
        }

        String cleanResNum = reservationNumber.trim().toUpperCase();
        String cleanName = guestName.trim();
        String cleanPhone = mobileNumber.trim();
        String cleanEmail = email.trim().toLowerCase();

        boolean exists = reservationRepository.findAll().stream()
                .anyMatch(r -> r.getReservationNumber().equalsIgnoreCase(cleanResNum)
                        || r.getReservationNumber().toUpperCase().startsWith(cleanResNum + "-"));
        if (exists) {
            throw new ConflictException("Reservation number already exists: " + cleanResNum);
        }

        Set<String> seenRooms = new HashSet<>();
        List<Room> availableRooms = getAvailableRooms(checkInDate, checkOutDate);
        List<Room> roomsToBook = new ArrayList<>();

        for (String rawRoomNum : roomNumbers) {
            String cleanRoomNum = rawRoomNum == null ? "" : rawRoomNum.trim();
            if (cleanRoomNum.isEmpty()) {
                throw new IllegalArgumentException("Every selected room must have a valid Room Number.");
            }
            if (!seenRooms.add(cleanRoomNum.toUpperCase())) {
                throw new IllegalArgumentException("Duplicate room selected (" + cleanRoomNum + "). Choose different rooms.");
            }
            Room room = roomRepository.findAll().stream()
                    .filter(r -> cleanRoomNum.equalsIgnoreCase(r.getRoomNumber()))
                    .findFirst()
                    .orElseThrow(() -> new ResourceNotFoundException("Room not found: " + cleanRoomNum));

            boolean isFree = availableRooms.stream()
                    .anyMatch(r -> r.getRoomId().equals(room.getRoomId()));
            if (!isFree) {
                throw new ConflictException("Room " + cleanRoomNum + " is already booked for the selected dates.");
            }
            roomsToBook.add(room);
        }

        Guest guest = guestRepository.findAll().stream()
                .filter(g -> cleanPhone.equals(g.getPhone()))
                .findFirst()
                .orElseGet(() -> {
                    Guest g = new Guest();
                    g.setGuestCode("GST-" + cleanPhone);
                    g.setFullName(cleanName);
                    g.setPhone(cleanPhone);
                    g.setEmail(cleanEmail);
                    g.setIdentityType("Mobile");
                    g.setIdentityReference(cleanPhone);
                    return guestRepository.save(g);
                });

        boolean updatedGuest = false;
        if (!cleanName.equals(guest.getFullName())) {
            guest.setFullName(cleanName);
            updatedGuest = true;
        }
        if (!cleanEmail.equalsIgnoreCase(guest.getEmail())) {
            guest.setEmail(cleanEmail);
            updatedGuest = true;
        }
        if (updatedGuest) {
            guest = guestRepository.save(guest);
        }

        long nights = ChronoUnit.DAYS.between(checkInDate, checkOutDate);
        List<Reservation> savedReservations = new ArrayList<>();

        for (int i = 0; i < roomsToBook.size(); i++) {
            Room room = roomsToBook.get(i);
            Reservation res = new Reservation();
            res.setReservationNumber(roomsToBook.size() == 1 ? cleanResNum : cleanResNum + "-" + (i + 1));
            res.setGuest(guest);
            res.setRoom(room);
            res.setCheckInDate(checkInDate);
            res.setCheckOutDate(checkOutDate);
            res.setGuestCount(guestCount);
            res.setBookingStatus("Confirmed");

            BigDecimal rate = new BigDecimal(String.valueOf(room.getRoomType().getBaseRate()));
            BigDecimal total = rate.multiply(BigDecimal.valueOf(nights));
            res.setTotalAmount(total);

            savedReservations.add(reservationRepository.save(res));
        }

        return savedReservations;
    }

    public Reservation updateReservation(Long id, Reservation updated) {
        Reservation existing = reservationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation not found with ID: " + id));

        String previousStatus = existing.getBookingStatus();
        if (updated.getBookingStatus() != null) {
            existing.setBookingStatus(updated.getBookingStatus());
        }
        if (updated.getGuestCount() != null) {
            existing.setGuestCount(updated.getGuestCount());
        }

        Reservation saved = reservationRepository.save(existing);
        Room room = saved.getRoom();

        // Check-In updates room status to Occupied
        if ("CheckedIn".equalsIgnoreCase(saved.getBookingStatus())
                && !"CheckedIn".equalsIgnoreCase(previousStatus)
                && room != null) {
            room.setRoomStatus("Occupied");
            roomRepository.save(room);
        }

        // Check-Out updates room status to Cleaning and creates a Pending housekeeping task
        if ("CheckedOut".equalsIgnoreCase(saved.getBookingStatus())
                && !"CheckedOut".equalsIgnoreCase(previousStatus)) {
            if (room != null) {
                room.setRoomStatus("Cleaning");
                roomRepository.save(room);
            }
            HousekeepingTask task = new HousekeepingTask();
            task.setRoom(room);
            task.setReservation(saved);
            task.setTaskDate(LocalDate.now());
            task.setTaskType("TurnoverCleaning");
            task.setAssignedTo("Unassigned");
            task.setTaskStatus("Pending");
            task.setRemarks("Auto-created on checkout for " + saved.getReservationNumber());
            housekeepingTaskRepository.save(task);
        }

        return saved;
    }

    public void deleteReservation(Long id) {
        Reservation existing = reservationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation not found with ID: " + id));
        Room room = existing.getRoom();
        if (room != null && "Occupied".equalsIgnoreCase(room.getRoomStatus())) {
            room.setRoomStatus("Available");
            roomRepository.save(room);
        }
        reservationRepository.deleteById(id);
    }

    // --- Housekeeping Tasks ---
    public List<HousekeepingTask> getAllHousekeepingTasks() {
        return housekeepingTaskRepository.findAll();
    }

    public HousekeepingTask createHousekeepingTask(HousekeepingTask task) {
        if (task.getRoom() == null || task.getRoom().getRoomId() == null) {
            throw new IllegalArgumentException("Room is required for a housekeeping task.");
        }
        if (task.getAssignedTo() == null || task.getAssignedTo().trim().isEmpty()) {
            throw new IllegalArgumentException("Assigned staff name is required.");
        }
        Room room = roomRepository.findById(task.getRoom().getRoomId())
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));

        task.setRoom(room);
        task.setAssignedTo(task.getAssignedTo().trim());
        if (task.getTaskStatus() == null || task.getTaskStatus().isEmpty()) {
            task.setTaskStatus("Pending");
        }
        if (!"Completed".equalsIgnoreCase(task.getTaskStatus())) {
            room.setRoomStatus("Cleaning");
            roomRepository.save(room);
        }
        return housekeepingTaskRepository.save(task);
    }

    public HousekeepingTask updateHousekeepingTask(Long id, HousekeepingTask updated) {
        HousekeepingTask existing = housekeepingTaskRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Housekeeping task not found with ID: " + id));

        if (updated.getTaskDate() != null) existing.setTaskDate(updated.getTaskDate());
        if (updated.getTaskType() != null) existing.setTaskType(updated.getTaskType());
        if (updated.getAssignedTo() != null && !updated.getAssignedTo().trim().isEmpty()) {
            existing.setAssignedTo(updated.getAssignedTo().trim());
        }
        if (updated.getTaskStatus() != null) existing.setTaskStatus(updated.getTaskStatus());
        if (updated.getRemarks() != null) existing.setRemarks(updated.getRemarks());

        HousekeepingTask saved = housekeepingTaskRepository.save(existing);

        // Completing housekeeping sets the room back to Available (Ready)
        if ("Completed".equalsIgnoreCase(saved.getTaskStatus()) && saved.getRoom() != null) {
            Room room = saved.getRoom();
            room.setRoomStatus("Available");
            roomRepository.save(room);
        }

        return saved;
    }
}