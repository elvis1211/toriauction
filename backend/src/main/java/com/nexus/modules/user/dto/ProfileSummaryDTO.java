package com.nexus.modules.user.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collections;
import java.util.List;

public class ProfileSummaryDTO {

    private String role;
    private String kycStatus = "NONE";
    private String kycRejectionReason;
    private Instant kycSubmittedAt;
    private Instant kycReviewedAt;
    private int reputationScore = 100;
    private long acceptedPoliciesCount;
    private long activeSessionsCount;
    private List<ReputationHistoryItem> reputationHistory = Collections.emptyList();

    // Buyer stats
    private long totalOrders;
    private long pendingPaymentOrders;
    private long shippingOrders;
    private long completedOrders;
    private long cancelledOrders;
    private long auctionsParticipated;
    private long auctionsWon;
    private long activeDepositsCount;
    private BigDecimal lockedDepositAmount = BigDecimal.ZERO;
    private long returnedDepositsCount;
    private long returnRequestsCount;
    private BigDecimal availableWalletBalance = BigDecimal.ZERO;
    private long savedAddressesCount;

    // Seller stats
    private long activeProductsCount;
    private long pendingModerationCount;
    private long rejectedProductsCount;
    private long ordersAwaitingActionCount;
    private long totalSellerOrdersCount;
    private long consignmentRequestsCount;
    private long relatedAuctionsCount;
    private BigDecimal holdingPayoutAmount = BigDecimal.ZERO;
    private BigDecimal disputeLockedPayoutAmount = BigDecimal.ZERO;
    private BigDecimal settledPayoutAmount = BigDecimal.ZERO;

    // Staff stats
    private List<String> staffGroups = Collections.emptyList();
    private List<String> effectivePermissions = Collections.emptyList();
    private long inProgressTasksCount;
    private long completedTasksCount;
    private List<StaffTaskHistoryItem> recentTaskHistory = Collections.emptyList();

    // Admin stats
    private long totalUsersCount;
    private long totalCategoriesCount;
    private long totalPoliciesCount;
    private long totalAuditLogsCount;
    private List<AdminAuditLogDTO> myRecentAuditLogs = Collections.emptyList();

    public static class ReputationHistoryItem {
        private String id;
        private int delta;
        private int resultingScore;
        private String reason;
        private String referenceId;
        private Instant createdAt;

        public ReputationHistoryItem() {}

        public ReputationHistoryItem(String id, int delta, int resultingScore, String reason, String referenceId, Instant createdAt) {
            this.id = id;
            this.delta = delta;
            this.resultingScore = resultingScore;
            this.reason = reason;
            this.referenceId = referenceId;
            this.createdAt = createdAt;
        }

        public String getId() { return id; }
        public void setId(String id) { this.id = id; }
        public int getDelta() { return delta; }
        public void setDelta(int delta) { this.delta = delta; }
        public int getResultingScore() { return resultingScore; }
        public void setResultingScore(int resultingScore) { this.resultingScore = resultingScore; }
        public String getReason() { return reason; }
        public void setReason(String reason) { this.reason = reason; }
        public String getReferenceId() { return referenceId; }
        public void setReferenceId(String referenceId) { this.referenceId = referenceId; }
        public Instant getCreatedAt() { return createdAt; }
        public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    }

    public static class StaffTaskHistoryItem {
        private String id;
        private String taskType;
        private String permissionGroup;
        private String resourceId;
        private String status;
        private String resolutionAction;
        private String resolutionNote;
        private Instant claimedAt;
        private Instant updatedAt;

        public StaffTaskHistoryItem() {}

        public StaffTaskHistoryItem(String id, String taskType, String permissionGroup, String resourceId, String status, String resolutionAction, String resolutionNote, Instant claimedAt, Instant updatedAt) {
            this.id = id;
            this.taskType = taskType;
            this.permissionGroup = permissionGroup;
            this.resourceId = resourceId;
            this.status = status;
            this.resolutionAction = resolutionAction;
            this.resolutionNote = resolutionNote;
            this.claimedAt = claimedAt;
            this.updatedAt = updatedAt;
        }

