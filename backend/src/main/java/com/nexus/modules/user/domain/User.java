package com.nexus.modules.user.domain;

import jakarta.persistence.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "users")
@EntityListeners(AuditingEntityListener.class)
public class User {

    @Id
    @Column(length = 36, nullable = false)
    private String id;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false, unique = true, length = 255)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    @Column(nullable = false)
    private boolean verified = false;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "identity_status", nullable = false, length = 20)
    private String identityStatus = "NONE";

    @Column(name = "buyer_score", nullable = false)
    private int buyerScore = 100;

    @Column(name = "seller_score", nullable = false)
    private int sellerScore = 100;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @LastModifiedDate
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @Column(name = "password_changed_at")
    private Instant passwordChangedAt;

    @Column(name = "sessions_invalidated_at")
    private Instant sessionsInvalidatedAt;

    @Column(name = "is_demo_account")
    private Boolean isDemoAccount = false;

    @Column(name = "full_name", length = 150)
    private String fullName;

    @Column(name = "phone", length = 20)
    private String phone;

    @Column(name = "phone_verified", nullable = false)
    private boolean phoneVerified = false;

    @Column(name = "avatar_url", columnDefinition = "TEXT")
    private String avatarUrl;

    @Column(name = "bio", columnDefinition = "TEXT")
    private String bio;

    @Column(name = "contact_address", columnDefinition = "TEXT")
    private String contactAddress;

    @Column(name = "shop_name", length = 150)
    private String shopName;

    @Column(name = "shop_description", columnDefinition = "TEXT")
    private String shopDescription;

    @Column(name = "return_policy_summary", columnDefinition = "TEXT")
    private String returnPolicySummary;

    @Column(name = "bank_name", length = 100)
    private String bankName;

    @Column(name = "bank_account_number", length = 50)
    private String bankAccountNumber;

    @Column(name = "bank_account_holder", length = 150)
    private String bankAccountHolder;

    @Column(name = "notif_order_updates", nullable = false)
    private boolean notifOrderUpdates = true;

    @Column(name = "notif_auction_bids", nullable = false)
    private boolean notifAuctionBids = true;

    @Column(name = "notif_security_alerts", nullable = false)
    private boolean notifSecurityAlerts = true;

    @Column(name = "notif_promotions", nullable = false)
    private boolean notifPromotions = false;

    @Version
    private Long version = 0L;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "user_roles", joinColumns = @JoinColumn(name = "user_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "role", nullable = false, length = 30)
    private Set<Role> roles = new HashSet<>();

    public User() {}

    public User(String id, String name, String email, String passwordHash) {
        this(id, name, email, passwordHash, (Role) null);
    }

    public User(String id, String name, String email, String passwordHash, Role commercialRole) {
        this.id = id;
        this.name = name;
        this.email = email != null ? email.toLowerCase().trim() : null;
        this.passwordHash = passwordHash;
        this.verified = false;
        this.active = true;
        this.identityStatus = "NONE";
        this.buyerScore = 100;
        this.sellerScore = 100;
        if (commercialRole != null) {
            this.roles.add(commercialRole);
        }
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email != null ? email.toLowerCase().trim() : null;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public boolean isVerified() {
        return verified;
    }

    public void setVerified(boolean verified) {
        this.verified = verified;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public String getIdentityStatus() {
        return identityStatus;
    }

    public void setIdentityStatus(String identityStatus) {
        this.identityStatus = identityStatus;
    }

    public int getBuyerScore() {
        return buyerScore;
    }

    public void setBuyerScore(int buyerScore) {
        this.buyerScore = buyerScore;
    }

    public int getSellerScore() {
        return sellerScore;
    }

    public void setSellerScore(int sellerScore) {
        this.sellerScore = sellerScore;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }

    public Instant getPasswordChangedAt() {
        return passwordChangedAt;
    }

    public void setPasswordChangedAt(Instant passwordChangedAt) {
        this.passwordChangedAt = passwordChangedAt;
    }

    public Instant getSessionsInvalidatedAt() {
        return sessionsInvalidatedAt;
    }

    public void setSessionsInvalidatedAt(Instant sessionsInvalidatedAt) {
        this.sessionsInvalidatedAt = sessionsInvalidatedAt;
    }

    public Long getVersion() {
        return version;
    }

    public void setVersion(Long version) {
        this.version = version;
    }

    public Set<Role> getRoles() {
        return roles;
    }

    public void setRoles(Set<Role> roles) {
        if (roles != null && roles.contains(Role.BUYER) && roles.contains(Role.SELLER)) {
            throw new IllegalArgumentException("Tài khoản thương mại không thể đồng thời sở hữu cả vai trò BUYER và SELLER theo quy tắc Akatsuki v0.7.");
        }
        this.roles = roles != null ? roles : new HashSet<>();
    }

    public Boolean getIsDemoAccount() {
        return isDemoAccount;
    }

    public void setIsDemoAccount(Boolean isDemoAccount) {
        this.isDemoAccount = isDemoAccount;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public boolean isPhoneVerified() {
        return phoneVerified;
    }

    public void setPhoneVerified(boolean phoneVerified) {
        this.phoneVerified = phoneVerified;
    }

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public void setAvatarUrl(String avatarUrl) {
        this.avatarUrl = avatarUrl;
    }

    public String getBio() {
        return bio;
    }

    public void setBio(String bio) {
        this.bio = bio;
    }

    public String getContactAddress() {
        return contactAddress;
    }

    public void setContactAddress(String contactAddress) {
        this.contactAddress = contactAddress;
    }

    public String getShopName() {
        return shopName;
    }

    public void setShopName(String shopName) {
        this.shopName = shopName;
    }

    public String getShopDescription() {
        return shopDescription;
    }

    public void setShopDescription(String shopDescription) {
        this.shopDescription = shopDescription;
    }

    public String getReturnPolicySummary() {
        return returnPolicySummary;
    }

    public void setReturnPolicySummary(String returnPolicySummary) {
        this.returnPolicySummary = returnPolicySummary;
    }

    public String getBankName() {
        return bankName;
    }

    public void setBankName(String bankName) {
        this.bankName = bankName;
    }

    public String getBankAccountNumber() {
        return bankAccountNumber;
    }

    public void setBankAccountNumber(String bankAccountNumber) {
        this.bankAccountNumber = bankAccountNumber;
    }

    public String getBankAccountHolder() {
        return bankAccountHolder;
    }

    public void setBankAccountHolder(String bankAccountHolder) {
        this.bankAccountHolder = bankAccountHolder;
    }

    public boolean isNotifOrderUpdates() {
        return notifOrderUpdates;
    }

    public void setNotifOrderUpdates(boolean notifOrderUpdates) {
        this.notifOrderUpdates = notifOrderUpdates;
    }

    public boolean isNotifAuctionBids() {
        return notifAuctionBids;
    }

    public void setNotifAuctionBids(boolean notifAuctionBids) {
        this.notifAuctionBids = notifAuctionBids;
    }

    public boolean isNotifSecurityAlerts() {
        return notifSecurityAlerts;
    }

    public void setNotifSecurityAlerts(boolean notifSecurityAlerts) {
        this.notifSecurityAlerts = notifSecurityAlerts;
    }

    public boolean isNotifPromotions() {
        return notifPromotions;
    }

    public void setNotifPromotions(boolean notifPromotions) {
        this.notifPromotions = notifPromotions;
    }

    public void addRole(Role role) {
        if (role == Role.BUYER && this.roles.contains(Role.SELLER)) {
            throw new IllegalArgumentException("Tài khoản Seller không thể được gán vai trò Buyer theo quy tắc phân lập Akatsuki v0.7.");
        }
        if (role == Role.SELLER && this.roles.contains(Role.BUYER)) {
            throw new IllegalArgumentException("Tài khoản Buyer không thể được gán vai trò Seller theo quy tắc phân lập Akatsuki v0.7.");
        }
        this.roles.add(role);
    }
}
