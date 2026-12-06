package com.nexus.modules.auction.dto;

public class BuyNowRequest {

    private boolean confirm = true;

    public BuyNowRequest() {}

    public BuyNowRequest(boolean confirm) {
        this.confirm = confirm;
    }

    public boolean isConfirm() { return confirm; }
    public void setConfirm(boolean confirm) { this.confirm = confirm; }
}
