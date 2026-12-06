package com.nexus.modules.order.dto;

import java.math.BigDecimal;

public class ShippingFeeQuoteResponseDTO {
    private boolean configured;
    private String carrier;
    private String env;
    private BigDecimal totalFee;
    private BigDecimal serviceFee;
    private BigDecimal insuranceFee;
    private String pickupSource;
    private String message;

    public ShippingFeeQuoteResponseDTO() {}

    public ShippingFeeQuoteResponseDTO(
            boolean configured,
            String carrier,
            String env,
            BigDecimal totalFee,
            BigDecimal serviceFee,
            BigDecimal insuranceFee,
            String message
    ) {
        this(configured, carrier, env, totalFee, serviceFee, insuranceFee, null, message);
    }

    public ShippingFeeQuoteResponseDTO(
            boolean configured,
            String carrier,
            String env,
            BigDecimal totalFee,
            BigDecimal serviceFee,
            BigDecimal insuranceFee,
            String pickupSource,
            String message
    ) {
        this.configured = configured;
        this.carrier = carrier;
        this.env = env;
        this.totalFee = totalFee;
        this.serviceFee = serviceFee;
        this.insuranceFee = insuranceFee;
        this.pickupSource = pickupSource;
        this.message = message;
    }

    public boolean isConfigured() { return configured; }
    public void setConfigured(boolean configured) { this.configured = configured; }

    public String getCarrier() { return carrier; }
    public void setCarrier(String carrier) { this.carrier = carrier; }

    public String getEnv() { return env; }
    public void setEnv(String env) { this.env = env; }

    public BigDecimal getTotalFee() { return totalFee; }
    public void setTotalFee(BigDecimal totalFee) { this.totalFee = totalFee; }

    public BigDecimal getServiceFee() { return serviceFee; }
    public void setServiceFee(BigDecimal serviceFee) { this.serviceFee = serviceFee; }

    public BigDecimal getInsuranceFee() { return insuranceFee; }
    public void setInsuranceFee(BigDecimal insuranceFee) { this.insuranceFee = insuranceFee; }

    public String getPickupSource() { return pickupSource; }
    public void setPickupSource(String pickupSource) { this.pickupSource = pickupSource; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
}
