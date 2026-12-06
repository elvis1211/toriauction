package com.nexus.modules.user.dto;

import jakarta.validation.constraints.Size;

public class UpdateProfileRequest {

    @Size(min = 2, max = 100, message = "Tên hiển thị phải từ 2 đến 100 ký tự.")
    private String name;

    @Size(max = 150, message = "Họ và tên tối đa 150 ký tự.")
    private String fullName;

    @Size(max = 20, message = "Số điện thoại không hợp lệ.")
    private String phone;

    @Size(max = 500, message = "Địa chỉ liên hệ tối đa 500 ký tự.")
    private String contactAddress;

    @Size(max = 1000, message = "Giới thiệu ngắn tối đa 1000 ký tự.")
    private String bio;

    private String avatarUrl;

    @Size(max = 150, message = "Tên cửa hàng tối đa 150 ký tự.")
    private String shopName;

    @Size(max = 2000, message = "Mô tả cửa hàng tối đa 2000 ký tự.")
    private String shopDescription;

    @Size(max = 1500, message = "Chính sách đổi trả tối đa 1500 ký tự.")
    private String returnPolicySummary;

    @Size(max = 100, message = "Tên ngân hàng tối đa 100 ký tự.")
    private String bankName;

    @Size(max = 50, message = "Số tài khoản tối đa 50 ký tự.")
    private String bankAccountNumber;

    @Size(max = 150, message = "Tên chủ tài khoản tối đa 150 ký tự.")
    private String bankAccountHolder;

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getContactAddress() { return contactAddress; }
    public void setContactAddress(String contactAddress) { this.contactAddress = contactAddress; }

    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = bio; }

    public String getAvatarUrl() { return avatarUrl; }
    public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; }

    public String getShopName() { return shopName; }
    public void setShopName(String shopName) { this.shopName = shopName; }

    public String getShopDescription() { return shopDescription; }
    public void setShopDescription(String shopDescription) { this.shopDescription = shopDescription; }

    public String getReturnPolicySummary() { return returnPolicySummary; }
    public void setReturnPolicySummary(String returnPolicySummary) { this.returnPolicySummary = returnPolicySummary; }

    public String getBankName() { return bankName; }
    public void setBankName(String bankName) { this.bankName = bankName; }

    public String getBankAccountNumber() { return bankAccountNumber; }
    public void setBankAccountNumber(String bankAccountNumber) { this.bankAccountNumber = bankAccountNumber; }

    public String getBankAccountHolder() { return bankAccountHolder; }
    public void setBankAccountHolder(String bankAccountHolder) { this.bankAccountHolder = bankAccountHolder; }
}
