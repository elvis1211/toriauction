package com.nexus.modules.auction.dto;

import com.nexus.modules.auction.domain.Wallet;
import java.math.BigDecimal;

public class WalletResponseDTO {

    private String id;
    private String userId;
    private BigDecimal availableBalance;
    private BigDecimal lockedBalance;
    private BigDecimal totalBalance;

    public WalletResponseDTO() {}

    public static WalletResponseDTO empty(String userId) {
        WalletResponseDTO dto = new WalletResponseDTO();
        dto.setUserId(userId);
        dto.setAvailableBalance(BigDecimal.ZERO);
        dto.setLockedBalance(BigDecimal.ZERO);
        dto.setTotalBalance(BigDecimal.ZERO);
        return dto;
    }

    public static WalletResponseDTO fromEntity(Wallet w) {
        WalletResponseDTO dto = new WalletResponseDTO();
        dto.setId(w.getId());
        dto.setUserId(w.getUserId());
        dto.setAvailableBalance(w.getAvailableBalance());
        dto.setLockedBalance(w.getLockedBalance());
        dto.setTotalBalance(w.getAvailableBalance().add(w.getLockedBalance()));
        return dto;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public BigDecimal getAvailableBalance() { return availableBalance; }
    public void setAvailableBalance(BigDecimal availableBalance) { this.availableBalance = availableBalance; }

    public BigDecimal getLockedBalance() { return lockedBalance; }
    public void setLockedBalance(BigDecimal lockedBalance) { this.lockedBalance = lockedBalance; }

    public BigDecimal getTotalBalance() { return totalBalance; }
    public void setTotalBalance(BigDecimal totalBalance) { this.totalBalance = totalBalance; }
}
