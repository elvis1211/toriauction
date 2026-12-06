package com.nexus.modules.order.service;

import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.order.domain.Order;
import com.nexus.modules.order.dto.CheckoutRequest;
import com.nexus.modules.order.dto.ShippingFeeQuoteRequestDTO;
import com.nexus.modules.order.dto.ShippingFeeQuoteResponseDTO;
import com.nexus.modules.product.domain.ProductKind;
import com.nexus.modules.product.domain.ProductModeration;
import com.nexus.modules.product.repository.ProductRepository;
import com.nexus.modules.user.domain.BuyerAddress;
import com.nexus.modules.user.repository.BuyerAddressRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.List;

@Service
public class CheckoutShipping {
    private final boolean enabled;
    private final int unitWeightGrams;
    private final ShippingService shipping;
    private final BuyerAddressRepository addresses;
    private final ProductRepository products;

    public CheckoutShipping(@Value("${GHN_ENABLED:false}") boolean enabled,
                            @Value("${TORII_GHN_UNIT_WEIGHT_GRAMS:1000}") int unitWeightGrams,
                            ShippingService shipping, BuyerAddressRepository addresses, ProductRepository products) {
        this.enabled = enabled;
        this.unitWeightGrams = unitWeightGrams;
        this.shipping = shipping;
        this.addresses = addresses;
        this.products = products;
    }

    public record Quote(BuyerAddress address, int weightGrams, int insuranceValue, ShippingFeeQuoteResponseDTO fee) {
        public String recipientAddress() {
            return String.join(", ", address.getStreetAddress(), address.getWard(), address.getDistrict(), address.getProvince());
        }

        public void applyTo(Order order) {
            order.setVerifiedShipping(address.getId(), address.getGhnDistrictId(), address.getGhnWardCode(), weightGrams, fee.getTotalFee());
        }
    }

    public boolean required() { return enabled; }

    public Quote quote(String buyerId, String addressId, List<CheckoutRequest.Line> items) {
        if (addressId == null || addressId.isBlank()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Hãy chọn địa chỉ nhận hàng có mã GHN trong sổ địa chỉ.");
        }
        BuyerAddress address = addresses.findByIdAndUserId(addressId, buyerId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy địa chỉ nhận hàng."));
        if (address.getGhnProvinceId() == null || address.getGhnDistrictId() == null || address.getGhnWardCode() == null) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Hãy cập nhật tỉnh, quận và phường GHN cho địa chỉ này.");
        }
        if (items == null || items.isEmpty() || items.size() > 100) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Danh sách vật phẩm báo giá không hợp lệ.");
        }
        long units = 0;
        BigDecimal merchandise = BigDecimal.ZERO;
        String seller = null;
        var seen = new HashSet<String>();
        for (var item : items) {
            if (item == null || item.productId() == null || item.productId().isBlank()
                    || item.quantity() < 1 || !seen.add(item.productId())) {
                throw new BusinessException(ErrorCode.BAD_REQUEST, "Số lượng hoặc sản phẩm báo giá không hợp lệ.");
            }
            var product = products.findById(item.productId()).orElseThrow(() -> new BusinessException(ErrorCode.PRODUCT_NOT_FOUND));
            if (product.getKind() != ProductKind.FIXED || product.getModeration() != ProductModeration.APPROVED
                    || product.isPaused() || buyerId.equals(product.getSellerId())
                    || item.quantity() > product.getStock() - product.getReserved() - product.getAllocated() - product.getSold()
                    || (seller != null && !seller.equals(product.getSellerId()))) {
                throw new BusinessException(ErrorCode.BAD_REQUEST, "Vật phẩm không đủ điều kiện hoặc khác người bán.");
            }
            seller = product.getSellerId();
            units += item.quantity();
            merchandise = merchandise.add(product.getPrice().multiply(BigDecimal.valueOf(item.quantity())));
        }
        long weight = units * unitWeightGrams;
        if (weight < 1 || weight > 50000) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Khối lượng gói hàng vượt phạm vi báo giá online.");
        }
        int insurance = insuranceValue(merchandise);
        var request = new ShippingFeeQuoteRequestDTO(
                address.getGhnDistrictId(), address.getGhnWardCode(), (int) weight, insurance, 2);
        request.setProductId(items.getFirst().productId());
        var fee = shipping.estimateShippingFee(request);
        if (!fee.isConfigured() || fee.getTotalFee() == null || fee.getTotalFee().signum() < 0) {
            throw new BusinessException(ErrorCode.CONFLICT, HttpStatus.SERVICE_UNAVAILABLE, "GHN chưa trả phí vận chuyển hợp lệ.");
        }
        return new Quote(address, (int) weight, insurance, fee);
    }

    static int insuranceValue(BigDecimal merchandise) {
        return merchandise.max(BigDecimal.ZERO).min(BigDecimal.valueOf(5_000_000)).intValue();
    }

    static int carrierCodAmount(BigDecimal amount) {
        try {
            return amount.intValueExact();
        } catch (ArithmeticException invalidAmount) {
            throw new BusinessException(ErrorCode.CONFLICT, "Tổng tiền COD cần là số nguyên VNĐ trong giới hạn của GHN.");
        }
    }

    public void verifyExpectedFee(Quote quote, BigDecimal expectedFee) {
        if (expectedFee == null || expectedFee.compareTo(quote.fee().getTotalFee()) != 0) {
            throw new BusinessException(ErrorCode.CONFLICT, "Phí giao hàng đã thay đổi. Hãy lấy lại báo giá trước khi đặt đơn.");
        }
    }
}
