package com.nexus.modules.order.dto;

import com.nexus.modules.order.domain.ReturnReason;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class ReturnCreateRequest {

    @NotNull(message = "Lý do đổi trả bắt buộc.")
    private ReturnReason reason;

    @NotBlank(message = "Mô tả chi tiết lỗi không được để trống.")
    @Size(min = 10, message = "Mô tả lý do khiếu nại phải có tối thiểu 10 ký tự.")
    private String description;

    private String evidenceUrls;

    public ReturnCreateRequest() {}

    public ReturnCreateRequest(ReturnReason reason, String description, String evidenceUrls) {
        this.reason = reason;
        this.description = description;
        this.evidenceUrls = evidenceUrls;
    }

    public ReturnReason getReason() { return reason; }
    public void setReason(ReturnReason reason) { this.reason = reason; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getEvidenceUrls() { return evidenceUrls; }
    public void setEvidenceUrls(String evidenceUrls) { this.evidenceUrls = evidenceUrls; }
}
