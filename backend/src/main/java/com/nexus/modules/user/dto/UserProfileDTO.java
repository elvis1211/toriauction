package com.nexus.modules.user.dto;

import com.nexus.modules.user.domain.Role;
import com.nexus.modules.user.domain.User;

import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.Set;

/**
 * User Profile Response DTO
 */
public class UserProfileDTO {

    private String id;
    private String name;
    private String fullName;
    private String email;
    private String phone;
    private boolean phoneVerified;
    private String avatarUrl;
    private String bio;
    private String contactAddress;
    private Role role;
    private Set<Role> roles;
    private boolean active;
    private boolean verified;
    private String identityStatus;
    private int buyerScore;
    private int sellerScore;
    private String shopName;
    private String shopDescription;
    private String returnPolicySummary;
    private String bankName;
    private String maskedBankAccountNumber;
    private String bankAccountHolder;
    private boolean notifOrderUpdates;
    private boolean notifAuctionBids;
    private boolean notifSecurityAlerts;
    private boolean notifPromotions;
    private Instant createdAt;
    private Instant updatedAt;
    private Instant passwordChangedAt;
    private List<String> staffGroups = Collections.emptyList();
    private boolean provisionalOd01Notice = true;

    public UserProfileDTO() {}

    public UserProfileDTO(User user) {
        this(user, Collections.emptyList());
    }

    public UserProfileDTO(User user, List<String> staffGroups) {
        this.id = user.getId();
        this.name = user.getName();
        this.fullName = user.getFullName();
        this.email = user.getEmail();
        this.phone = user.getPhone();
        this.phoneVerified = user.isPhoneVerified();
        this.avatarUrl = user.getAvatarUrl();
        this.bio = user.getBio();
        this.contactAddress = user.getContactAddress();
        this.roles = user.getRoles();
        if (roles.contains(Role.ADMIN)) {
            this.role = Role.ADMIN;
        } else if (roles.contains(Role.STAFF)) {
            this.role = Role.STAFF;
        } else if (roles.contains(Role.SELLER)) {
            this.role = Role.SELLER;
        } else {
            this.role = Role.BUYER;
        }
        this.active = user.isActive();
        this.verified = user.isVerified();
        this.identityStatus = user.getIdentityStatus();
        this.buyerScore = user.getBuyerScore();
        this.sellerScore = user.getSellerScore();
        this.shopName = user.getShopName();
        this.shopDescription = user.getShopDescription();
        this.returnPolicySummary = user.getReturnPolicySummary();
        this.bankName = user.getBankName();
        this.maskedBankAccountNumber = maskBankAccount(user.getBankAccountNumber());
        this.bankAccountHolder = user.getBankAccountHolder();
        this.notifOrderUpdates = user.isNotifOrderUpdates();
        this.notifAuctionBids = user.isNotifAuctionBids();
        this.notifSecurityAlerts = user.isNotifSecurityAlerts();
        this.notifPromotions = user.isNotifPromotions();
        this.createdAt = user.getCreatedAt();
        this.updatedAt = user.getUpdatedAt();
        this.passwordChangedAt = user.getPasswordChangedAt();
        this.staffGroups = staffGroups != null ? staffGroups : Collections.emptyList();
    }

    public static String maskBankAccount(String accountNumber) {
        if (accountNumber == null || accountNumber.isBlank()) {
            return null;
        }
        String trimmed = accountNumber.trim();
        if (trimmed.length() <= 4) {
            return "****" + trimmed;
        }
        return "****" + trimmed.substring(trimmed.length() - 4);
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public boolean isPhoneVerified() { return phoneVerified; }
    public void setPhoneVerified(boolean phoneVerified) { this.phoneVerified = phoneVerified; }

    public String getAvatarUrl() { return avatarUrl; }
    public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; }

    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = bio; }

    public String getContactAddress() { return contactAddress; }
    public void setContactAddress(String contactAddress) { this.contactAddress = contactAddress; }

    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }

    public Set<Role> getRoles() { return roles; }
    public void setRoles(Set<Role> roles) { this.roles = roles; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }

    public boolean isVerified() { return verified; }
    public void setVerified(boolean verified) { this.verified = verified; }

    public String getIdentityStatus() { return identityStatus; }
    public void setIdentityStatus(String identityStatus) { this.identityStatus = identityStatus; }

    public int getBuyerScore() { return buyerScore; }
    public void setBuyerScore(int buyerScore) { this.buyerScore = buyerScore; }

    public int getSellerScore() { return sellerScore; }
    public void setSellerScore(int sellerScore) { this.sellerScore = sellerScore; }

    public String getShopName() { return shopName; }
    public void setShopName(String shopName) { this.shopName = shopName; }

    public String getShopDescription() { return shopDescription; }
    public void setShopDescription(String shopDescription) { this.shopDescription = shopDescription; }

    public String getReturnPolicySummary() { return returnPolicySummary; }
    public void setReturnPolicySummary(String returnPolicySummary) { this.returnPolicySummary = returnPolicySummary; }

    public String getBankName() { return bankName; }
    public void setBankName(String bankName) { this.bankName = bankName; }

    public String getMaskedBankAccountNumber() { return maskedBankAccountNumber; }
    public void setMaskedBankAccountNumber(String maskedBankAccountNumber) { this.maskedBankAccountNumber = maskedBankAccountNumber; }

    public String getBankAccountHolder() { return bankAccountHolder; }
    public void setBankAccountHolder(String bankAccountHolder) { this.bankAccountHolder = bankAccountHolder; }

    public boolean isNotifOrderUpdates() { return notifOrderUpdates; }
    public void setNotifOrderUpdates(boolean notifOrderUpdates) { this.notifOrderUpdates = notifOrderUpdates; }

    public boolean isNotifAuctionBids() { return notifAuctionBids; }
    public void setNotifAuctionBids(boolean notifAuctionBids) { this.notifAuctionBids = notifAuctionBids; }

    public boolean isNotifSecurityAlerts() { return notifSecurityAlerts; }
    public void setNotifSecurityAlerts(boolean notifSecurityAlerts) { this.notifSecurityAlerts = notifSecurityAlerts; }

    public boolean isNotifPromotions() { return notifPromotions; }
    public void setNotifPromotions(boolean notifPromotions) { this.notifPromotions = notifPromotions; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }

    public Instant getPasswordChangedAt() { return passwordChangedAt; }
    public void setPasswordChangedAt(Instant passwordChangedAt) { this.passwordChangedAt = passwordChangedAt; }

    public List<String> getStaffGroups() { return staffGroups; }
    public void setStaffGroups(List<String> staffGroups) { this.staffGroups = staffGroups; }

    public boolean isProvisionalOd01Notice() { return provisionalOd01Notice; }
    public void setProvisionalOd01Notice(boolean provisionalOd01Notice) { this.provisionalOd01Notice = provisionalOd01Notice; }
}
