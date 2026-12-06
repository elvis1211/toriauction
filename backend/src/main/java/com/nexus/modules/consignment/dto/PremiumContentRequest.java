package com.nexus.modules.consignment.dto;

import jakarta.validation.constraints.NotBlank;

public class PremiumContentRequest {

    @NotBlank(message = "Tiêu đề biên tập chuyên nghiệp Premium là bắt buộc.")
    private String premiumTitle;

    private String premiumDescription;

    public PremiumContentRequest() {}

    public PremiumContentRequest(String premiumTitle, String premiumDescription) {
        this.premiumTitle = premiumTitle;
        this.premiumDescription = premiumDescription;
    }

    public String getPremiumTitle() { return premiumTitle; }
    public void setPremiumTitle(String premiumTitle) { this.premiumTitle = premiumTitle; }

    public String getPremiumDescription() { return premiumDescription; }
    public void setPremiumDescription(String premiumDescription) { this.premiumDescription = premiumDescription; }
}
