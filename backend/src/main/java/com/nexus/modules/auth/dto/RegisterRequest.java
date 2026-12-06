package com.nexus.modules.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class RegisterRequest {

    @NotBlank(message = "Họ và tên không được để trống")
    @Size(max = 150, message = "Họ và tên không được vượt quá 150 ký tự")
    private String name;

    @NotBlank(message = "Email không được để trống")
    @Email(message = "Email không đúng định dạng")
    private String email;

    @NotBlank(message = "Mật khẩu không được để trống")
    @Size(min = 8, max = 100, message = "Mật khẩu phải chứa tối thiểu 8 ký tự")
    private String password;

    private String accountType = "BUYER"; // "BUYER" or "SELLER"

    private Boolean acceptedTerms = false;
    @Size(max = 8)
    private java.util.Map<String, String> policyVersions;
    public java.util.Map<String, String> getPolicyVersions() { return policyVersions; }
    public void setPolicyVersions(java.util.Map<String, String> versions) { this.policyVersions = versions; }

    public RegisterRequest() {}

    public RegisterRequest(String name, String email, String password) {
        this(name, email, password, "BUYER");
    }

    public RegisterRequest(String name, String email, String password, String accountType) {
        this.name = name;
        this.email = email;
        this.password = password;
        this.accountType = accountType != null ? accountType.toUpperCase().trim() : "BUYER";
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getAccountType() {
        return accountType;
    }

    public void setAccountType(String accountType) {
        this.accountType = accountType != null ? accountType.toUpperCase().trim() : "BUYER";
    }

    public Boolean getAcceptedTerms() {
        return acceptedTerms;
    }

    public void setAcceptedTerms(Boolean acceptedTerms) {
        this.acceptedTerms = acceptedTerms;
    }
}
