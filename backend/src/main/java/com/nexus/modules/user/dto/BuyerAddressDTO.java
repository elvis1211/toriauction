package com.nexus.modules.user.dto;

import com.nexus.modules.user.domain.BuyerAddress;
import java.time.Instant;

public class BuyerAddressDTO {

    private String id;
    private String recipientName;
    private String phone;
    private String province;
    private String district;
    private String ward;
    private Integer ghnProvinceId;
    private Integer ghnDistrictId;
    private String ghnWardCode;
    private String streetAddress;
    private String addressType;
    private boolean isDefault;
    private Instant createdAt;
    private Instant updatedAt;

    public BuyerAddressDTO() {}

    public BuyerAddressDTO(BuyerAddress entity) {
        this.id = entity.getId();
        this.recipientName = entity.getRecipientName();
        this.phone = entity.getPhone();
        this.province = entity.getProvince();
        this.district = entity.getDistrict();
        this.ward = entity.getWard();
        this.ghnProvinceId = entity.getGhnProvinceId();
        this.ghnDistrictId = entity.getGhnDistrictId();
        this.ghnWardCode = entity.getGhnWardCode();
        this.streetAddress = entity.getStreetAddress();
        this.addressType = entity.getAddressType();
        this.isDefault = entity.isDefault();
        this.createdAt = entity.getCreatedAt();
        this.updatedAt = entity.getUpdatedAt();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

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
    public Integer getGhnProvinceId() { return ghnProvinceId; }
    public Integer getGhnDistrictId() { return ghnDistrictId; }
    public String getGhnWardCode() { return ghnWardCode; }

    public String getStreetAddress() { return streetAddress; }
    public void setStreetAddress(String streetAddress) { this.streetAddress = streetAddress; }

    public String getAddressType() { return addressType; }
    public void setAddressType(String addressType) { this.addressType = addressType; }

    public boolean isDefault() { return isDefault; }
    public void setDefault(boolean aDefault) { isDefault = aDefault; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
