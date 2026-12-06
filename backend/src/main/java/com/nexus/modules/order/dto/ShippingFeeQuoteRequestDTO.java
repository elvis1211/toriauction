package com.nexus.modules.order.dto;

public class ShippingFeeQuoteRequestDTO {
    private String productId;
    private String auctionId;
    private String orderId;
    private Integer fromDistrictId;
    private String fromWardCode;
    private Integer toDistrictId;
    private String toWardCode;
    private Integer weight;
    private Integer insuranceValue;
    private Integer serviceTypeId;
    private String buyerAddressId;
    private java.util.List<CheckoutRequest.Line> items;

    public String getBuyerAddressId() { return buyerAddressId; }
    public void setBuyerAddressId(String value) { buyerAddressId = value; }
    public java.util.List<CheckoutRequest.Line> getItems() { return items; }
    public void setItems(java.util.List<CheckoutRequest.Line> value) { items = value; }

    public ShippingFeeQuoteRequestDTO() {}

    public ShippingFeeQuoteRequestDTO(
            Integer fromDistrictId,
            Integer toDistrictId,
            String toWardCode,
            Integer weight,
            Integer insuranceValue,
            Integer serviceTypeId
    ) {
        this.fromDistrictId = fromDistrictId;
        this.toDistrictId = toDistrictId;
        this.toWardCode = toWardCode;
        this.weight = weight;
        this.insuranceValue = insuranceValue;
        this.serviceTypeId = serviceTypeId;
    }

    public ShippingFeeQuoteRequestDTO(
            Integer toDistrictId,
            String toWardCode,
            Integer weight,
            Integer insuranceValue,
            Integer serviceTypeId
    ) {
        this.toDistrictId = toDistrictId;
        this.toWardCode = toWardCode;
        this.weight = weight;
        this.insuranceValue = insuranceValue;
        this.serviceTypeId = serviceTypeId;
    }

    public String getProductId() { return productId; }
    public void setProductId(String productId) { this.productId = productId; }

    public String getAuctionId() { return auctionId; }
    public void setAuctionId(String auctionId) { this.auctionId = auctionId; }

    public String getOrderId() { return orderId; }
    public void setOrderId(String orderId) { this.orderId = orderId; }

    public Integer getFromDistrictId() { return fromDistrictId; }
    public void setFromDistrictId(Integer fromDistrictId) { this.fromDistrictId = fromDistrictId; }

    public String getFromWardCode() { return fromWardCode; }
    public void setFromWardCode(String fromWardCode) { this.fromWardCode = fromWardCode; }

    public Integer getToDistrictId() { return toDistrictId; }
    public void setToDistrictId(Integer toDistrictId) { this.toDistrictId = toDistrictId; }

    public String getToWardCode() { return toWardCode; }
    public void setToWardCode(String toWardCode) { this.toWardCode = toWardCode; }

    public Integer getWeight() { return weight; }
    public void setWeight(Integer weight) { this.weight = weight; }

    public Integer getInsuranceValue() { return insuranceValue; }
    public void setInsuranceValue(Integer insuranceValue) { this.insuranceValue = insuranceValue; }

    public Integer getServiceTypeId() { return serviceTypeId; }
    public void setServiceTypeId(Integer serviceTypeId) { this.serviceTypeId = serviceTypeId; }
}
