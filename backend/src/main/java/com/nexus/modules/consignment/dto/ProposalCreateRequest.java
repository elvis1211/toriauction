package com.nexus.modules.consignment.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.math.BigDecimal;

public class ProposalCreateRequest {

    @NotNull(message = "Định giá thị trường (Market Valuation) là bắt buộc.")
    @Positive(message = "Định giá thị trường phải lớn hơn 0.")
    private BigDecimal marketValuation;

    @NotNull(message = "Giá khởi điểm (Starting Price) là bắt buộc.")
    @Positive(message = "Giá khởi điểm phải lớn hơn 0.")
    private BigDecimal startingPrice;

    @NotNull(message = "Giá bảo lưu (Reserve Price) là bắt buộc.")
    @Positive(message = "Giá bảo lưu phải lớn hơn 0.")
    private BigDecimal reservePrice;

    @Positive(message = "Giá mua ngay (Buy Now Price) nếu có phải lớn hơn 0.")
    private BigDecimal buyNowPrice;

    private String appraiserNotes;

    public ProposalCreateRequest() {}

    public ProposalCreateRequest(BigDecimal marketValuation, BigDecimal startingPrice, BigDecimal reservePrice, BigDecimal buyNowPrice, String appraiserNotes) {
        this.marketValuation = marketValuation;
        this.startingPrice = startingPrice;
        this.reservePrice = reservePrice;
        this.buyNowPrice = buyNowPrice;
        this.appraiserNotes = appraiserNotes;
    }

    public BigDecimal getMarketValuation() { return marketValuation; }
    public void setMarketValuation(BigDecimal marketValuation) { this.marketValuation = marketValuation; }

    public BigDecimal getStartingPrice() { return startingPrice; }
    public void setStartingPrice(BigDecimal startingPrice) { this.startingPrice = startingPrice; }

    public BigDecimal getReservePrice() { return reservePrice; }
    public void setReservePrice(BigDecimal reservePrice) { this.reservePrice = reservePrice; }

    public BigDecimal getBuyNowPrice() { return buyNowPrice; }
    public void setBuyNowPrice(BigDecimal buyNowPrice) { this.buyNowPrice = buyNowPrice; }

    public String getAppraiserNotes() { return appraiserNotes; }
    public void setAppraiserNotes(String appraiserNotes) { this.appraiserNotes = appraiserNotes; }
}
