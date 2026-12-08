package com.edutech.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "guest")
public class Guest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "guest_id")
    private Long guestId;

    @NotBlank
    @Size(max = 30)
    @Column(name = "guest_code", nullable = false, unique = true, length = 30)
    private String guestCode;

    @NotBlank
    @Size(max = 120)
    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @NotBlank
    @Size(max = 25)
    @Column(name = "phone", nullable = false, length = 25)
    private String phone;

    @NotBlank
    @Email
    @Size(max = 120)
    @Column(name = "email", nullable = false, unique = true, length = 120)
    private String email;

    @Size(max = 255)
    @Column(name = "address", length = 255)
    private String address;

    @NotBlank
    @Size(max = 40)
    @Column(name = "identity_type", nullable = false, length = 40)
    private String identityType;

    @NotBlank
    @Size(max = 80)
    @Column(name = "identity_reference", nullable = false, length = 80)
    private String identityReference;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", insertable = false, updatable = false)
    private LocalDateTime updatedAt;

    public Guest() {}

    public Long getGuestId() { return guestId; }
    public void setGuestId(Long guestId) { this.guestId = guestId; }
    public String getGuestCode() { return guestCode; }
    public void setGuestCode(String guestCode) { this.guestCode = guestCode; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getIdentityType() { return identityType; }
    public void setIdentityType(String identityType) { this.identityType = identityType; }
    public String getIdentityReference() { return identityReference; }
    public void setIdentityReference(String identityReference) { this.identityReference = identityReference; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
