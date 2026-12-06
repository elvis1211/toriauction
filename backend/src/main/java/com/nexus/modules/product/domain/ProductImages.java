package com.nexus.modules.product.domain;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.util.List;

public final class ProductImages {
    private static final ObjectMapper JSON = new ObjectMapper();
    private ProductImages() {}

    public static String encode(List<String> images) {
        try {
            return JSON.writeValueAsString(images);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Không thể lưu danh sách ảnh.", e);
        }
    }

    public static List<String> decode(String images) {
        if (images == null || images.isBlank()) return List.of();
        if (images.stripLeading().startsWith("[")) {
            try {
                return JSON.readValue(images, new TypeReference<List<String>>() {});
            } catch (JsonProcessingException e) {
                throw new IllegalStateException("Không đọc được danh sách ảnh.", e);
            }
        }
        return List.of(images.split(";(?!base64,)"));
    }
}
