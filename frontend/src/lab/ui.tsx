import { useModalLifecycle } from "../shared/ui/useModalLifecycle";
import { useId, useRef } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, PackageOpen } from "lucide-react";
import { ProductImage } from "../components/common/ProductImage";
import { formatVnd } from "../utils/format";
import { useLab } from "./store";
import { auctionPrice, available } from "./domain";
import type { Auction, Product } from "./domain";
export const money = formatVnd;
export const date = (n?: number) => {
  if (!n) return "—";
  const d = new Date(n);
  if (Number.isNaN(d.getTime())) return "—";
  const parts = new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour12: false,
  }).formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("hour")}:${get("minute")}:${get("second")} ${get("day")}/${get("month")}/${get("year")}`;
};
export const labels: Record<string, string> = {
  BUYER: "Người mua",
  SELLER: "Người bán",
  STAFF: "Staff / CSKH",
  ADMIN: "Quản trị",
  FIXED: "Bán trực tiếp",
  FIXED_PRICE: "Mua ngay",
  CONSIGNMENT: "Ký gửi đấu giá",
  ONLINE_AUCTION: "Đấu giá trực tuyến",
  PREMIUM_AUCTION: "Đấu giá tuyển chọn",
  VNPAY: "VNPay",
  COD: "Thanh toán khi nhận hàng",
  WALLET: "Ví Torii",
  PENDING: "Chờ xử lý",
  IN_PROGRESS: "Đang xử lý",
  REASSIGNED: "Đã phân công lại",
  RESOLVED: "Đã hoàn tất",
  APPROVE: "Phê duyệt",
  APPROVED: "Đã duyệt",
  REJECT: "Từ chối",
  REJECTED: "Đã từ chối",
  LIVE: "Đang diễn ra",
  SCHEDULED: "Sắp diễn ra",
  SOLD: "Đã có người thắng",
  UNSOLD: "Không đạt Reserve",
  DEFAULTED: "Winner quá hạn",
  PAYMENT_PENDING: "Chờ thanh toán",
  AWAITING_SELLER: "Chờ Seller xác nhận",
  CONFIRMED: "Đã xác nhận",
  SHIPPING: "Đang giao",
  DELIVERED: "Đã giao",
  DELIVERY_FAILED: "Giao hàng thất bại",
  COMPLETED: "Hoàn tất",
  CANCELLED: "Đã hủy",
  UNPAID: "Chưa thanh toán",
  PAID: "Đã thanh toán",
  REFUNDED: "Đã hoàn tiền",
  FAILED: "Thất bại",
  NONE: "Chưa có",
  SHIPMENT_REQUESTED: "Đã yêu cầu vận đơn",
  LABEL_CREATED: "Đã tạo vận đơn",
  PICKUP_PENDING: "Chờ GHN lấy hàng",
  HANDED_OVER: "GHN đã nhận",
  IN_TRANSIT: "Đang vận chuyển GHN",
  RETURNING: "Đang hoàn hàng về kho",
  HELD: "Đang giữ tiền",
  BLOCKED: "Tạm giữ do hậu mãi",
  SETTLED: "Đã giải ngân",
  VOID: "Không giải ngân",
  ACTIVE: "Đang giữ",
  COMMITTED: "Đã cấp cho đơn",
  EXPIRED: "Hết hạn",
  VERIFYING: "Đang đối soát",
  RELEASED: "Đã giải phóng",
  RECEIVED: "Đã nhận hàng trả",
  REFUNDED_SIMULATED: "Đã hoàn tiền",
  REFUNDED_GATEWAY: "Đã hoàn tiền qua VNPAY",
  REFUND_PENDING: "Đang xử lý hoàn tiền",
  REFUND_FAILED: "Hoàn tiền chưa thành công",
  BLOCKED_BY_PROVIDER: "Chờ cấu hình nhà cung cấp",
  LOCKED: "Cọc đang giữ",
  RETURNED: "Cọc đã hoàn vào ví",
  APPLIED: "Cọc đã khấu trừ",
  FORFEITED: "Cọc bị tịch thu",
  REQUESTED: "Chờ kho Torii nhận",
  VERIFIED: "Đã xác minh",
  VERIFIED_IN_VAULT: "Đã lưu kho bảo an",
  SUBMITTED: "Chờ thẩm định",
  PROPOSAL_PENDING: "Chờ phản hồi đề xuất",
  READY_TO_SCHEDULE: "Sẵn sàng lập lịch",
  ACCEPTED: "Đã chấp thuận",
  ONLINE: "Ký gửi Trực tuyến",
  PREMIUM: "Ký gửi Lưu kho",
  HOLDING_7_DAYS: "Tạm giữ bảo vệ 7 ngày",
  PENDING_APPROVAL: "Chờ duyệt giải ngân",
  DISPUTE_LOCKED: "Tạm khóa do khiếu nại",
  PENDING_FEE_POLICY: "Chờ áp biểu phí",
  PENDING_POLICY: "Chờ áp biểu phí",
  FEE_PAID: "Đã nộp phí dịch vụ",
  BLOCKED_BY_POLICY: "Tạm giữ theo chính sách",
  READY_FOR_RECONCILIATION: "Chờ đối soát COD",
  SETTLEMENT_APPROVED: "Đã duyệt đối soát",
  KYC_REVIEW: "Thẩm định danh tính",
  PRODUCT_REVIEW: "Kiểm duyệt sản phẩm",
  CONSIGNMENT_REVIEW: "Thẩm định ký gửi",
  AUCTION_APPROVAL: "Phê duyệt đấu giá",
  AUCTION_SUPERVISION: "Giám sát đấu giá",
  SHIPMENT_HANDOVER: "Xuất kho & bàn giao",
  WAREHOUSE_RECEIVING: "Kiểm định nhập kho",
  WAREHOUSE_RETURN_INSPECTION: "Kiểm định hàng hoàn",
  RETURN_REVIEW: "Xử lý khiếu nại đổi trả",
  PAYMENT_RECONCILIATION: "Đối soát thanh toán",
  PAYOUT_APPROVAL: "Phê duyệt giải ngân",
  TRANSIT_DAMAGE: "Hư hại khi vận chuyển",
  DEFECTIVE: "Lỗi kỹ thuật / hư hỏng",
  MISDESCRIPTION: "Sai khác mô tả",
  MISSING_ACCESSORIES: "Thiếu phụ kiện",
  BUYER_REFUSED: "Khách từ chối nhận hàng",
  RETURNED_TO_SENDER: "Hoàn hàng về người gửi",
  LOST_IN_TRANSIT: "Thất lạc khi vận chuyển",
  CARRIER_FAILED: "Sự cố hãng vận chuyển",
  PROVIDER: "Lỗi đối tác / cổng thanh toán",
  SYSTEM: "Lỗi hệ thống Torii",
  UNRESOLVED: "Chưa đủ căn cứ kết luận",
  TOPUP: "Nạp tiền vào ví",
  DEPOSIT_LOCK: "Tạm khóa tiền cọc",
  DEPOSIT_RELEASE: "Hoàn trả tiền cọc",
  DEPOSIT_RETURN: "Hoàn cọc vào ví",
  DEPOSIT_APPLY: "Khấu trừ tiền cọc",
  DEPOSIT_APPLIED: "Khấu trừ cọc",
  DEPOSIT_FORFEIT: "Tịch thu tiền cọc",
  SETTLEMENT: "Giải ngân doanh thu",
  DEFAULT_COMPENSATION: "Phân bổ cọc vi phạm",
  ORDER_CREATED: "Khởi tạo đơn hàng",
  PAYMENT_ATTEMPT: "Thực hiện thanh toán",
  ORDER_AUTO_CONFIRMED: "Hệ thống tự động xác nhận (30 phút)",
  ORDER_CONFIRMED: "Người bán đã xác nhận đơn",
  ORDER_REJECTED: "Người bán từ chối đơn",
  SHIPPING_UPDATED: "Cập nhật trạng thái vận chuyển GHN",
  SLA_WARNING_48H: "Cảnh báo mốc bàn giao 48 giờ",
  SLA_BREACH_72H: "Quá hạn bàn giao 72 giờ",
  ORDER_SETTLED: "Đã hoàn tất giải ngân đơn hàng",
  CANCEL_REQUESTED: "Người mua gửi yêu cầu hủy",
  CANCEL_REVIEWED: "Đã xử lý yêu cầu hủy đơn",
  RETURN_REQUESTED: "Người mua gửi yêu cầu trả hàng",
  RETURN_REVIEWED: "CSKH đã duyệt yêu cầu trả hàng",
  RETURN_SENT: "Người mua đã gửi kiện hàng trả",
  RETURN_RECEIVED: "Đã xác nhận nhận lại hàng trả",
  REFUND_PROCESSED: "Hoàn tất ghi nhận hoàn tiền",
};
export const text = (s: string) => labels[s] ?? s;
export function Badge({ value }: { value: string }) {
  return (
    <span
      className={`badge ${["LIVE", "APPROVED", "PAID", "CONFIRMED", "COMPLETED", "SETTLED", "VERIFIED"].includes(value) ? "green" : ["FAILED", "CANCELLED", "REJECTED", "EXPIRED", "FORFEITED", "DELIVERY_FAILED", "DEFAULTED"].includes(value) ? "red" : ""}`}
    >
      {text(value)}
    </span>
  );
}
export function PageHead({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="page-head">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="muted">{description}</p>}
      </div>
      {action}
    </header>
  );
}
export function Empty({
  title,
  description,
  to,
  label,
}: {
  title: string;
  description?: string;
  to?: string;
  label?: string;
}) {
  return (
    <div className="empty">
      <PackageOpen size={38} strokeWidth={1} />
      <h3>{title}</h3>
      <p>{description}</p>
      {to && (
        <Link className="button" to={to}>
          {label ?? "Khám phá ngay"} <ArrowUpRight size={16} />
        </Link>
      )}
    </div>
  );
}
export function Countdown({ end, clockOffset = 0 }: { end: number; clockOffset?: number }) {
  const { now } = useLab();
  const d = Math.max(0, Math.ceil((end - now - clockOffset) / 1000));
  return (
    <span className="mono">
      {Math.floor(d / 86400) > 0 ? `${Math.floor(d / 86400)}n ` : ""}
      {String(Math.floor(d / 3600) % 24).padStart(2, "0")}:
      {String(Math.floor(d / 60) % 60).padStart(2, "0")}:
      {String(d % 60).padStart(2, "0")}
    </span>
  );
}
export function ProductCard({ p, a }: { p: Product; a?: Auction }) {
  const { now } = useLab();
  const closing = a?.status === "LIVE" && a.ends <= now;
  return (
    <Link
      className="product-card"
      to={a ? `/auctions/${a.id}` : `/products/${p.id}`}
    >
      <div className="product-art">
        <ProductImage key={p.image} src={p.image} alt={p.name} />
        <span className="art-tag">
          {a ? (
            <>
              <i className="live-dot" />
              {closing ? "Chờ chốt phiên" : text(a.status)}
            </>
          ) : (
            p.category
          )}
        </span>
        <span className="round-arrow">
          <ArrowUpRight size={20} />
        </span>
      </div>
      <div className="card-copy">
        {a && (
          <div className="art-timer art-timer-inline">
            {!closing && (a.status === "SCHEDULED" || a.status === "LIVE") ? (
              <>
                <span>{a.status === "SCHEDULED" ? "MỞ SAU" : "KẾT THÚC SAU"}</span>
                <Countdown end={a.status === "SCHEDULED" ? a.opens : a.ends} />
              </>
            ) : (
              <span>{closing ? "CHỜ CHỐT PHIÊN" : text(a.status).toUpperCase()}</span>
            )}
          </div>
        )}
        <p className="eyebrow">
          {p.category} <span>· {a ? "ĐẤU GIÁ" : "ĐÃ KIỂM DUYỆT"}</span>
        </p>
        <h3>{p.name}</h3>
        <div className="price-row">
          <div>
            <small>{a ? "Giá hiện tại" : "Giá bán"}</small>
            <strong>
              {money(a ? auctionPrice(a) : p.price)}
            </strong>
          </div>
          <small>
            {a
              ? `${a.totalBids ?? a.bids.length} lượt đặt giá`
              : `Còn ${available(p)} sản phẩm`}
          </small>
        </div>
      </div>
    </Link>
  );
}
export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useModalLifecycle(ref, true, onClose);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="dialog-head">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="icon-button" aria-label="Đóng" onClick={onClose}>
          ×
        </button>
      </div>
      <div className="dialog-body">{children}</div>
    </dialog>
  );
}
export function SectionHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div style={{ marginBottom: "1.5rem" }}>
      <h1 style={{ fontSize: "1.75rem", fontWeight: 700, color: "var(--washi-ink, #1B1C1A)", margin: "0 0 0.5rem" }}>
        {title}
      </h1>
      {subtitle && (
        <p style={{ fontSize: "0.875rem", color: "var(--washi-ink-secondary, #59413E)", margin: 0 }}>
          {subtitle}
        </p>
      )}
    </div>
  );
}

export const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024; // 2MB standard limit (Torii v0.6)
export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/tiff",
];

export async function hasValidImageMagicBytes(file: File): Promise<boolean> {
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (header.length >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) {
    return true; // JPEG
  }
  if (header.length >= 8 && header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47) {
    return true; // PNG
  }
  if (
    header.length >= 12 &&
    header[0] === 0x52 && header[1] === 0x49 && header[2] === 0x46 && header[3] === 0x46 &&
    header[8] === 0x57 && header[9] === 0x45 && header[10] === 0x42 && header[11] === 0x50
  ) {
    return true; // WEBP
  }
  return false;
}

export async function readImage(file: File): Promise<string> {
  if (!file) throw new Error("Chưa chọn tập tin ảnh.");
  if (!ALLOWED_IMAGE_TYPES.slice(0, 3).includes(file.type)) {
    throw new Error(
      `Định dạng tệp "${file.name}" không hợp lệ. Chỉ chấp nhận JPG/JPEG, PNG hoặc WebP.`,
    );
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    throw new Error(
      `Dung lượng ảnh "${file.name}" (${sizeMb} MB) vượt quá giới hạn tối đa 2 MB cho phép.`,
    );
  }
  const validMagic = await hasValidImageMagicBytes(file);
  if (!validMagic) {
    throw new Error(
      `Nội dung tệp "${file.name}" không đúng định dạng ảnh JPG, PNG hoặc WebP hợp lệ.`,
    );
  }
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () =>
      reject(new Error(`Không thể đọc tệp ảnh "${file.name}".`));
    r.readAsDataURL(file);
  });
}
