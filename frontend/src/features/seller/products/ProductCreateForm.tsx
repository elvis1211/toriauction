import { useId, useRef, useState, useEffect, type FormEvent } from "react";
import { ImagePlus, RefreshCw, ShieldAlert } from "lucide-react";
import { useLab } from "../../../lab/store";
import {
  sprintBApi,
  type CategoryDTO,
  type ProductCondition,
  type ProductKind,
} from "../../../services/api/sprintBApi";
import { MOCK_MODE } from "../../../lab/services/labService";
import { DEMO_PRODUCT_IMAGES } from "../../../utils/demoImages";
import type { Product, ProductInput } from "../../../lab/domain";
import { readImage } from "../../../lab/ui";
import { WashiButton } from "../../../shared/ui/WashiPrimitives";

interface ProductCreateFormProps {
  product?: Product | null;
  defaultKind?: ProductKind;
  onDone: () => void;
  onCancel?: () => void;
}

export function ProductCreateForm({
  product,
  defaultKind = "FIXED",
  onDone,
  onCancel,
}: ProductCreateFormProps) {
  const { state, run, busy, notify } = useLab();
  const formId = useId();
  const submitLock = useRef(false);

  const [catEntities, setCatEntities] = useState<CategoryDTO[]>([]);
  const [categories, setCategories] = useState<string[]>(
    MOCK_MODE ? state.categories : [],
  );
  const [categoryError, setCategoryError] = useState(false);
  const [categoryRetry, setCategoryRetry] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [imageUrlInput, setImageUrlInput] = useState("");

  const [data, setData] = useState<ProductInput>(
    product
      ? {
          name: product.name,
          description: product.description || "",
          condition: product.condition || "NEW",
          brand: product.brand || "",
          serial: product.serial ?? "",
          custody: product.requestedCustody ?? product.custody ?? "SELLER",
          image: product.image,
          images:
            product.images && product.images.length
              ? product.images
              : product.image
                ? [product.image]
                : [],
          price: product.price,
          stock: product.stock || 1,
          category: product.category,
          kind: product.kind,
        }
      : {
          name: "",
          description: "",
          condition: "NEW",
          brand: "",
          serial: "",
          custody: "SELLER",
          image: "",
          images: [],
          price: 1500000,
          stock: 1,
          category: state.categories[0] || "Đồng hồ cao cấp",
          kind: defaultKind,
        },
  );

  const [images, setImages] = useState<string[]>(
    product?.images && product.images.length
      ? product.images
      : product?.image
        ? [product.image]
        : [],
  );

  useEffect(() => {
    if (MOCK_MODE) return;
    let active = true;
    sprintBApi
      .getCategories()
      .then((catList) => {
        if (!active) return;
        setCategoryError(false);
        if (catList && catList.length > 0) {
          const activeCats = catList.filter((c) => c.active !== false);
          setCatEntities(activeCats);
          const names = activeCats.map((c) => c.name);
          setCategories(names);
          if (!product && names.length > 0) {
            setData((prev) => ({
              ...prev,
              category: names.includes(prev.category)
                ? prev.category
                : names[0],
            }));
          }
        }
      })
      .catch(() => {
        if (active) {
          setCatEntities([]);
          setCategories([]);
          setCategoryError(true);
        }
      });
    return () => {
      active = false;
    };
  }, [product, categoryRetry]);

  const descLength = data.description.trim().length;
  const kind = data.kind || "FIXED";
  const isApprovedEdit = Boolean(product && product.moderation === "APPROVED");

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (!/^https?:\/\//i.test(trimmed) && !trimmed.startsWith("/")) {
      setError("URL hình ảnh cần bắt đầu bằng https://, http:// hoặc đường dẫn hợp lệ.");
      return;
    }
    if (images.length >= 10) {
      setError("Tối đa 10 ảnh cho mỗi sản phẩm.");
      return;
    }
    setImages([...images, trimmed]);
    setImageUrlInput("");
    setError("");
  };

  const handleFillSampleImages = () => {
    const combined = [...images];
    for (const sample of DEMO_PRODUCT_IMAGES) {
      if (combined.length >= 3) break;
      if (!combined.includes(sample)) combined.push(sample);
    }
    setImages(combined);
    setError("");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitLock.current || loading || busy) return;
    setError("");

    const trimmedName = data.name.trim();
    const trimmedDesc = data.description.trim();

    if (!trimmedName) {
      setError("Vui lòng nhập tên sản phẩm.");
      return;
    }
    if (!Number.isFinite(data.price) || data.price <= 0) {
      setError("Giá sản phẩm phải lớn hơn 0 VNĐ.");
      return;
    }
    if (
      kind === "FIXED" &&
      !isApprovedEdit &&
      (!Number.isInteger(Number(data.stock)) || Number(data.stock) < 1)
    ) {
      setError("Số lượng tồn kho phải là số nguyên lớn hơn hoặc bằng 1.");
      return;
    }
    if (kind === "FIXED") {
      if (trimmedDesc.length < 25 || trimmedDesc.length > 250) {
        setError(
          `Mô tả sản phẩm bán trực tiếp phải từ 25 đến 250 ký tự (hiện tại: ${trimmedDesc.length}).`,
        );
        return;
      }
      if (images.length < 3 || images.length > 10) {
        setError(
          `Sản phẩm bán trực tiếp cần từ 3 đến 10 hình ảnh kiểm duyệt (hiện tại: ${images.length}).`,
        );
        return;
      }
    } else {
      if (trimmedDesc.length < 15) {
        setError(
          "Vui lòng mô tả hiện vật ký gửi tối thiểu 15 ký tự để bộ phận kiểm duyệt và thẩm định đánh giá.",
        );
        return;
      }
      if (images.length < 3 || images.length > 10) {
        setError(
          `Sản phẩm ký gửi cần từ 3 đến 10 hình ảnh hiện vật để kiểm duyệt (hiện tại: ${images.length}).`,
        );
        return;
      }
    }

    submitLock.current = true;
    setLoading(true);
    try {
      if (!MOCK_MODE) {
        const matchedCat = catEntities.find((c) => c.name === data.category);
        if (!matchedCat && !isApprovedEdit) {
          setError("Hãy chọn một danh mục đang hoạt động trước khi gửi.");
          return;
        }
        const categoryId = matchedCat?.id ?? "";
        const conditionCode = (data.condition || "NEW") as ProductCondition;
        const payload = {
          categoryId,
          name: trimmedName,
          description: trimmedDesc,
          price: Number(data.price),
          stock:
            kind === "CONSIGNMENT" ? 1 : Math.max(1, Number(data.stock || 1)),
          kind,
          condition: conditionCode,
          brand: data.brand?.trim() || undefined,
          serial: data.serial?.trim() || undefined,
          images,
        };

        if (!product) {
          await sprintBApi.createProduct(payload);
          notify(
            "Đã đăng sản phẩm mới lên hệ thống và chuyển vào hàng đợi kiểm duyệt.",
          );
        } else if (product.moderation === "APPROVED") {
          await sprintBApi.submitRevision(product.id, {
            name: trimmedName,
            description: trimmedDesc,
            price: Number(data.price),
            condition: conditionCode,
            images,
          });
          notify(
            "Đã gửi yêu cầu chỉnh sửa sản phẩm tới chuyên viên kiểm duyệt.",
          );
        } else {
          await sprintBApi.resubmitProduct(product.id, payload);
          notify("Đã cập nhật và gửi duyệt lại sản phẩm thành công.");
        }
      } else {
        await run({
          type: "product",
          id: product ? product.id : undefined,
          data: {
            ...data,
            name: trimmedName,
            description: trimmedDesc,
            stock:
              kind === "CONSIGNMENT"
                ? 1
                : Math.max(1, Number(data.stock || 1)),
            image: images[0] || DEMO_PRODUCT_IMAGES[0],
            images,
          },
        });
        notify(
          isApprovedEdit
            ? "Đã gửi yêu cầu chỉnh sửa sản phẩm tới chuyên viên kiểm duyệt."
            : product
              ? "Đã cập nhật và gửi duyệt lại sản phẩm thành công!"
              : "Đã đăng sản phẩm vào hàng đợi kiểm duyệt!",
        );
      }

      onDone();
    } catch (err) {
      setError(
        (err instanceof Error ? err.message : "") ||
          "Lỗi khi lưu sản phẩm. Vui lòng kiểm tra dữ liệu và thử lại.",
      );
    } finally {
      submitLock.current = false;
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="form product-form washi-product-form"
      noValidate
    >
      {categoryError ? (
        <div className="washi-seller-alert is-danger" role="alert">
          <div className="washi-seller-alert-body">
            <ShieldAlert size={18} aria-hidden="true" />
            <span>Không thể tải danh mục từ máy chủ.</span>
          </div>
          <WashiButton
            type="button"
            variant="outline"
            size="sm"
            icon={<RefreshCw size={14} aria-hidden="true" />}
            onClick={() => setCategoryRetry((value) => value + 1)}
          >
            Tải lại danh mục
          </WashiButton>
        </div>
      ) : null}

      {product?.rejectionNote ? (
        <div className="washi-seller-alert is-danger" role="alert">
          <div className="washi-seller-alert-body">
            <ShieldAlert size={18} aria-hidden="true" />
            <span>
              <strong>Lý do từ chối trước đó:</strong> {product.rejectionNote}
            </span>
          </div>
        </div>
      ) : null}

      {isApprovedEdit ? (
        <div className="washi-consign-info">
          <strong>Chế độ gửi bản chỉnh sửa sản phẩm đã duyệt:</strong> Danh mục,
          thương hiệu, mã định danh và số lượng tồn kho được khóa theo quy định
          kiểm duyệt. Bản sửa đổi sẽ được gửi tới chuyên viên kiểm duyệt trong
          khi sản phẩm hiện tại tiếp tục hiển thị.
        </div>
      ) : null}

      {!product ? (
        <div className="washi-form-section">
          <p className="washi-form-section-title">1. Hình thức niêm yết *</p>
          <div className="washi-kind-grid" role="group" aria-label="Hình thức niêm yết">
            {[
              [
                "FIXED",
                "Bán trực tiếp (Fixed Price)",
                "Yêu cầu 3–10 ảnh & mô tả 25–250 ký tự",
              ],
              [
                "CONSIGNMENT",
                "Ký gửi đấu giá (Consignment)",
                "Sau khi duyệt có thể mở hồ sơ thẩm định",
              ],
            ].map(([k, title, sub]) => (
              <button
                key={k}
                type="button"
                aria-pressed={kind === k}
                className={`washi-kind-card ${kind === k ? "is-selected" : ""}`}
                onClick={() =>
                  setData({
                    ...data,
                    kind: k as ProductKind,
                    stock: k === "CONSIGNMENT" ? 1 : data.stock,
                  })
                }
              >
                <strong>{title}</strong>
                <span>{sub}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="washi-form-section">
        <p className="washi-form-section-title">
          {product ? "1. Thông tin sản phẩm" : "2. Thông tin sản phẩm"}
        </p>

        <div className="washi-field">
          <label className="washi-label" htmlFor={`${formId}-name`}>
            Tên sản phẩm hiện vật *
          </label>
          <input
            id={`${formId}-name`}
            type="text"
            required
            className="washi-form-control"
            value={data.name}
            onChange={(e) => setData({ ...data, name: e.target.value })}
            placeholder="Ví dụ: Đồng hồ Grand Seiko Heritage SBGA211 Snowflake"
          />
        </div>

        <div className="washi-form-grid-2">
          <div className="washi-field">
            <label className="washi-label" htmlFor={`${formId}-category`}>
              Danh mục sản phẩm *
            </label>
            <select
              id={`${formId}-category`}
              className="washi-form-control"
              disabled={isApprovedEdit}
              value={data.category}
              onChange={(e) => setData({ ...data, category: e.target.value })}
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="washi-field">
            <label className="washi-label" htmlFor={`${formId}-condition`}>
              Tình trạng hiện vật *
            </label>
            <select
              id={`${formId}-condition`}
              className="washi-form-control"
              value={data.condition}
              onChange={(e) =>
                setData({
                  ...data,
                  condition: e.target.value as ProductCondition,
                })
              }
            >
              <option value="NEW">Mới 100% nguyên hộp (New / Sealed)</option>
              <option value="LIKE_NEW">Như mới 98–99% (Like New)</option>
              <option value="VERY_GOOD">Rất tốt (Very Good)</option>
              <option value="GOOD">Đã qua sử dụng tốt (Good)</option>
              <option value="ACCEPTABLE">Đạt chuẩn sưu tầm (Acceptable)</option>
            </select>
          </div>
        </div>

        <div className="washi-form-grid-2">
          <div className="washi-field">
            <label className="washi-label" htmlFor={`${formId}-brand`}>
              Thương hiệu / Nhà chế tác
            </label>
            <input
              id={`${formId}-brand`}
              type="text"
              className="washi-form-control"
              disabled={isApprovedEdit}
              value={data.brand || ""}
              onChange={(e) => setData({ ...data, brand: e.target.value })}
              placeholder="Ví dụ: Grand Seiko, Leica, Hermès..."
            />
          </div>

          <div className="washi-field">
            <label className="washi-label" htmlFor={`${formId}-serial`}>
              Mã định danh / Serial (nếu có)
            </label>
            <input
              id={`${formId}-serial`}
              type="text"
              className="washi-form-control"
              disabled={isApprovedEdit}
              value={data.serial || ""}
              onChange={(e) => setData({ ...data, serial: e.target.value })}
              placeholder="Ví dụ: SN-2026-0881"
            />
          </div>
        </div>
      </div>

      <div className="washi-form-section">
        <p className="washi-form-section-title">
          {product ? "2. Giá bán & Tồn kho" : "3. Giá bán & Tồn kho"}
        </p>

        <div className="washi-form-grid-2">
          <div className="washi-field">
            <label className="washi-label" htmlFor={`${formId}-price`}>
              {kind === "CONSIGNMENT"
                ? "Giá trị kỳ vọng tham khảo (VNĐ) *"
                : "Giá bán niêm yết (VNĐ) *"}
            </label>
            <input
              id={`${formId}-price`}
              type="number"
              min="1000"
              step="1000"
              required
              className="washi-form-control washi-mono"
              value={data.price || ""}
              onChange={(e) =>
                setData({ ...data, price: Number(e.target.value) })
              }
              placeholder="Ví dụ: 15000000"
            />
          </div>

          <div className="washi-field">
            <label className="washi-label" htmlFor={`${formId}-stock`}>
              Số lượng trong kho *
            </label>
            <input
              id={`${formId}-stock`}
              type="number"
              min="1"
              disabled={kind === "CONSIGNMENT" || isApprovedEdit}
              required
              className="washi-form-control washi-mono"
              value={kind === "CONSIGNMENT" ? 1 : data.stock || 1}
              onChange={(e) =>
                setData({ ...data, stock: Number(e.target.value) })
              }
            />
          </div>
        </div>

        <div className="washi-field">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 8,
              flexWrap: "wrap",
            }}
          >
            <label className="washi-label" htmlFor={`${formId}-desc`}>
              Mô tả chi tiết và lai lịch xuất xứ *
            </label>
            <small
              className="washi-mono"
              style={{
                fontSize: 11.5,
                color:
                  kind === "FIXED" && (descLength < 25 || descLength > 250)
                    ? "var(--washi-vermilion)"
                    : "var(--washi-ink-secondary)",
              }}
            >
              {descLength}
              {kind === "FIXED"
                ? "/250 ký tự (yêu cầu 25–250)"
                : " ký tự (tối thiểu 15)"}
            </small>
          </div>
          <textarea
            id={`${formId}-desc`}
            rows={3}
            required
            className="washi-form-control"
            value={data.description}
            onChange={(e) => setData({ ...data, description: e.target.value })}
            placeholder="Mô tả rõ tình trạng bề mặt, phụ kiện đi kèm, giấy chứng nhận hoặc lịch sử bảo quản..."
          />
        </div>
      </div>

      {/* Media Selection */}
      <div className="washi-form-section">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <p className="washi-form-section-title">
            {product ? "3. Hình ảnh hiện vật" : "4. Hình ảnh hiện vật"} (
            {images.length}/3–10 ảnh bắt buộc) *
          </p>
          {images.length < 3 ? (
            <WashiButton
              type="button"
              variant="outline"
              size="sm"
              onClick={handleFillSampleImages}
            >
              + Điền nhanh 3 ảnh mẫu chuẩn
            </WashiButton>
          ) : null}
        </div>

        <div className="washi-image-grid">
          {images.map((img, idx) => (
            <div key={`${img.slice(0, 24)}-${idx}`} className="washi-image-thumb">
              <img src={img} alt={`Ảnh sản phẩm ${idx + 1}`} />
              <button
                type="button"
                className="washi-image-remove"
                aria-label={`Xóa ảnh ${idx + 1}`}
                onClick={() => setImages(images.filter((_, i) => i !== idx))}
              >
                ×
              </button>
            </div>
          ))}

          {images.length < 10 ? (
            <label
              className="upload-tile-label washi-upload-tile"
              aria-label="Tải ảnh sản phẩm lên (JPG, PNG, WebP tối đa 2MB)"
            >
              <ImagePlus size={18} aria-hidden="true" />
              <span>Tải ảnh</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                style={{ display: "none" }}
                onChange={async (e) => {
                  const inputEl = e.currentTarget;
                  const file = inputEl.files?.[0];
                  inputEl.value = "";
                  if (!file) return;
                  try {
                    setError("");
                    const url = await readImage(file);
                    setImages((prev) =>
                      prev.length >= 10 ? prev : [...prev, url],
                    );
                  } catch (err) {
                    const msg =
                      err instanceof Error
                        ? err.message
                        : "Tải ảnh lên thất bại.";
                    setError(msg);
                    notify(msg);
                  }
                }}
              />
            </label>
          ) : null}
        </div>

        <small className="washi-body-sm">
          Hỗ trợ JPG, PNG, WebP · Tối đa 2 MB mỗi ảnh · Tối đa 10 ảnh.
        </small>

        <div className="washi-url-row">
          <input
            type="url"
            className="washi-form-control"
            aria-label="URL hình ảnh sản phẩm"
            value={imageUrlInput}
            onChange={(e) => setImageUrlInput(e.target.value)}
            placeholder="Hoặc dán URL hình ảnh (https://...) rồi bấm Thêm URL"
          />
          <WashiButton
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddImageUrl}
          >
            Thêm URL
          </WashiButton>
        </div>
      </div>

      {error ? (
        <div className="washi-checkout-error" role="alert">
          {error}
        </div>
      ) : null}

      <div className="washi-form-footer">
        <WashiButton
          type="button"
          variant="outline"
          size="md"
          onClick={onCancel ?? onDone}
          disabled={loading || busy}
        >
          Hủy
        </WashiButton>
        <WashiButton
          type="submit"
          variant="primary"
          size="md"
          loading={loading}
          disabled={loading || busy}
        >
          {loading
            ? "Đang lưu..."
            : isApprovedEdit
              ? "Gửi duyệt chỉnh sửa"
              : product
                ? "Lưu & Gửi duyệt lại"
                : "Đăng vật phẩm"}
        </WashiButton>
      </div>
    </form>
  );
}
