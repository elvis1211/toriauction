package com.nexus.modules.task.dto;

public class StaffGroupStatsDTO {
    private String group;
    private long unclaimedCount;
    private long inProgressCount;
    private long myActiveCount;
    private long completedCount;
    private long overdueOrExpiredCount;
    private long releasedOrReassignedCount;
    private long totalCount;

    public StaffGroupStatsDTO() {}

    public String getGroup() {
        return group;
    }

    public void setGroup(String group) {
        this.group = group;
    }

    public long getUnclaimedCount() {
        return unclaimedCount;
    }

    public void setUnclaimedCount(long unclaimedCount) {
        this.unclaimedCount = unclaimedCount;
    }

    public long getInProgressCount() {
        return inProgressCount;
    }

    public void setInProgressCount(long inProgressCount) {
        this.inProgressCount = inProgressCount;
    }

    public long getMyActiveCount() {
        return myActiveCount;
    }

    public void setMyActiveCount(long myActiveCount) {
        this.myActiveCount = myActiveCount;
    }

    public long getCompletedCount() {
        return completedCount;
    }

    public void setCompletedCount(long completedCount) {
        this.completedCount = completedCount;
    }

    public long getOverdueOrExpiredCount() {
        return overdueOrExpiredCount;
    }

    public void setOverdueOrExpiredCount(long overdueOrExpiredCount) {
        this.overdueOrExpiredCount = overdueOrExpiredCount;
    }

    public long getReleasedOrReassignedCount() {
        return releasedOrReassignedCount;
    }

    public void setReleasedOrReassignedCount(long releasedOrReassignedCount) {
        this.releasedOrReassignedCount = releasedOrReassignedCount;
    }

    public long getTotalCount() {
        return totalCount;
    }

    public void setTotalCount(long totalCount) {
        this.totalCount = totalCount;
    }
}
