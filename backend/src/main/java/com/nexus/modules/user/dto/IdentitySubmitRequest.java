package com.nexus.modules.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class IdentitySubmitRequest {

    @NotBlank(message = "Họ và tên trên giấy tờ không được để trống")
    @Size(max = 150, message = "Họ và tên không được vượt quá 150 ký tự")
    private String fullName;

    @NotBlank(message = "Địa chỉ thường trú không được để trống")
    private String address;

    @NotBlank(message = "Loại giấy tờ không được để trống")
    private String documentType;

    @NotBlank(message = "Số giấy tờ định danh không được để trống")
    private String documentNumber;

    @NotBlank(message = "Ảnh chụp bằng chứng không được để trống")
    private String evidenceUrl;

    public IdentitySubmitRequest() {}

    public IdentitySubmitRequest(String fullName, String address, String documentType, String documentNumber, String evidenceUrl) {
        this.fullName = fullName;
        this.address = address;
        this.documentType = documentType;
        this.documentNumber = documentNumber;
        this.evidenceUrl = evidenceUrl;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getDocumentType() {
        return documentType;
    }

    public void setDocumentType(String documentType) {
        this.documentType = documentType;
    }

    public String getDocumentNumber() {
        return documentNumber;
    }

    public void setDocumentNumber(String documentNumber) {
        this.documentNumber = documentNumber;
    }

    public String getEvidenceUrl() {
        return evidenceUrl;
    }

    public void setEvidenceUrl(String evidenceUrl) {
        this.evidenceUrl = evidenceUrl;
    }
}
