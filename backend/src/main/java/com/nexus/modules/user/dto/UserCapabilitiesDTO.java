package com.nexus.modules.user.dto;

import java.util.List;
import java.util.Set;

public class UserCapabilitiesDTO {

    private String id;
    private String email;
    private String name;
    private boolean active;
    private boolean verified;
    private String identityStatus;
    private Set<String> roles;
    private List<String> staffGroups;
    private List<String> permissions;
    private List<String> accessibleWorkspaces;
    private int buyerScore;
    private int sellerScore;

    public UserCapabilitiesDTO() {}

    public UserCapabilitiesDTO(String id, String email, String name, boolean active, boolean verified,
                               String identityStatus, Set<String> roles, List<String> staffGroups,
                               List<String> permissions, List<String> accessibleWorkspaces,
                               int buyerScore, int sellerScore) {
        this.id = id;
        this.email = email;
        this.name = name;
        this.active = active;
        this.verified = verified;
        this.identityStatus = identityStatus;
        this.roles = roles;
        this.staffGroups = staffGroups;
        this.permissions = permissions;
        this.accessibleWorkspaces = accessibleWorkspaces;
        this.buyerScore = buyerScore;
        this.sellerScore = sellerScore;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }

    public boolean isVerified() { return verified; }
    public void setVerified(boolean verified) { this.verified = verified; }

    public String getIdentityStatus() { return identityStatus; }
    public void setIdentityStatus(String identityStatus) { this.identityStatus = identityStatus; }

    public Set<String> getRoles() { return roles; }
    public void setRoles(Set<String> roles) { this.roles = roles; }

    public List<String> getStaffGroups() { return staffGroups; }
    public void setStaffGroups(List<String> staffGroups) { this.staffGroups = staffGroups; }

    public List<String> getPermissions() { return permissions; }
    public void setPermissions(List<String> permissions) { this.permissions = permissions; }

    public List<String> getAccessibleWorkspaces() { return accessibleWorkspaces; }
    public void setAccessibleWorkspaces(List<String> accessibleWorkspaces) { this.accessibleWorkspaces = accessibleWorkspaces; }

    public int getBuyerScore() { return buyerScore; }
    public void setBuyerScore(int buyerScore) { this.buyerScore = buyerScore; }

    public int getSellerScore() { return sellerScore; }
    public void setSellerScore(int sellerScore) { this.sellerScore = sellerScore; }
}
