import { useId, useRef, useState, type FormEvent } from "react";
import { AlertCircle, ShieldCheck } from "lucide-react";
import type { Product } from "../../../lab/domain";
import { useLab, useUser } from "../../../lab/store";
import { sprintCApi } from "../../../services/api/sprintCApi";
import { MOCK_MODE } from "../../../lab/services/labService";
import { money } from "../../../lab/ui";
import { WashiButton } from "../../../shared/ui/WashiPrimitives";
import { createMockConsignment } from "./mockConsignmentStore";

interface ConsignmentModalProps {
  product: Product;
  onClose: () => void;
  onSuccess?: () => void;
}

export function ConsignmentModal({
  product,
  onClose,
  onSuccess,
}: ConsignmentModalProps) {
  const { notify } = useLab();
  const user = useUser();
  const formId = useId();
  const submitLock = useRef(false);

  const [model, setModel] = useState<"ONLINE" | "PREMIUM">(
    product.requestedCustody === "NEXUS" ? "PREMIUM" : "ONLINE",
  );
  const [expectedPrice, setExpectedPrice] = useState<number>(
    product.price || 1000000,
  );
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const isKycVerified =
    user?.identityStatus === "VERIFIED" || user?.identity === "VERIFIED";
  const isProductEligible =
    product.kind === "CONSIGNMENT" && product.moderation === "APPROVED";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitLock.current || submitting) return;
    setError("");

    if (!isProductEligible) {
      setError(
        "Chỉ sản phẩm thuộc Kho ký gửi (CONSIGNMENT) đã được kiểm duyệt mới có thể mở hồ sơ đấu giá.",
      );
      return;
    }
    if (!Number.isFinite(expectedPrice) || expectedPrice < 100000) {
      setError("Giá kỳ vọng tham khảo phải tối thiểu 100.000 ₫.");
      return;
    }

    submitLock.current = true;
    setSubmitting(true);

    try {
      if (!MOCK_MODE) {
        const created = await sprintCApi.createConsignmentRequest(product.id, {
          serviceType: model,
          expectedPrice,
          note: note.trim() || undefined,
        });
        notify(
          `Yêu cầu ký gửi đấu giá (${model === "ONLINE" ? "Ký gửi Trực tuyến" : "Ký gửi Lưu kho Cao cấp"}) đã được tiếp nhận (Mã hồ sơ: #${created.id.slice(0, 8)}) và chuyển tới bộ phận thẩm định.`,
        );
      } else {
        const created = createMockConsignment(user?.id || "seller", product, {
          serviceType: model,
          expectedPrice,
          note: note.trim() || undefined,
        });
        notify(
          `[Mô phỏng] Hồ sơ ký gửi "${product.name}" (${model === "ONLINE" ? "Ký gửi Trực tuyến" : "Ký gửi Lưu kho Cao cấp"}, mã #${created.id.slice(0, 12)}) với giá kỳ vọng ${money(expectedPrice)} đã được ghi nhận.`,
        );
      }
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(
        (err instanceof Error ? err.message : "") ||
          "Không thể gửi yêu cầu dịch vụ đấu giá. Vui lòng thử lại.",
      );
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="washi-product-form"
      noValidate
    >
      <div className="washi-consign-info">
        <strong>Quy trình Thẩm định &amp; Ký gửi Đấu giá:</strong>
        <p style={{ margin: "4px 0 0" }}>
          Người bán chọn mô hình dịch vụ ký gửi và nhập mức giá kỳ vọng tham
          khảo. Chuyên viên bộ phận Đấu giá sẽ thẩm định hiện vật và gửi đề xuất
          chính thức về giá khởi điểm, giá sàn bảo lưu, giá mua ngay và biểu phí
          dịch vụ theo chính sách hiện hành.
        </p>
      </div>

      {!isKycVerified ? (
        <div className="washi-seller-alert" role="alert">
          <div className="washi-seller-alert-body">
            <AlertCircle size={18} aria-hidden="true" />
            <span>
              Tài khoản Người bán chưa hoàn tất xác thực danh tính (KYC). Yêu
              cầu ký gửi có thể bị hệ thống từ chối cho tới khi hồ sơ KYC được
              phê duyệt.
            </span>
          </div>
        </div>
      ) : null}

      <fieldset style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        <legend className="washi-label">Mô hình dịch vụ ký gửi *</legend>
        <div className="washi-consign-model-grid">
          <label
            className={`washi-consign-model-card is-online ${model === "ONLINE" ? "is-selected" : ""}`}
          >
            <span className="washi-consign-model-head">
              <input
                type="radio"
                name={formId}
                value="ONLINE"
                checked={model === "ONLINE"}
                onChange={() => setModel("ONLINE")}
              />
              <span>Ký gửi Trực tuyến (ONLINE)</span>
            </span>
            <span className="washi-consign-model-desc">
              Người bán tiếp tục tự bảo quản hiện vật (sàn không lưu kho vật
              lý), cung cấp hình ảnh/hồ sơ thẩm định trực tuyến và tự đóng gói
              bàn giao cho người thắng sau khi chốt phiên.
            </span>
          </label>

          <label
            className={`washi-consign-model-card is-premium ${model === "PREMIUM" ? "is-selected" : ""}`}
          >
            <span className="washi-consign-model-head">
              <input
                type="radio"
                name={formId}
                value="PREMIUM"
                checked={model === "PREMIUM"}
                onChange={() => setModel("PREMIUM")}
              />
              <span>Ký gửi Lưu kho Cao cấp (PREMIUM)</span>
            </span>
            <span className="washi-consign-model-desc">
              Sau khi chấp thuận đề xuất thẩm định, Người bán gửi hiện vật về
              kho bảo an Torii và khai báo mã vận đơn gửi kho để bộ phận Vận
              hành kiểm định vật lý, biên tập hồ sơ và lập lịch đấu giá.
            </span>
          </label>
        </div>
      </fieldset>

      <div className="washi-field">
        <label className="washi-label" htmlFor={`${formId}-price`}>
          Giá kỳ vọng tham khảo của Người bán (VNĐ) *
        </label>
        <input
          id={`${formId}-price`}
          type="number"
          min="100000"
          step="100000"
          required
          className="washi-form-control washi-mono"
          value={Number.isNaN(expectedPrice) ? "" : expectedPrice}
          onChange={(e) => setExpectedPrice(Number(e.target.value))}
        />
        <small className="washi-body-sm">
          Mức giá này chỉ mang tính tham khảo từ Người bán. Giá khởi điểm, giá
          sàn bảo lưu (Reserve Price) và biểu phí dịch vụ sẽ do bộ phận Đấu giá
          thẩm định và gửi đề xuất để bạn chấp thuận trước khi mở phiên.
        </small>
      </div>

      <div className="washi-field">
        <label className="washi-label" htmlFor={`${formId}-note`}>
          Ghi chú cho bộ phận thẩm định &amp; đấu giá
        </label>
        <textarea
          id={`${formId}-note`}
          rows={3}
          className="washi-form-control"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Yêu cầu đặc biệt về giấy tờ chứng nhận, phụ kiện kèm theo hoặc ghi chú bảo quản..."
        />
      </div>

      <div className="washi-consign-disclosure">
        <ShieldCheck
          size={14}
          aria-hidden="true"
          style={{ verticalAlign: "text-bottom", marginRight: 6 }}
        />
        Gửi yêu cầu không tự động tạo vận đơn giao hàng hoặc mở phiên đấu giá.
        Mọi bước thẩm định, chấp thuận đề xuất và nhập kho (nếu chọn Premium)
        đều cần xác nhận rõ ràng ở tab Ký gửi đấu giá.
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
          onClick={onClose}
          disabled={submitting}
        >
          Đóng
        </WashiButton>
        <WashiButton
          type="submit"
          variant="primary"
          size="md"
          loading={submitting}
          disabled={submitting || !isProductEligible}
        >
          {submitting ? "Đang gửi..." : "Gửi yêu cầu dịch vụ đấu giá"}
        </WashiButton>
      </div>
    </form>
  );
}
