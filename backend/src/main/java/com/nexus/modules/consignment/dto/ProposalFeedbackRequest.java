package com.nexus.modules.consignment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class ProposalFeedbackRequest {

    @NotBlank(message = "Lý do yêu cầu điều chỉnh đề xuất phải được nêu rõ.")
    @Size(min = 10, message = "Lý do điều chỉnh tối thiểu 10 ký tự để chuyên viên thẩm định có cơ sở xem xét.")
    private String feedback;

    public ProposalFeedbackRequest() {}

    public ProposalFeedbackRequest(String feedback) {
        this.feedback = feedback;
    }

    public String getFeedback() { return feedback; }
    public void setFeedback(String feedback) { this.feedback = feedback; }
}
