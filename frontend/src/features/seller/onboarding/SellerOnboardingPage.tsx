import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  UserCheck,
  Mail,
  ArrowLeft,
  UploadCloud,
  HelpCircle,
  Sparkles,
} from "lucide-react";
import { useUser } from "../../../lab/store";
import { MOCK_MODE } from "../../../lab/services/labService";
import { kycApi } from "../../../services/api/kycApi";
import type { IdentityProfileDTO, IdentitySubmitRequestDTO } from "../../../services/api/kycApi";

export function SellerOnboardingPage() {
  const user = useUser();
  const [profile, setProfile] = useState<IdentityProfileDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form states
  const [fullName, setFullName] = useState("");
  const [address, setAddress] = useState("");
  const [documentType, setDocumentType] = useState<"CCCD" | "PASSPORT">("CCCD");
  const [documentNumber, setDocumentNumber] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");

  const fetchKycProfile = async () => {
    if (MOCK_MODE) {
      setProfile(null);
      setErrorMsg(null);
      if (user?.name) {
        setFullName(user.name);
      }
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setErrorMsg(null);
      const res = await kycApi.getMyIdentity();
      if (res.data) {
        setProfile(res.data);
        setFullName(res.data.fullName || "");
        setAddress(res.data.address || "");
        setDocumentType(res.data.documentType === "PASSPORT" ? "PASSPORT" : "CCCD");
        setDocumentNumber(res.data.documentNumber || "");
        setEvidenceUrl(res.data.evidenceUrl || "");
      } else {
        setProfile(null);
        if (user?.name) {
          setFullName(user.name);
        }
      }
    } catch (err) {
      console.warn("Could not load KYC profile:", err);
      // Not failing hard if profile does not exist
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKycProfile();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!fullName.trim()) {
      setErrorMsg("Vui lòng nhập họ và tên đúng theo giấy tờ tùy thân.");
      return;
    }
    if (!address.trim()) {
      setErrorMsg("Vui lòng nhập địa chỉ cư trú hoặc cơ sở kinh doanh.");
      return;
    }
    if (!documentNumber.trim()) {
      setErrorMsg("Vui lòng nhập số căn cước công dân hoặc hộ chiếu.");
      return;
    }
    if (!evidenceUrl.trim()) {
      setErrorMsg("Vui lòng cung cấp đường dẫn ảnh chụp giấy tờ xác thực.");
      return;
    }

    const payload: IdentitySubmitRequestDTO = {
      fullName: fullName.trim(),
      address: address.trim(),
      documentType,
      documentNumber: documentNumber.trim(),
      evidenceUrl: evidenceUrl.trim(),
    };

    setSubmitting(true);
    try {
      const res = await kycApi.submitIdentity(payload);
      setSuccessMsg(res.message || "Hồ sơ xác thực danh tính đã được gửi thành công!");
      if (res.data) {
        setProfile(res.data);
      } else {
        await fetchKycProfile();
      }
    } catch (err) {
      setErrorMsg((err instanceof Error ? err.message : "") || "Không thể nộp hồ sơ KYC. Vui lòng kiểm tra lại thông tin.");
    } finally {
      setSubmitting(false);
    }
  };

  const status = profile?.status || user?.identityStatus || user?.identity || "NONE";
  const isVerified = status === "VERIFIED";
  const isPending = status === "PENDING";
  const isRejected = status === "REJECTED";
  const isNone = status === "NONE" || !profile;

  return (
    <main
      className="container section"
      style={{
        maxWidth: "960px",
        margin: "0 auto",
        padding: "32px 20px 80px",
        display: "flex",
        flexDirection: "column",
        gap: "28px",
      }}
    >
      {/* Header Bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px", flexWrap: "wrap" }}>
        <div>
          <Link
            to="/seller"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "0.85rem",
              color: "var(--washi-ink-secondary)",
              textDecoration: "none",
              marginBottom: "8px",
            }}
          >
            <ArrowLeft size={14} /> Quay lại Không gian Người bán
          </Link>
          <h1
            style={{
              margin: 0,
              fontSize: "1.75rem",
              fontWeight: 700,
              color: "var(--washi-ink)",
              letterSpacing: "-0.02em",
            }}
          >
            Xác thực danh tính Người bán (Seller KYC)
          </h1>
          <p style={{ margin: "6px 0 0", fontSize: "0.95rem", color: "var(--washi-ink-secondary)" }}>
            Bắt buộc hoàn thành xác thực danh tính (KYC CCCD/Hộ chiếu) để tham gia ký gửi đấu giá và mở khóa hạn mức thanh toán.
          </p>
        </div>

        {/* Status Pill */}
        <div>
          {isVerified && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 16px",
                background: "var(--washi-emerald-soft)",
                border: "1px solid var(--color-accent-emerald, var(--washi-emerald))",
                borderRadius: "20px",
                color: "var(--washi-emerald)",
                fontWeight: 600,
                fontSize: "0.85rem",
              }}
            >
              <CheckCircle2 size={16} /> DANH TÍNH ĐÃ XÁC THỰC
            </span>
          )}
          {isPending && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 16px",
                background: "var(--washi-gold-soft)",
                border: "1px solid var(--washi-gold)",
                borderRadius: "20px",
                color: "var(--washi-gold)",
                fontWeight: 600,
                fontSize: "0.85rem",
              }}
            >
              <Clock size={16} /> ĐANG CHỜ DUYỆT HỒ SƠ
            </span>
          )}
          {isRejected && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 16px",
                background: "var(--washi-vermilion-soft)",
                border: "1px solid var(--washi-vermilion)",
                borderRadius: "20px",
                color: "var(--washi-vermilion)",
                fontWeight: 600,
                fontSize: "0.85rem",
              }}
            >
              <XCircle size={16} /> HỒ SƠ BỊ TỪ CHỐI
            </span>
          )}
          {isNone && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 16px",
                background: "rgba(148, 163, 184, 0.1)",
                border: "1px solid var(--washi-border)",
                borderRadius: "20px",
                color: "var(--washi-ink)",
                fontWeight: 600,
                fontSize: "0.85rem",
              }}
            >
              <AlertTriangle size={16} /> CHƯA NỘP HỒ SƠ KYC
            </span>
          )}
        </div>
      </div>

      {/* Account Status Card */}
      <section
        style={{
          background: "var(--washi-card)",
          border: "1px solid var(--washi-border)",
          borderRadius: "12px",
          padding: "20px 24px",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "16px",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--washi-ink-secondary)", fontSize: "0.8rem", marginBottom: "4px" }}>
            <UserCheck size={15} /> TÀI KHOẢN KINH DOANH
          </div>
          <strong style={{ fontSize: "1.1rem", color: "var(--washi-ink)" }}>{user?.name || "Người bán Torii"}</strong>
          <div style={{ fontSize: "0.8rem", color: "var(--washi-ink-muted)", marginTop: "2px" }}>ID: {user?.id || "N/A"}</div>
        </div>

        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--washi-ink-secondary)", fontSize: "0.8rem", marginBottom: "4px" }}>
            <Mail size={15} /> XÁC THỰC EMAIL
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            {user?.verified !== false ? (
              <span style={{ color: "var(--washi-emerald)", fontWeight: 600, fontSize: "0.95rem" }}>
                ✓ Đã xác thực ({user?.email})
              </span>
            ) : (
              <span style={{ color: "var(--washi-gold)", fontWeight: 600, fontSize: "0.95rem" }}>
                ⚠ Chưa xác thực ({user?.email})
              </span>
            )}
          </div>
        </div>

        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--washi-ink-secondary)", fontSize: "0.8rem", marginBottom: "4px" }}>
            <ShieldCheck size={15} /> ĐIỂM UY TÍN BÁN HÀNG
          </div>
          <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--washi-gold)", fontVariantNumeric: "tabular-nums" }}>
            {user?.sellerScore || 100} / 100
          </div>
          <div style={{ fontSize: "0.75rem", color: "var(--washi-ink-muted)" }}>Tiêu chuẩn ký gửi: ≥ 80 điểm</div>
        </div>
      </section>

      {/* Rejection Notification if any */}
      {isRejected && profile?.rejectionReason && (
        <div
          role="alert"
          style={{
            padding: "16px 20px",
            background: "var(--washi-vermilion-soft)",
            border: "1px solid var(--washi-vermilion)",
            borderRadius: "8px",
            display: "flex",
            alignItems: "flex-start",
            gap: "14px",
          }}
        >
          <XCircle size={22} style={{ color: "var(--washi-vermilion)", flexShrink: 0, marginTop: "2px" }} />
          <div>
            <strong style={{ color: "var(--washi-ink)", display: "block", marginBottom: "4px" }}>
              Hồ sơ định danh bị từ chối phê duyệt
            </strong>
            <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--washi-vermilion)", lineHeight: 1.5 }}>
              <strong>Lý do từ chối:</strong> {profile.rejectionReason}
            </p>
            <p style={{ margin: "6px 0 0", fontSize: "0.85rem", color: "var(--washi-ink)" }}>
              Vui lòng điều chỉnh thông tin hoặc bổ sung ảnh bằng chứng hợp lệ bên dưới và gửi lại để thẩm định viên xét duyệt lại.
            </p>
          </div>
        </div>
      )}

      {/* Verified Notification if verified */}
      {isVerified && (
        <div
          style={{
            padding: "20px 24px",
            background: "var(--washi-emerald-soft)",
            border: "1px solid var(--color-accent-emerald, var(--washi-emerald))",
            borderRadius: "12px",
            display: "flex",
            alignItems: "flex-start",
            gap: "16px",
          }}
        >
          <CheckCircle2 size={24} style={{ color: "var(--washi-emerald)", flexShrink: 0, marginTop: "2px" }} />
          <div>
            <strong style={{ color: "var(--washi-ink)", fontSize: "1.05rem", display: "block", marginBottom: "6px" }}>
              Chúc mừng! Tài khoản Người bán của bạn đã được xác thực toàn diện
            </strong>
            <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--washi-emerald)", lineHeight: 1.6 }}>
              Hồ sơ CCCD/Hộ chiếu ({profile?.documentType} - {profile?.documentNumber}) đã được nhân viên kiểm duyệt chứng thực thành công. Bạn có đầy đủ quyền hạn mở kho hàng, nộp hồ sơ ký gửi đấu giá Online & Premium và nhận thanh toán giải ngân.
            </p>
            <div style={{ marginTop: "16px" }}>
              <Link
                to="/seller"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "9px 18px",
                  background: "var(--washi-emerald)",
                  borderRadius: "6px",
                  color: "#ffffff",
                  fontWeight: 600,
                  fontSize: "0.85rem",
                  textDecoration: "none",
                }}
              >
                Vào Không gian bán hàng ngay
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Pending Notification if pending */}
      {isPending && (
        <div
          style={{
            padding: "20px 24px",
            background: "var(--washi-gold-soft)",
            border: "1px solid var(--washi-gold)",
            borderRadius: "12px",
            display: "flex",
            alignItems: "flex-start",
            gap: "16px",
          }}
        >
          <Clock size={24} style={{ color: "var(--washi-gold)", flexShrink: 0, marginTop: "2px" }} />
          <div>
            <strong style={{ color: "var(--washi-ink)", fontSize: "1.05rem", display: "block", marginBottom: "6px" }}>
              Hồ sơ đang trong hàng đợi thẩm định của chuyên viên Torii
            </strong>
            <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--washi-gold)", lineHeight: 1.6 }}>
              Hồ sơ nộp ngày {profile?.submittedAt ? new Date(profile.submittedAt).toLocaleString("vi-VN") : "gần đây"} đang được kiểm tra bởi bộ phận chuyên môn Review Staff. Thời gian xét duyệt tiêu chuẩn trong vòng 24 giờ làm việc.
            </p>
            <p style={{ margin: "8px 0 0", fontSize: "0.85rem", color: "var(--washi-ink-secondary)" }}>
              Nếu cần cập nhật lại thông tin đã gửi, bạn có thể chỉnh sửa biểu mẫu bên dưới và nộp lại.
            </p>
          </div>
        </div>
      )}

      {/* KYC Submission Form */}
      <section
        style={{
          background: "var(--washi-card)",
          border: "1px solid var(--washi-border)",
          borderRadius: "12px",
          padding: "28px 32px",
        }}
      >
        <div style={{ marginBottom: "24px" }}>
          <h2 style={{ margin: 0, fontSize: "1.2rem", color: "var(--washi-ink)", display: "flex", alignItems: "center", gap: "10px" }}>
            <FileText size={20} color="var(--washi-vermilion)" />
            {isVerified ? "Thông tin hồ sơ danh tính đã lưu" : "Thông tin hồ sơ định danh cá nhân"}
          </h2>
          <p style={{ margin: "6px 0 0", fontSize: "0.85rem", color: "var(--washi-ink-secondary)" }}>
            Thông tin định danh được mã hóa và bảo mật tuân thủ tiêu chuẩn an toàn dữ liệu cá nhân của sàn Torii.
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            style={{
              padding: "12px 16px",
              background: "var(--washi-vermilion-soft)",
              border: "1px solid var(--washi-vermilion)",
              borderRadius: "6px",
              color: "var(--washi-vermilion)",
              fontSize: "0.9rem",
              marginBottom: "20px",
            }}
          >
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            style={{
              padding: "12px 16px",
              background: "var(--washi-emerald-soft)",
              border: "1px solid var(--color-accent-emerald, var(--washi-emerald))",
              borderRadius: "6px",
              color: "var(--washi-emerald)",
              fontSize: "0.9rem",
              marginBottom: "20px",
            }}
          >
            {successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Full Name */}
          <div>
            <label
              htmlFor="fullName"
              style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "var(--washi-ink)", marginBottom: "6px" }}
            >
              Họ và tên trên giấy tờ tùy thân <span style={{ color: "var(--washi-vermilion)" }}>*</span>
            </label>
            <input
              id="fullName"
              type="text"
              required
              disabled={isVerified || isPending}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="VD: NGUYEN VAN A"
              style={{
                width: "100%",
                padding: "11px 14px",
                background: isVerified ? "var(--washi-warm)" : "var(--washi-warm)",
                border: "1px solid var(--washi-border)",
                borderRadius: "6px",
                color: "var(--washi-ink)",
                fontSize: "0.95rem",
                boxSizing: "border-box",
              }}
            />
          </div>

          {/* Document Type & Number Row */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))", gap: "16px" }}>
            <div>
              <label
                htmlFor="documentType"
                style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "var(--washi-ink)", marginBottom: "6px" }}
              >
                Loại giấy tờ <span style={{ color: "var(--washi-vermilion)" }}>*</span>
              </label>
              <select
                id="documentType"
                disabled={isVerified || isPending}
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value === "PASSPORT" ? "PASSPORT" : "CCCD")}
                style={{
                  width: "100%",
                  padding: "11px 14px",
                  background: isVerified ? "var(--washi-warm)" : "var(--washi-warm)",
                  border: "1px solid var(--washi-border)",
                  borderRadius: "6px",
                  color: "var(--washi-ink)",
                  fontSize: "0.95rem",
                  boxSizing: "border-box",
                }}
              >
                <option value="CCCD">CCCD / Căn cước</option>
                <option value="PASSPORT">Hộ chiếu (Passport)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="documentNumber"
                style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "var(--washi-ink)", marginBottom: "6px" }}
              >
                Số CCCD / Hộ chiếu <span style={{ color: "var(--washi-vermilion)" }}>*</span>
              </label>
              <input
                id="documentNumber"
                type="text"
                required
                disabled={isVerified || isPending}
                value={documentNumber}
                onChange={(e) => setDocumentNumber(e.target.value)}
                placeholder="VD: 079090001234"
                style={{
                  width: "100%",
                  padding: "11px 14px",
                  background: isVerified ? "var(--washi-warm)" : "var(--washi-warm)",
                  border: "1px solid var(--washi-border)",
                  borderRadius: "6px",
                  color: "var(--washi-ink)",
                  fontSize: "0.95rem",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          {/* Registered Address */}
          <div>
            <label
              htmlFor="address"
              style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "var(--washi-ink)", marginBottom: "6px" }}
            >
              Địa chỉ thường trú / Trụ sở kho hàng <span style={{ color: "var(--washi-vermilion)" }}>*</span>
            </label>
            <input
              id="address"
              type="text"
              required
              disabled={isVerified || isPending}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="VD: 123 Đường Lê Duẩn, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh"
              style={{
                width: "100%",
                padding: "11px 14px",
                background: isVerified ? "var(--washi-warm)" : "var(--washi-warm)",
                border: "1px solid var(--washi-border)",
                borderRadius: "6px",
                color: "var(--washi-ink)",
                fontSize: "0.95rem",
                boxSizing: "border-box",
              }}
            />
          </div>

          {/* Evidence URL */}
          <div>
            <label
              htmlFor="evidenceUrl"
              style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "var(--washi-ink)", marginBottom: "6px" }}
            >
              Đường dẫn hình ảnh giấy tờ xác thực (URL 2 mặt CCCD / Ảnh chụp hộ chiếu) <span style={{ color: "var(--washi-vermilion)" }}>*</span>
            </label>
            <div style={{ display: "flex", gap: "8px" }}>
              <input
                id="evidenceUrl"
                type="url"
                required
                disabled={isVerified || isPending}
                value={evidenceUrl}
                onChange={(e) => setEvidenceUrl(e.target.value)}
                placeholder="https://"
                style={{
                  flex: 1,
                  padding: "11px 14px",
                  background: isVerified ? "var(--washi-warm)" : "var(--washi-warm)",
                  border: "1px solid var(--washi-border)",
                  borderRadius: "6px",
                  color: "var(--washi-ink)",
                  fontSize: "0.95rem",
                  boxSizing: "border-box",
                }}
              />
              {MOCK_MODE && !isVerified && (
                <button
                  type="button"
                  onClick={() => setEvidenceUrl("https://example.invalid/torii-test/kyc")}
                  style={{
                    padding: "11px 16px",
                    background: "var(--washi-warm)",
                    border: "1px solid var(--washi-border)",
                    borderRadius: "6px",
                    color: "var(--washi-ink)",
                    fontSize: "0.85rem",
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                  title="Điền link mẫu cho môi trường mô phỏng"
                >
                  <Sparkles size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: "4px" }} /> Link mẫu
                </button>
              )}
            </div>
            <p style={{ margin: "6px 0 0", fontSize: "0.8rem", color: "var(--washi-ink-muted)" }}>
              Cung cấp URL ảnh chụp rõ nét, không bị lóa sáng, không cắt góc và còn hiệu lực pháp lý.
            </p>
          </div>

          {/* Action Row */}
          {!isVerified && !isPending && (
            <div style={{ marginTop: "12px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
              <span style={{ fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>
                Bằng việc nộp hồ sơ, bạn xác nhận mọi thông tin cung cấp là chính xác và chịu trách nhiệm pháp lý.
              </span>
              <button
                type="submit"
                disabled={submitting || loading}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "12px 24px",
                  background: submitting ? "var(--washi-ink-muted)" : "var(--washi-vermilion)",
                  border: "none",
                  borderRadius: "6px",
                  color: "#fff",
                  fontWeight: 600,
                  fontSize: "0.95rem",
                  cursor: submitting ? "not-allowed" : "pointer",
                  transition: "opacity 0.2s",
                }}
              >
                <UploadCloud size={18} />
                {submitting ? "Đang gửi hồ sơ…" : isRejected ? "Gửi lại hồ sơ thẩm định" : "Nộp hồ sơ KYC ngay"}
              </button>
            </div>
          )}
        </form>
      </section>

      {/* Rules Notice */}
      <section
        style={{
          background: "var(--washi-warm)",
          border: "1px dashed var(--washi-border)",
          borderRadius: "8px",
          padding: "16px 20px",
          display: "flex",
          gap: "12px",
          alignItems: "flex-start",
        }}
      >
        <HelpCircle size={18} color="var(--washi-ink-secondary)" style={{ flexShrink: 0, marginTop: "2px" }} />
        <div style={{ fontSize: "0.85rem", color: "var(--washi-ink-secondary)", lineHeight: 1.6 }}>
          <strong>Lưu ý về định danh & quyền bán hàng:</strong>
          <br />• <strong>Tách biệt vai trò tài khoản:</strong> Việc xác thực danh tính Người bán không chuyển đổi tài khoản thành Người mua. Tài khoản Người bán không có quyền mua hàng hoặc tham gia đặt giá trên sàn.
          <br />• <strong>Điều kiện mở bán & ký gửi:</strong> Hồ sơ ký gửi đấu giá chỉ được phê duyệt mở phiên sau khi tài khoản Người bán đã hoàn tất xác minh danh tính.
        </div>
      </section>
    </main>
  );
}

export default SellerOnboardingPage;
