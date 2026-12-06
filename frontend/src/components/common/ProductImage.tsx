import { useState } from "react";

/**
 * Ảnh sản phẩm phủ kín khung cha (khung cha cần `relative` + `overflow-hidden`).
 * Không có ảnh hoặc ảnh lỗi -> không render gì, để nền gradient bên dưới lộ ra.
 */
export function ProductImage({
  src,
  alt = "",
  className = "product-image",
}: {
  src?: string | null;
  alt?: string;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string>();
  if (!src || failedSrc === src) return null;
  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailedSrc(src)}
      className={className}
    />
  );
}
