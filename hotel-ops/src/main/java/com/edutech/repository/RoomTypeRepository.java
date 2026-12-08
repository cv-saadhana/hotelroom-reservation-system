package com.edutech.repository;

import com.edutech.model.RoomType;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoomTypeRepository extends JpaRepository<RoomType, Long> {
    boolean existsByTypeNameIgnoreCase(String typeName);
}