        public String getId() { return id; }
        public void setId(String id) { this.id = id; }
        public String getTaskType() { return taskType; }
        public void setTaskType(String taskType) { this.taskType = taskType; }
        public String getPermissionGroup() { return permissionGroup; }
        public void setPermissionGroup(String permissionGroup) { this.permissionGroup = permissionGroup; }
        public String getResourceId() { return resourceId; }
        public void setResourceId(String resourceId) { this.resourceId = resourceId; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public String getResolutionAction() { return resolutionAction; }
        public void setResolutionAction(String resolutionAction) { this.resolutionAction = resolutionAction; }
        public String getResolutionNote() { return resolutionNote; }
        public void setResolutionNote(String resolutionNote) { this.resolutionNote = resolutionNote; }
        public Instant getClaimedAt() { return claimedAt; }
        public void setClaimedAt(Instant claimedAt) { this.claimedAt = claimedAt; }
        public Instant getUpdatedAt() { return updatedAt; }
        public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
    }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
    public String getKycStatus() { return kycStatus; }
    public void setKycStatus(String kycStatus) { this.kycStatus = kycStatus; }
    public String getKycRejectionReason() { return kycRejectionReason; }
    public void setKycRejectionReason(String kycRejectionReason) { this.kycRejectionReason = kycRejectionReason; }
    public Instant getKycSubmittedAt() { return kycSubmittedAt; }
    public void setKycSubmittedAt(Instant kycSubmittedAt) { this.kycSubmittedAt = kycSubmittedAt; }
    public Instant getKycReviewedAt() { return kycReviewedAt; }
    public void setKycReviewedAt(Instant kycReviewedAt) { this.kycReviewedAt = kycReviewedAt; }
    public int getReputationScore() { return reputationScore; }
    public void setReputationScore(int reputationScore) { this.reputationScore = reputationScore; }
    public long getAcceptedPoliciesCount() { return acceptedPoliciesCount; }
    public void setAcceptedPoliciesCount(long acceptedPoliciesCount) { this.acceptedPoliciesCount = acceptedPoliciesCount; }
    public long getActiveSessionsCount() { return activeSessionsCount; }
    public void setActiveSessionsCount(long activeSessionsCount) { this.activeSessionsCount = activeSessionsCount; }
    public List<ReputationHistoryItem> getReputationHistory() { return reputationHistory; }
    public void setReputationHistory(List<ReputationHistoryItem> reputationHistory) { this.reputationHistory = reputationHistory; }
    public long getTotalOrders() { return totalOrders; }
    public void setTotalOrders(long totalOrders) { this.totalOrders = totalOrders; }
    public long getPendingPaymentOrders() { return pendingPaymentOrders; }
    public void setPendingPaymentOrders(long pendingPaymentOrders) { this.pendingPaymentOrders = pendingPaymentOrders; }
    public long getShippingOrders() { return shippingOrders; }
    public void setShippingOrders(long shippingOrders) { this.shippingOrders = shippingOrders; }
    public long getCompletedOrders() { return completedOrders; }
    public void setCompletedOrders(long completedOrders) { this.completedOrders = completedOrders; }
    public long getCancelledOrders() { return cancelledOrders; }
    public void setCancelledOrders(long cancelledOrders) { this.cancelledOrders = cancelledOrders; }
    public long getAuctionsParticipated() { return auctionsParticipated; }
    public void setAuctionsParticipated(long auctionsParticipated) { this.auctionsParticipated = auctionsParticipated; }
    public long getAuctionsWon() { return auctionsWon; }
    public void setAuctionsWon(long auctionsWon) { this.auctionsWon = auctionsWon; }
    public long getActiveDepositsCount() { return activeDepositsCount; }
    public void setActiveDepositsCount(long activeDepositsCount) { this.activeDepositsCount = activeDepositsCount; }
    public BigDecimal getLockedDepositAmount() { return lockedDepositAmount; }
    public void setLockedDepositAmount(BigDecimal lockedDepositAmount) { this.lockedDepositAmount = lockedDepositAmount; }
    public long getReturnedDepositsCount() { return returnedDepositsCount; }
    public void setReturnedDepositsCount(long returnedDepositsCount) { this.returnedDepositsCount = returnedDepositsCount; }
    public long getReturnRequestsCount() { return returnRequestsCount; }
    public void setReturnRequestsCount(long returnRequestsCount) { this.returnRequestsCount = returnRequestsCount; }
    public BigDecimal getAvailableWalletBalance() { return availableWalletBalance; }
    public void setAvailableWalletBalance(BigDecimal availableWalletBalance) { this.availableWalletBalance = availableWalletBalance; }
    public long getSavedAddressesCount() { return savedAddressesCount; }
    public void setSavedAddressesCount(long savedAddressesCount) { this.savedAddressesCount = savedAddressesCount; }
    public long getActiveProductsCount() { return activeProductsCount; }
    public void setActiveProductsCount(long activeProductsCount) { this.activeProductsCount = activeProductsCount; }
    public long getPendingModerationCount() { return pendingModerationCount; }
    public void setPendingModerationCount(long pendingModerationCount) { this.pendingModerationCount = pendingModerationCount; }
    public long getRejectedProductsCount() { return rejectedProductsCount; }
    public void setRejectedProductsCount(long rejectedProductsCount) { this.rejectedProductsCount = rejectedProductsCount; }
    public long getOrdersAwaitingActionCount() { return ordersAwaitingActionCount; }
    public void setOrdersAwaitingActionCount(long ordersAwaitingActionCount) { this.ordersAwaitingActionCount = ordersAwaitingActionCount; }
    public long getTotalSellerOrdersCount() { return totalSellerOrdersCount; }
    public void setTotalSellerOrdersCount(long totalSellerOrdersCount) { this.totalSellerOrdersCount = totalSellerOrdersCount; }
    public long getConsignmentRequestsCount() { return consignmentRequestsCount; }
    public void setConsignmentRequestsCount(long consignmentRequestsCount) { this.consignmentRequestsCount = consignmentRequestsCount; }
    public long getRelatedAuctionsCount() { return relatedAuctionsCount; }
    public void setRelatedAuctionsCount(long relatedAuctionsCount) { this.relatedAuctionsCount = relatedAuctionsCount; }
    public BigDecimal getHoldingPayoutAmount() { return holdingPayoutAmount; }
    public void setHoldingPayoutAmount(BigDecimal holdingPayoutAmount) { this.holdingPayoutAmount = holdingPayoutAmount; }
    public BigDecimal getDisputeLockedPayoutAmount() { return disputeLockedPayoutAmount; }
    public void setDisputeLockedPayoutAmount(BigDecimal disputeLockedPayoutAmount) { this.disputeLockedPayoutAmount = disputeLockedPayoutAmount; }
    public BigDecimal getSettledPayoutAmount() { return settledPayoutAmount; }
    public void setSettledPayoutAmount(BigDecimal settledPayoutAmount) { this.settledPayoutAmount = settledPayoutAmount; }
    public List<String> getStaffGroups() { return staffGroups; }
    public void setStaffGroups(List<String> staffGroups) { this.staffGroups = staffGroups; }
    public List<String> getEffectivePermissions() { return effectivePermissions; }
    public void setEffectivePermissions(List<String> effectivePermissions) { this.effectivePermissions = effectivePermissions; }
    public long getInProgressTasksCount() { return inProgressTasksCount; }
    public void setInProgressTasksCount(long inProgressTasksCount) { this.inProgressTasksCount = inProgressTasksCount; }
    public long getCompletedTasksCount() { return completedTasksCount; }
    public void setCompletedTasksCount(long completedTasksCount) { this.completedTasksCount = completedTasksCount; }
    public List<StaffTaskHistoryItem> getRecentTaskHistory() { return recentTaskHistory; }
    public void setRecentTaskHistory(List<StaffTaskHistoryItem> recentTaskHistory) { this.recentTaskHistory = recentTaskHistory; }
    public long getTotalUsersCount() { return totalUsersCount; }
    public void setTotalUsersCount(long totalUsersCount) { this.totalUsersCount = totalUsersCount; }
    public long getTotalCategoriesCount() { return totalCategoriesCount; }
    public void setTotalCategoriesCount(long totalCategoriesCount) { this.totalCategoriesCount = totalCategoriesCount; }
    public long getTotalPoliciesCount() { return totalPoliciesCount; }
    public void setTotalPoliciesCount(long totalPoliciesCount) { this.totalPoliciesCount = totalPoliciesCount; }
    public long getTotalAuditLogsCount() { return totalAuditLogsCount; }
    public void setTotalAuditLogsCount(long totalAuditLogsCount) { this.totalAuditLogsCount = totalAuditLogsCount; }
    public List<AdminAuditLogDTO> getMyRecentAuditLogs() { return myRecentAuditLogs; }
    public void setMyRecentAuditLogs(List<AdminAuditLogDTO> myRecentAuditLogs) { this.myRecentAuditLogs = myRecentAuditLogs; }
}
