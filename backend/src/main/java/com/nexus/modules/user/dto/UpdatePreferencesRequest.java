package com.nexus.modules.user.dto;

public class UpdatePreferencesRequest {

    private Boolean notifOrderUpdates;
    private Boolean notifAuctionBids;
    private Boolean notifSecurityAlerts;
    private Boolean notifPromotions;

    public Boolean getNotifOrderUpdates() { return notifOrderUpdates; }
    public void setNotifOrderUpdates(Boolean notifOrderUpdates) { this.notifOrderUpdates = notifOrderUpdates; }

    public Boolean getNotifAuctionBids() { return notifAuctionBids; }
    public void setNotifAuctionBids(Boolean notifAuctionBids) { this.notifAuctionBids = notifAuctionBids; }

    public Boolean getNotifSecurityAlerts() { return notifSecurityAlerts; }
    public void setNotifSecurityAlerts(Boolean notifSecurityAlerts) { this.notifSecurityAlerts = notifSecurityAlerts; }

    public Boolean getNotifPromotions() { return notifPromotions; }
    public void setNotifPromotions(Boolean notifPromotions) { this.notifPromotions = notifPromotions; }
}
