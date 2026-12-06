package com.nexus.modules.warehouse.service;

import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import org.springframework.stereotype.Component;

import java.util.Base64;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Validates warehouse photo evidence payloads (magic bytes + max 2MB for data-URI base64,
 * or safe internal/HTTPS image paths with allowed extensions). Blocks SVG, JS, oversized payloads,
 * malformed base64, and unsupported binary types.
 */
@Component
public class WarehouseEvidenceValidator {

    public static final long MAX_EVIDENCE_BYTES = 2 * 1024 * 1024; // 2MB
    private static final Pattern SAFE_IMAGE_URL = Pattern.compile(
            "^(/images/|https?://)[^\\s<>\"']+\\.(jpe?g|png|webp|tiff?)(\\?[^\\s<>\"']*)?$",
            Pattern.CASE_INSENSITIVE
    );

    public record ValidatedEvidence(String normalizedUrl, String mimeType, Long fileSizeBytes) {}

    public ValidatedEvidence validate(String rawUrl) {
        if (rawUrl == null || rawUrl.trim().isEmpty()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "URL hoặc dữ liệu ảnh bằng chứng kho không được để trống.");
        }
        String trimmed = rawUrl.trim();
        String lower = trimmed.toLowerCase(Locale.ROOT);

        if (lower.startsWith("javascript:") || lower.startsWith("data:image/svg") || lower.contains("<script")
                || trimmed.contains("..") || trimmed.contains("\\")) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Định dạng ảnh bằng chứng không an toàn hoặc không được phép.");
        }

        if (lower.startsWith("data:image/")) {
            return validateDataUri(trimmed);
        }

        if (!SAFE_IMAGE_URL.matcher(trimmed).matches()) {
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST_PAYLOAD,
                    "Ảnh bằng chứng phải là đường dẫn hình ảnh hợp lệ (JPEG, PNG, WebP, TIFF) hoặc chuỗi Data URI ảnh dưới 2MB."
            );
        }

        String mime = inferMimeFromExtension(lower);
        return new ValidatedEvidence(trimmed, mime, null);
    }

    private ValidatedEvidence validateDataUri(String dataUri) {
        int commaIdx = dataUri.indexOf(',');
        if (commaIdx < 0) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Chuỗi Data URI ảnh bằng chứng không hợp lệ.");
        }
        String header = dataUri.substring(0, commaIdx).toLowerCase(Locale.ROOT);
        if (!header.contains(";base64")) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Ảnh bằng chứng Data URI phải được mã hóa base64.");
        }
        String base64 = dataUri.substring(commaIdx + 1).replaceAll("\\s+", "");
        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(base64);
        } catch (IllegalArgumentException ex) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Dữ liệu base64 ảnh bằng chứng không hợp lệ.");
        }
        if (bytes.length == 0 || bytes.length > MAX_EVIDENCE_BYTES) {
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST_PAYLOAD,
                    "Dung lượng ảnh bằng chứng phải nằm trong khoảng 1 byte đến 2MB."
            );
        }
        String detectedMime = detectMagicMime(bytes);
        if (detectedMime == null) {
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST_PAYLOAD,
                    "Nội dung nhị phân ảnh bằng chứng không khớp định dạng cho phép (JPEG, PNG, WebP, TIFF)."
            );
        }
        String declaredMime = header.substring("data:".length(), header.indexOf(';')).trim();
        if (!mimeMatches(declaredMime, detectedMime)) {
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST_PAYLOAD,
                    "Định dạng khai báo (" + declaredMime + ") không khớp nội dung nhị phân thực tế (" + detectedMime + ")."
            );
        }
        return new ValidatedEvidence(dataUri, detectedMime, (long) bytes.length);
    }

    private boolean mimeMatches(String declared, String detected) {
        if (declared.equals(detected)) return true;
        return ("image/jpg".equals(declared) && "image/jpeg".equals(detected))
                || ("image/tif".equals(declared) && "image/tiff".equals(detected));
    }

    private String detectMagicMime(byte[] bytes) {
        if (bytes.length < 12) return null;
        if ((bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xFF) == 0xD8 && (bytes[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if ((bytes[0] & 0xFF) == 0x89 && bytes[1] == 0x50 && bytes[2] == 0x4E && bytes[3] == 0x47) {
            return "image/png";
        }
        if (bytes[0] == 0x52 && bytes[1] == 0x49 && bytes[2] == 0x46 && bytes[3] == 0x46
                && bytes[8] == 0x57 && bytes[9] == 0x45 && bytes[10] == 0x42 && bytes[11] == 0x50) {
            return "image/webp";
        }
        if ((bytes[0] == 0x49 && bytes[1] == 0x49 && bytes[2] == 0x2A && bytes[3] == 0x00)
                || (bytes[0] == 0x4D && bytes[1] == 0x4D && bytes[2] == 0x00 && bytes[3] == 0x2A)) {
            return "image/tiff";
        }
        return null;
    }

    private String inferMimeFromExtension(String lowerUrl) {
        String clean = lowerUrl.contains("?") ? lowerUrl.substring(0, lowerUrl.indexOf('?')) : lowerUrl;
        if (clean.endsWith(".png")) return "image/png";
        if (clean.endsWith(".webp")) return "image/webp";
        if (clean.endsWith(".tif") || clean.endsWith(".tiff")) return "image/tiff";
        return "image/jpeg";
    }
}
