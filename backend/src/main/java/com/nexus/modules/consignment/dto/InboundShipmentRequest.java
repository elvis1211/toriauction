package com.nexus.modules.consignment.dto;

import jakarta.validation.constraints.NotBlank;

public class InboundShipmentRequest {

    @NotBlank(message = "Mã vận đơn gửi hàng (Tracking Number) là bắt buộc.")
    private String trackingNumber;

    @NotBlank(message = "Đơn vị vận chuyển (Carrier) là bắt buộc.")
    private String carrier;

    private String notes;

    public InboundShipmentRequest() {}

    public InboundShipmentRequest(String trackingNumber, String carrier, String notes) {
        this.trackingNumber = trackingNumber;
        this.carrier = carrier;
        this.notes = notes;
    }

    public String getTrackingNumber() { return trackingNumber; }
    public void setTrackingNumber(String trackingNumber) { this.trackingNumber = trackingNumber; }

    public String getCarrier() { return carrier; }
    public void setCarrier(String carrier) { this.carrier = carrier; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
