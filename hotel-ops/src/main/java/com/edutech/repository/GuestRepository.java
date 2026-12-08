package com.edutech.repository;

import com.edutech.model.Guest;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GuestRepository extends JpaRepository<Guest, Long> {
    boolean existsByGuestCode(String guestCode);
    boolean existsByEmailIgnoreCase(String email);
}