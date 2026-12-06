package com.nexus.modules.product.validator;

import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import org.springframework.stereotype.Component;

import java.util.Base64;
import java.util.List;
import java.util.regex.Pattern;

@Component
public class ProductImageValidator {

    public static final int MIN_IMAGES = 3;
    public static final int MAX_IMAGES = 10;
    public static final long MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024; // 2MB

    private static final Pattern VALID_IMAGE_EXTENSION = Pattern.compile(
            ".*\\.(jpe?g|png|webp|tiff?)$",
            Pattern.CASE_INSENSITIVE
    );

    public void validateImages(List<String> images) {
        if (images == null || images.size() < MIN_IMAGES || images.size() > MAX_IMAGES) {
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST_PAYLOAD,
                    "Số lượng ảnh sản phẩm phải từ " + MIN_IMAGES + " đến " + MAX_IMAGES + " ảnh (Hiện có: " + (images == null ? 0 : images.size()) + ")"
            );
        }

        for (int i = 0; i < images.size(); i++) {
            String image = images.get(i);
            if (image == null || image.trim().isEmpty()) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Ảnh thứ " + (i + 1) + " không được để trống");
            }
            validateSingleImage(image.trim(), i + 1);
        }
    }

    private void validateSingleImage(String image, int index) {
        if (image.startsWith("data:image/") || isBase64String(image)) {
            validateBase64Image(image, index);
        } else {
            validateImageUrl(image, index);
        }
    }

    private void validateImageUrl(String url, int index) {
        // Kiểm tra định dạng đuôi file hợp lệ: JPEG, PNG, WebP, TIFF
        String cleanUrl = url.contains("?") ? url.substring(0, url.indexOf("?")) : url;
        if (!VALID_IMAGE_EXTENSION.matcher(cleanUrl).matches()) {
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST_PAYLOAD,
                    "Ảnh thứ " + index + " có định dạng không được hỗ trợ. Định dạng chấp nhận: JPEG, PNG, WebP, TIFF."
            );
        }
    }

    private void validateBase64Image(String rawData, int index) {
        String base64Data = rawData;
        if (rawData.contains(",")) {
            base64Data = rawData.substring(rawData.indexOf(",") + 1);
        }

        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(base64Data);
        } catch (IllegalArgumentException e) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Ảnh thứ " + index + " có chuỗi base64 không hợp lệ");
        }

        if (bytes.length > MAX_IMAGE_SIZE_BYTES) {
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST_PAYLOAD,
                    "Ảnh thứ " + index + " vượt quá dung lượng tối đa cho phép là 2MB (" + (bytes.length / (1024 * 1024.0)) + " MB)"
            );
        }

        if (!isValidMagicBytes(bytes)) {
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST_PAYLOAD,
                    "Nội dung nhị phân của ảnh thứ " + index + " không khớp với các định dạng được phép (JPEG, PNG, WebP, TIFF)"
            );
        }
    }

    private boolean isValidMagicBytes(byte[] bytes) {
        if (bytes.length < 12) {
            return false;
        }

        // JPEG: FF D8 FF
        if ((bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xFF) == 0xD8 && (bytes[2] & 0xFF) == 0xFF) {
            return true;
        }

        // PNG: 89 50 4E 47
        if ((bytes[0] & 0xFF) == 0x89 && bytes[1] == 0x50 && bytes[2] == 0x4E && bytes[3] == 0x47) {
            return true;
        }

        // WebP: 52 49 46 46 (RIFF) ... 57 45 42 50 (WEBP)
        if (bytes[0] == 0x52 && bytes[1] == 0x49 && bytes[2] == 0x46 && bytes[3] == 0x46 &&
                bytes[8] == 0x57 && bytes[9] == 0x45 && bytes[10] == 0x42 && bytes[11] == 0x50) {
            return true;
        }

        // TIFF Little Endian: 49 49 2A 00
        if (bytes[0] == 0x49 && bytes[1] == 0x49 && bytes[2] == 0x2A && bytes[3] == 0x00) {
            return true;
        }

        // TIFF Big Endian: 4D 4D 00 2A
        if (bytes[0] == 0x4D && bytes[1] == 0x4D && bytes[2] == 0x00 && bytes[3] == 0x2A) {
            return true;
        }

        return false;
    }

    private boolean isBase64String(String str) {
        return str.length() > 50 && !str.startsWith("http://") && !str.startsWith("https://") && !str.startsWith("/");
    }
}
