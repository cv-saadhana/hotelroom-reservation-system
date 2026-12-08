-- ============================================================================
-- Hotel Room Reservation and Housekeeping System
-- MySQL InnoDB Schema & Sample Seed Data Script
-- ============================================================================

CREATE DATABASE IF NOT EXISTS hotel_ops_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE hotel_ops_db;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS housekeeping_task;
DROP TABLE IF EXISTS reservation;
DROP TABLE IF EXISTS room;
DROP TABLE IF EXISTS guest;
DROP TABLE IF EXISTS room_type;

SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- 1. ROOM_TYPE
-- ----------------------------------------------------------------------------
CREATE TABLE room_type (
  room_type_id   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  type_name      VARCHAR(80)     NOT NULL,
  description    VARCHAR(255)    NULL,
  base_rate      DECIMAL(10, 2)  NOT NULL,
  max_occupancy  INT             NOT NULL,
  created_at     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (room_type_id),
  CONSTRAINT uq_room_type_name UNIQUE (type_name),
  CONSTRAINT chk_room_type_base_rate CHECK (base_rate >= 0),
  CONSTRAINT chk_room_type_max_occ CHECK (max_occupancy > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. ROOM
-- ----------------------------------------------------------------------------
CREATE TABLE room (
  room_id      BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  room_number  VARCHAR(20)     NOT NULL,
  floor        INT             NOT NULL,
  room_type_id BIGINT UNSIGNED NOT NULL,
  room_status  VARCHAR(20)     NOT NULL DEFAULT 'Available',
  active       BOOLEAN         NOT NULL DEFAULT TRUE,
  created_at   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (room_id),
  CONSTRAINT uq_room_number UNIQUE (room_number),
  CONSTRAINT fk_room_room_type
    FOREIGN KEY (room_type_id) REFERENCES room_type (room_type_id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT chk_room_status
    CHECK (room_status IN ('Available', 'Occupied', 'Cleaning', 'OutOfService'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_room_type_status ON room (room_type_id, room_status);

-- ----------------------------------------------------------------------------
-- 3. GUEST
-- ----------------------------------------------------------------------------
CREATE TABLE guest (
  guest_id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  guest_code         VARCHAR(30)     NOT NULL,
  full_name          VARCHAR(120)    NOT NULL,
  phone              VARCHAR(25)     NOT NULL,
  email              VARCHAR(120)    NOT NULL,
  address            VARCHAR(255)    NULL,
  identity_type      VARCHAR(40)     NOT NULL,
  identity_reference VARCHAR(80)     NOT NULL,
  created_at         DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (guest_id),
  CONSTRAINT uq_guest_code UNIQUE (guest_code),
  CONSTRAINT uq_guest_email UNIQUE (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. RESERVATION
-- ----------------------------------------------------------------------------
CREATE TABLE reservation (
  reservation_id     BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  reservation_number VARCHAR(30)     NOT NULL,
  guest_id           BIGINT UNSIGNED NOT NULL,
  room_id            BIGINT UNSIGNED NOT NULL,
  check_in_date      DATE            NOT NULL,
  check_out_date     DATE            NOT NULL,
  guest_count        INT             NOT NULL,
  booking_status     VARCHAR(20)     NOT NULL DEFAULT 'Confirmed',
  total_amount       DECIMAL(10, 2)  NOT NULL,
  created_at         DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (reservation_id),
  CONSTRAINT uq_reservation_number UNIQUE (reservation_number),
  CONSTRAINT fk_reservation_guest
    FOREIGN KEY (guest_id) REFERENCES guest (guest_id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_reservation_room
    FOREIGN KEY (room_id) REFERENCES room (room_id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT chk_reservation_dates CHECK (check_out_date > check_in_date),
  CONSTRAINT chk_reservation_guest_count CHECK (guest_count > 0),
  CONSTRAINT chk_reservation_total_amount CHECK (total_amount >= 0),
  CONSTRAINT chk_reservation_status
    CHECK (booking_status IN ('Confirmed', 'CheckedIn', 'CheckedOut', 'Cancelled'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_reservation_room_dates
  ON reservation (room_id, check_in_date, check_out_date, booking_status);

-- ----------------------------------------------------------------------------
-- 5. HOUSEKEEPING_TASK
-- ----------------------------------------------------------------------------
CREATE TABLE housekeeping_task (
  task_id        BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  room_id        BIGINT UNSIGNED NOT NULL,
  reservation_id BIGINT UNSIGNED NULL,
  task_date      DATE            NOT NULL,
  task_type      VARCHAR(40)     NOT NULL,
  assigned_to    VARCHAR(100)    NULL,
  task_status    VARCHAR(20)     NOT NULL DEFAULT 'Pending',
  remarks        VARCHAR(255)    NULL,
  created_at     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (task_id),
  CONSTRAINT fk_task_room
    FOREIGN KEY (room_id) REFERENCES room (room_id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_task_reservation
    FOREIGN KEY (reservation_id) REFERENCES reservation (reservation_id)
    ON UPDATE CASCADE
    ON DELETE SET NULL,
  CONSTRAINT chk_task_status
    CHECK (task_status IN ('Pending', 'InProgress', 'Completed'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_task_room_status_date
  ON housekeeping_task (room_id, task_status, task_date);

-- ============================================================================
-- SAMPLE SEED DATA
-- ============================================================================

INSERT INTO room_type (type_name, description, base_rate, max_occupancy) VALUES
  ('Standard Single', 'Cozy single room with work desk and queen bed', 2800.00, 1),
  ('Deluxe Double',   'Spacious double room with city view and seating area', 4200.00, 2),
  ('Executive Suite', 'Separate lounge, king bed, and complimentary breakfast', 7500.00, 3);

INSERT INTO room (room_number, floor, room_type_id, room_status, active) VALUES
  ('101', 1, 1, 'Available',    TRUE),
  ('102', 1, 1, 'Cleaning',     TRUE),
  ('201', 2, 2, 'Occupied',     TRUE),
  ('202', 2, 2, 'Available',    TRUE),
  ('301', 3, 3, 'OutOfService', TRUE);

INSERT INTO guest (guest_code, full_name, phone, email, address, identity_type, identity_reference) VALUES
  ('GST-1001', 'Ananya Rao',     '+91-9845011101', 'ananya.rao@example.com',     'Indiranagar, Bengaluru', 'Passport',       'Z5489102'),
  ('GST-1002', 'Rohan Kulkarni', '+91-9845011102', 'rohan.k@example.com',        'Shivajinagar, Pune',     'DrivingLicense', 'MH12-20190044123'),
  ('GST-1003', 'Meera Nair',     '+91-9845011103', 'meera.nair@example.com',     'MG Road, Kochi',         'NationalID',     'ID-88432109'),
  ('GST-1004', 'Vikramaditya S', '+91-9845011104', 'vikram.s@example.com',       'Jayanagar, Bengaluru',   'Passport',       'P9912345');

INSERT INTO reservation (
  reservation_number, guest_id, room_id, check_in_date, check_out_date,
  guest_count, booking_status, total_amount
) VALUES
  ('RES-2026-001', 1, 2, '2026-11-25', '2026-11-27', 1, 'CheckedOut', 5600.00),
  ('RES-2026-002', 2, 3, '2026-11-27', '2026-11-30', 2, 'CheckedIn',  12600.00),
  ('RES-2026-003', 3, 1, '2026-12-02', '2026-12-04', 1, 'Confirmed',  5600.00),
  ('RES-2026-004', 4, 4, '2026-12-05', '2026-12-07', 2, 'Confirmed',  8400.00);

INSERT INTO housekeeping_task (
  room_id, reservation_id, task_date, task_type, assigned_to, task_status, remarks
) VALUES
  (2, 1,    '2026-11-27', 'TurnoverCleaning', 'Deepak Kumar', 'InProgress', 'Fresh linen and bathroom sanitization'),
  (3, 2,    '2026-11-28', 'DailyRefresh',     'Kavitha R',    'Pending',    'Restock toiletries and vacuum carpet'),
  (5, NULL, '2026-11-28', 'DeepInspection',   'Suresh Babu',  'Pending',    'AC thermostat check before returning to service');