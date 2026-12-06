package com.nexus.modules.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class UpsertBuyerAddressRequest {

    @NotBlank(message = "Vui lòng nhập tên người nhận.")
    @Size(max = 150, message = "Tên người nhận tối đa 150 ký tự.")
    private String recipientName;

    @NotBlank(message = "Vui lòng nhập số điện thoại nhận hàng.")
    @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự.")
    private String phone;

    @NotBlank(message = "Vui lòng nhập Tỉnh / Thành phố.")
    @Size(max = 100)
    private String province;

    @NotBlank(message = "Vui lòng nhập Quận / Huyện.")
    @Size(max = 100)
    private String district;

    @NotBlank(message = "Vui lòng nhập Phường / Xã.")
    @Size(max = 100)
    private String ward;

    @jakarta.validation.constraints.Positive
    private Integer ghnProvinceId;
    @jakarta.validation.constraints.Positive
    private Integer ghnDistrictId;
    @jakarta.validation.constraints.Pattern(regexp = "[A-Za-z0-9]{1,20}")
    private String ghnWardCode;

    public Integer getGhnProvinceId() { return ghnProvinceId; }
    public void setGhnProvinceId(Integer value) { this.ghnProvinceId = value; }
    public Integer getGhnDistrictId() { return ghnDistrictId; }
    public void setGhnDistrictId(Integer value) { this.ghnDistrictId = value; }
    public String getGhnWardCode() { return ghnWardCode; }
    public void setGhnWardCode(String value) { this.ghnWardCode = value; }

    @NotBlank(message = "Vui lòng nhập địa chỉ chi tiết.")
    @Size(max = 500)
    private String streetAddress;

    private String addressType = "HOME";
    private Boolean isDefault = false;

    public String getRecipientName() { return recipientName; }
    public void setRecipientName(String recipientName) { this.recipientName = recipientName; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getProvince() { return province; }
    public void setProvince(String province) { this.province = province; }

    public String getDistrict() { return district; }
    public void setDistrict(String district) { this.district = district; }

    public String getWard() { return ward; }
    public void setWard(String ward) { this.ward = ward; }

    public String getStreetAddress() { return streetAddress; }
    public void setStreetAddress(String streetAddress) { this.streetAddress = streetAddress; }

    public String getAddressType() { return addressType; }
    public void setAddressType(String addressType) { this.addressType = addressType; }

    public Boolean getIsDefault() { return isDefault; }
    public void setIsDefault(Boolean isDefault) { this.isDefault = isDefault; }
}
