import { paginate } from "../../shared/presentation/pagination";
import { PageNavigation } from "../../shared/ui/PageNavigation";
import { TableScroll } from "../../shared/ui/TableScroll";
import { PolicyWorkspace } from "./PolicyWorkspace";
import { AdminWarehouseConfigPanel } from "./AdminWarehouseConfigPanel";
import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  ChevronDown,
  ChevronUp,
  Users,
  Package,
  ClipboardCheck,
  Shield,
  FileText,
  Activity,
  RefreshCw,
  UserCircle2,
  ArrowUpRight,
} from "lucide-react";
import { useLab, useUser } from "../../lab/store";
import { Badge, Modal } from "../../lab/ui";
import { mapStaffGroupLabel } from "../../shared/presentation/statusMapper";
import { MOCK_MODE } from "../../lab/services/labService";
import {
  profileApi,
  type FullUserProfileDTO,
  type AdminAuditLogDTO,
} from "../../services/api/profileApi";
import { sprintBApi, type CategoryDTO } from "../../services/api/sprintBApi";
import { orderApi, type ProviderStatusDTO } from "../../services/api/orderApi";

const ALL_STAFF_GROUPS = ["REVIEW", "AUCTION", "OPERATIONS", "SUPPORT", "FINANCE"] as const;
const COMMON_PERMISSION_CODES = [
  "PRODUCT_REVIEW_APPROVE",
  "PRODUCT_REVIEW_REJECT",
  "KYC_REVIEW",
  "CONSIGNMENT_APPRAISE",
  "AUCTION_SCHEDULE",
  "AUCTION_CANCEL",
  "PREMIUM_CONTENT_EDIT",
  "WAREHOUSE_RECEIVE",
  "WAREHOUSE_INSPECT",
  "WAREHOUSE_ALLOCATE",
  "WAREHOUSE_MOVE",
  "WAREHOUSE_RECONCILE",
  "WAREHOUSE_OUTBOUND",
  "SHIPMENT_CREATE",
  "RETURN_REVIEW",
  "ORDER_REFUND_EXECUTE",
  "PAYOUT_APPROVE",
  "PAYMENT_RECONCILE",
];

type AdminTab = "users" | "categories" | "warehouse" | "policies" | "audit" | "providers";

export function AdminWorkspace() {
  const { notify } = useLab();
  const u = useUser()!;

  const [tab, setTab] = useState<AdminTab>("users");
  const [users, setUsers] = useState<FullUserProfileDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogDTO[]>([]);
  const [providerStatus, setProviderStatus] = useState<ProviderStatusDTO | null>(null);
  const [loading, setLoading] = useState<boolean>(!MOCK_MODE);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [userPage, setUserPage] = useState(1);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const USERS_PAGE_SIZE = 15;

  // Category creation
  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");

  // Staff RBAC Modal
  const [rbacTarget, setRbacTarget] = useState<FullUserProfileDTO | null>(null);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [effectivePermissions, setEffectivePermissions] = useState<string[]>([]);
  const [permCodeInput, setPermCodeInput] = useState(COMMON_PERMISSION_CODES[0]);

  const loadAdminData = useCallback(async () => {
    if (MOCK_MODE) return;
    setLoading(true);
    try {
      const [usrRes, catRes, logRes, provRes] = await Promise.allSettled([
        profileApi.adminGetAllUsers(),
        sprintBApi.adminGetCategories(),
        profileApi.adminGetAuditLogs(),
        orderApi.getProviderStatus(),
      ]);

      if (usrRes.status === "fulfilled") setUsers(usrRes.value);
      if (catRes.status === "fulfilled") setCategories(catRes.value);
      if (logRes.status === "fulfilled") setAuditLogs(logRes.value);
      if (provRes.status === "fulfilled") setProviderStatus(provRes.value.data ?? null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const handleToggleActive = async (target: FullUserProfileDTO) => {
    setWorkingId(target.id);
    try {
      await profileApi.adminSetUserActive(target.id, !target.active);
      notify(
        !target.active
          ? `Đã kích hoạt lại tài khoản ${target.email}.`
          : `Đã tạm khóa tài khoản ${target.email}.`,
      );
      await loadAdminData();
    } catch (err) {
      notify((err instanceof Error ? err.message : "") || "Không thể thay đổi trạng thái tài khoản.");
    } finally {
      setWorkingId(null);
    }
  };

  const openRbacModal = async (target: FullUserProfileDTO) => {
    setRbacTarget(target);
    setSelectedGroups(target.staffGroups || []);
    setEffectivePermissions([]);
    try {
      const access = await profileApi.adminGetStaffAccess(target.id);
      setSelectedGroups(access.staffGroups || []);
      setEffectivePermissions(access.permissions || []);
    } catch (err) {
      notify((err instanceof Error ? err.message : "") || "Không thể tải quyền hiện tại của nhân viên.");
    }
  };

  const handleSaveStaffGroups = async () => {
    if (!rbacTarget) return;
    setWorkingId(rbacTarget.id);
    try {
      const access = await profileApi.adminUpdateStaffGroups(rbacTarget.id, selectedGroups);
      setSelectedGroups(access.staffGroups || []);
      setEffectivePermissions(access.permissions || []);
      notify(`Đã cập nhật nhóm nghiệp vụ cho ${rbacTarget.email}.`);
      await loadAdminData();
    } catch (err) {
      notify((err instanceof Error ? err.message : "") || "Không thể lưu nhóm chuyên môn.");
    } finally {
      setWorkingId(null);
    }
  };

  const handleTogglePermissionOverride = async (permissionCode: string, granted: boolean) => {
    if (!rbacTarget) return;
    setWorkingId(rbacTarget.id);
    try {
      const access = await profileApi.adminUpdateStaffPermission(rbacTarget.id, permissionCode, granted);
      setSelectedGroups(access.staffGroups || []);
      setEffectivePermissions(access.permissions || []);
      notify(granted ? `Đã cấp bổ sung quyền ${permissionCode}.` : `Đã thu hồi quyền ${permissionCode}.`);
    } catch (err) {
      notify((err instanceof Error ? err.message : "") || "Không thể cập nhật quyền tác nghiệp.");
    } finally {
      setWorkingId(null);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setWorkingId("new-cat");
    try {
      await sprintBApi.adminCreateCategory({
        name: newCatName.trim(),
        description: newCatDesc.trim() || undefined,
      });
      notify("Đã thêm danh mục mới thành công.");
      setNewCatName("");
      setNewCatDesc("");
      await loadAdminData();
    } catch (err) {
      notify((err instanceof Error ? err.message : "") || "Không thể thêm danh mục mới.");
    } finally {
      setWorkingId(null);
    }
  };

  const handleToggleCategory = async (cat: CategoryDTO) => {
    setWorkingId(cat.id);
    try {
      await sprintBApi.adminToggleCategoryActive(cat.id, !cat.active);
      notify(cat.active ? `Đã tạm ẩn danh mục "${cat.name}".` : `Đã kích hoạt lại danh mục "${cat.name}".`);
      await loadAdminData();
    } catch (err) {
      notify((err instanceof Error ? err.message : "") || "Không thể cập nhật danh mục.");
    } finally {
      setWorkingId(null);
    }
  };

  const filteredUsers = users.filter((item) => {
    const matchesRole = roleFilter === "ALL" || item.role === roleFilter;
    const q = userSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.email.toLowerCase().includes(q);
    return matchesRole && matchesQuery;
  });

  const userPagination = paginate(filteredUsers, userPage, USERS_PAGE_SIZE);

  const navItems: Array<{ id: AdminTab; label: string; count?: number; icon: React.ReactNode }> = [
    { id: "users", label: "Tài khoản & RBAC", count: users.length, icon: <Users size={16} aria-hidden="true" /> },
    { id: "categories", label: "Danh mục sản phẩm", count: categories.length, icon: <Package size={16} aria-hidden="true" /> },
    { id: "warehouse", label: "Quản lý Kho WMS", icon: <Shield size={16} aria-hidden="true" /> },
    { id: "policies", label: "Chính sách & Quy chế", icon: <FileText size={16} aria-hidden="true" /> },
    { id: "audit", label: "Nhật ký kiểm toán", count: auditLogs.length, icon: <ClipboardCheck size={16} aria-hidden="true" /> },
    { id: "providers", label: "Trạng thái tích hợp", icon: <Activity size={16} aria-hidden="true" /> },
  ];

  const activeNav = navItems.find((item) => item.id === tab);

  const bannerMeta: Record<AdminTab, { eyebrow: string; title: string; subtitle: string }> = {
    users: {
      eyebrow: "TRUNG TÂM QUẢN TRỊ HỆ THỐNG",
      title: "Quản trị Tài khoản & Phân quyền RBAC",
      subtitle: "Quản lý tài khoản theo nguyên tắc tách biệt vai trò Buyer/Seller và phân công 5 nhóm chuyên môn Staff.",
    },
    categories: {
      eyebrow: "TRUNG TÂM QUẢN TRỊ DANH MỤC",
      title: "Quản lý 15 Danh mục Hàng hóa",
      subtitle: "Cấu hình danh mục sản phẩm chuẩn dùng chung giữa Marketplace, Ký gửi và Khu vực lưu ký kho WMS.",
    },
    warehouse: {
      eyebrow: "QUẢN TRỊ HỆ THỐNG KHO LƯU KÝ (WMS)",
      title: "Quản lý Cấu hình Kho Lưu ký (WMS)",
      subtitle: "Quản trị danh sách kho, phân vùng 15 danh mục sản phẩm, kệ/tầng/ô và sức chứa theo mô hình phân cấp. Thao tác nhập/xuất kho vật lý thuộc thẩm quyền tách biệt của nhóm OPERATIONS.",
    },
    policies: {
      eyebrow: "QUẢN TRỊ CHÍNH SÁCH & QUY CHẾ",
      title: "Văn bản Chính sách & Phiên bản Phát hành",
      subtitle: "Soạn thảo, duyệt phát hành và quản lý lịch sử đồng thuận chính sách của nền tảng Torii.",
    },
    audit: {
      eyebrow: "KIỂM TOÁN QUẢN TRỊ HỆ THỐNG",
      title: "Nhật ký Kiểm toán Quản trị (audit_logs)",
      subtitle: "Theo dõi biến động tài khoản, phân quyền RBAC và danh mục. Nhật ký hoạt động kho vật lý được quản lý riêng tại phân hệ Quản lý Kho WMS.",
    },
    providers: {
      eyebrow: "CHẨN ĐOÁN HẠ TẦNG TÍCH HỢP",
      title: "Trạng thái Nhà cung cấp & Tích hợp",
      subtitle: "Kiểm tra cấu hình cổng thanh toán VNPAY và vận chuyển GHN trong môi trường hiện hành.",
    },
  };
  const currentBanner = bannerMeta[tab];

  return (
    <main className="washi-ops-shell">
      <aside
        className={`washi-ops-sidebar ${mobileNavOpen ? "" : "is-collapsed"}`}
        aria-label="Điều hướng Quản trị viên"
      >
        <button
          type="button"
          className="washi-ops-sidebar-toggle"
          aria-expanded={mobileNavOpen}
          onClick={() => setMobileNavOpen((open) => !open)}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            {activeNav?.icon}
            <span>Quản trị: {activeNav?.label ?? "Hệ thống"}</span>
          </span>
          {mobileNavOpen ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
        </button>

        <div className="washi-ops-sidebar-collapsible" style={{ display: mobileNavOpen ? "flex" : undefined, flexDirection: "column", gap: 14 }}>
        <div>
          <p className="washi-ops-sidebar-title">QUẢN TRỊ HỆ THỐNG TORII</p>
          <p style={{ margin: "6px 0 0", fontSize: 12.5, color: "var(--washi-ink-muted)" }}>
            Quản lý tài khoản, phân quyền Staff, danh mục, chính sách và chẩn đoán kết nối.
          </p>
        </div>

        <nav className="washi-ops-nav" aria-label="Phân hệ quản trị">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setMobileNavOpen(false);
              }}
              aria-current={tab === item.id ? "page" : undefined}
              className={tab === item.id ? "washi-ops-nav-item active" : "washi-ops-nav-item"}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                {item.icon}
                <span>{item.label}</span>
              </span>
              {typeof item.count === "number" ? (
                <span style={{ fontFamily: "var(--font-washi-mono)", fontSize: 11.5 }}>
                  {item.count}
                </span>
              ) : null}
            </button>
          ))}
        </nav>

        <div
          style={{
            paddingTop: 12,
            borderTop: "1px solid var(--washi-border-subtle)",
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          <Link to="/staff" className="washi-btn washi-btn-outline washi-btn-sm" style={{ width: "100%", justifyContent: "center" }}>
            <span>Mở Trung tâm Staff</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
          <Link to="/admin/profile" className="washi-btn washi-btn-ghost washi-btn-sm" style={{ width: "100%", justifyContent: "center" }}>
            <UserCircle2 size={14} aria-hidden="true" />
            <span>Hồ sơ Quản trị viên</span>
          </Link>
        </div>
        </div>
      </aside>

      <div className="washi-ops-main">
        <header className="washi-ops-banner">
          <div>
            <span className="washi-micro-label">{currentBanner.eyebrow}</span>
            <h1>{currentBanner.title}</h1>
            <p>{currentBanner.subtitle}</p>
          </div>
          {tab !== "warehouse" && (
            <button
              type="button"
              onClick={loadAdminData}
              disabled={loading}
              className="washi-btn washi-btn-outline washi-btn-sm"
            >
              <RefreshCw size={14} aria-hidden="true" />
              <span>{loading ? "Đang tải…" : "Làm mới dữ liệu"}</span>
            </button>
          )}
        </header>

        {/* Interactive Drill-Down KPI Strip (hidden on WMS tab so WMS shows warehouse-scoped KPIs) */}
        {tab !== "warehouse" && (
        <div className="washi-kpi-grid" style={{ marginBottom: 0 }}>
          <button
            type="button"
            onClick={() => setTab("users")}
            className="washi-kpi-card"
            style={{
              textAlign: "left",
              cursor: "pointer",
              borderColor: tab === "users" ? "var(--washi-vermilion)" : "var(--washi-border)",
            }}
          >
            <span className="washi-kpi-label">
              <Users size={14} aria-hidden="true" />
              <span>Tài khoản hệ thống</span>
            </span>
            <strong className="washi-kpi-value">{users.length}</strong>
            <span className="washi-kpi-sub">Buyer, Seller, Staff &amp; Admin</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab("users");
              setRoleFilter("STAFF");
            }}
            className="washi-kpi-card"
            style={{ textAlign: "left", cursor: "pointer" }}
          >
            <span className="washi-kpi-label">
              <Shield size={14} aria-hidden="true" />
              <span>Nhân sự Staff</span>
            </span>
            <strong className="washi-kpi-value">
              {users.filter((x) => x.role === "STAFF").length}
            </strong>
            <span className="washi-kpi-sub">5 nhóm chuyên môn RBAC</span>
          </button>

          <button
            type="button"
            onClick={() => setTab("categories")}
            className="washi-kpi-card"
            style={{
              textAlign: "left",
              cursor: "pointer",
              borderColor: tab === "categories" ? "var(--washi-vermilion)" : "var(--washi-border)",
            }}
          >
            <span className="washi-kpi-label">
              <Package size={14} aria-hidden="true" />
              <span>Danh mục hàng hóa</span>
            </span>
            <strong className="washi-kpi-value">{categories.length}</strong>
            <span className="washi-kpi-sub">
              {categories.filter((c) => c.active).length} đang hiển thị
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab("audit")}
            className="washi-kpi-card"
            style={{
              textAlign: "left",
              cursor: "pointer",
              borderColor: tab === "audit" ? "var(--washi-vermilion)" : "var(--washi-border)",
            }}
          >
            <span className="washi-kpi-label">
              <ClipboardCheck size={14} aria-hidden="true" />
              <span>Nhật ký Quản trị</span>
            </span>
            <strong className="washi-kpi-value">{auditLogs.length}</strong>
            <span className="washi-kpi-sub">Tài khoản, RBAC &amp; Danh mục</span>
          </button>
        </div>
        )}

        {/* Warehouse Config Tab */}
        {tab === "warehouse" && <AdminWarehouseConfigPanel categories={categories} notify={notify} />}

        {/* Policies Tab */}
        {tab === "policies" && <PolicyWorkspace />}

        {/* Tab 1: Users & RBAC */}
        {tab === "users" && (
          <section className="washi-ops-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="washi-ops-toolbar">
              <input
                type="search"
                value={userSearch}
                onChange={(e) => {
                  setUserSearch(e.target.value);
                  setUserPage(1);
                }}
                placeholder="Tìm theo tên hoặc email…"
                aria-label="Tìm tài khoản"
                className="washi-input"
                style={{ flex: "1 1 220px", minWidth: 0 }}
              />
              <select
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setUserPage(1);
                }}
                aria-label="Lọc theo vai trò"
                className="washi-select"
                style={{ width: "auto", minWidth: 180 }}
              >
                <option value="ALL">Tất cả vai trò ({users.length})</option>
                <option value="BUYER">Người mua (Buyer)</option>
                <option value="SELLER">Người bán (Seller)</option>
                <option value="STAFF">Nhân sự Staff</option>
                <option value="ADMIN">Quản trị viên</option>
              </select>
            </div>

            <TableScroll className="washi-ops-table-wrap table-wrap" pinActions>
              <table>
                <thead>
                  <tr>
                    <th>Tài khoản</th>
                    <th>Vai trò</th>
                    <th>Nhóm chuyên môn</th>
                    <th>KYC / Trạng thái</th>
                    <th style={{ textAlign: "right" }}>Quản trị</th>
                  </tr>
                </thead>
                <tbody>
                  {userPagination.items
                    .map((target) => (
                    <tr key={target.id}>
                      <td>
                        <strong style={{ display: "block", fontSize: 14 }}>{target.name}</strong>
                        <small style={{ color: "var(--washi-ink-muted)", fontFamily: "var(--font-washi-mono)" }}>
                          {target.email}
                        </small>
                      </td>
                      <td>
                        <Badge value={target.role} />
                      </td>
                      <td>
                        {target.role === "STAFF" ? (
                          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                            {(target.staffGroups || []).length > 0 ? (
                              target.staffGroups!.map((g) => (
                                <span key={g} className="washi-badge washi-badge-neutral" style={{ fontSize: 11 }}>
                                  {mapStaffGroupLabel(g).title}
                                </span>
                              ))
                            ) : (
                              <span className="washi-badge washi-badge-gold" style={{ fontSize: 11 }}>
                                Chưa gán nhóm
                              </span>
                            )}
                          </div>
                        ) : (
                          <span style={{ color: "var(--washi-ink-muted)", fontSize: 13 }}>Không áp dụng</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          <Badge value={target.identityStatus || "UNVERIFIED"} />
                          <span className={target.active ? "washi-badge washi-badge-success" : "washi-badge washi-badge-danger"}>
                            {target.active ? "Đang hoạt động" : "Đang khóa"}
                          </span>
                        </div>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <div style={{ display: "flex", gap: 6, justifyContent: "flex-end", flexWrap: "wrap" }}>
                          {target.role === "STAFF" && (
                            <button
                              type="button"
                              onClick={() => openRbacModal(target)}
                              className="washi-btn washi-btn-outline washi-btn-sm"
                            >
                              Phân quyền Staff
                            </button>
                          )}
                          {target.id !== u.id && (
                            <button
                              type="button"
                              disabled={workingId === target.id}
                              onClick={() => handleToggleActive(target)}
                              className={
                                target.active
                                  ? "washi-btn washi-btn-danger washi-btn-sm"
                                  : "washi-btn washi-btn-primary washi-btn-sm"
                              }
                            >
                              {target.active ? "Khóa" : "Mở khóa"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
            <PageNavigation {...userPagination} noun="tài khoản" onChange={setUserPage} />
          </section>
        )}

        {/* Tab 2: Categories */}
        {tab === "categories" && (
          <section className="washi-ops-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <form onSubmit={handleCreateCategory} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <input
                type="text"
                required
                placeholder="Tên danh mục mới…"
                aria-label="Tên danh mục mới"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="washi-input"
                style={{ flex: "1 1 200px", minWidth: 0 }}
              />
              <input
                type="text"
                placeholder="Mô tả ngắn danh mục…"
                aria-label="Mô tả ngắn danh mục"
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                className="washi-input"
                style={{ flex: "1 1 220px", minWidth: 0 }}
              />
              <button
                type="submit"
                disabled={workingId === "new-cat"}
                className="washi-btn washi-btn-primary washi-btn-md"
              >
                Thêm danh mục
              </button>
            </form>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 260px), 1fr))", gap: 10 }}>
              {categories.map((c) => (
                <div
                  key={c.id}
                  style={{
                    padding: "12px 14px",
                    background: "var(--washi-warm)",
                    border: "1px solid var(--washi-border)",
                    borderRadius: "var(--washi-radius-sm)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ display: "block", fontSize: 14 }}>{c.name}</strong>
                    <small style={{ color: "var(--washi-ink-muted)" }}>
                      {c.active ? "Đang hiển thị" : "Đang tạm ẩn"}
                    </small>
                  </div>
                  <button
                    type="button"
                    disabled={workingId === c.id}
                    onClick={() => handleToggleCategory(c)}
                    className={
                      c.active
                        ? "washi-btn washi-btn-danger washi-btn-sm"
                        : "washi-btn washi-btn-outline washi-btn-sm"
                    }
                  >
                    {c.active ? "Tạm ẩn" : "Kích hoạt"}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Tab 3: Audit Log */}
        {tab === "audit" && (
          <section className="washi-ops-card">
            <TableScroll className="washi-ops-table-wrap table-wrap" pinActions>
              <table>
                <thead>
                  <tr>
                    <th>Thời gian</th>
                    <th>Người thực hiện</th>
                    <th>Thao tác</th>
                    <th>Chi tiết</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((a) => (
                    <tr key={a.id}>
                      <td style={{ fontSize: 13, color: "var(--washi-ink-secondary)", whiteSpace: "nowrap" }}>
                        {new Date(a.createdAt).toLocaleString("vi-VN")}
                      </td>
                      <td style={{ fontSize: 13.5, fontWeight: 600 }}>
                        {a.actorRole ? `${a.actorRole} (#${a.actorId.slice(0, 8)})` : a.actorId}
                      </td>
                      <td>
                        <code
                          style={{
                            background: "var(--washi-warm)",
                            border: "1px solid var(--washi-border)",
                            padding: "2px 6px",
                            borderRadius: 4,
                            fontSize: 12,
                            fontFamily: "var(--font-washi-mono)",
                          }}
                        >
                          {a.action}
                        </code>
                      </td>
                      <td style={{ fontSize: 13.5, color: "var(--washi-ink-secondary)" }}>{a.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
          </section>
        )}

        {/* Tab 4: Read-Only Provider Configuration Diagnostics (Real Backend Health API) */}
        {tab === "providers" && (
          <section className="washi-ops-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <h2 style={{ margin: "0 0 6px", fontSize: 17 }}>
                Trạng thái cấu hình nhà cung cấp (Chỉ đọc)
              </h2>
              <p style={{ margin: 0, fontSize: 13.5 }}>
                Khóa bí mật VNPay, token GHN và địa chỉ kho lấy hàng chỉ được nạp qua
                biến môi trường máy chủ — không bao giờ chỉnh sửa trực tiếp trên trình duyệt.
              </p>
            </div>
            {providerStatus ? (
              <div className="washi-pillar-grid">
                <article className="washi-pillar-card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <h3>Cổng thanh toán VNPay</h3>
                    <span className={`washi-badge ${providerStatus.vnpay?.configured ? "washi-badge-success" : "washi-badge-gold"}`}>
                      {providerStatus.vnpay?.configured ? "Đã cấu hình" : "Chưa kích hoạt"}
                    </span>
                  </div>
                  <p>
                    {providerStatus.vnpay?.blockedReason ||
                      "Trạng thái phản ánh cấu hình môi trường thực tế từ máy chủ."}
                  </p>
                </article>
                <article className="washi-pillar-card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <h3>Vận chuyển GHN</h3>
                    <span className={`washi-badge ${providerStatus.ghn?.configured ? "washi-badge-success" : "washi-badge-gold"}`}>
                      {providerStatus.ghn?.configured ? "Đã cấu hình" : "Chưa kích hoạt"}
                    </span>
                  </div>
                  <p>
                    {providerStatus.ghn?.blockedReason ||
                      "Trạng thái phản ánh cấu hình môi trường thực tế từ máy chủ."}
                  </p>
                </article>
              </div>
            ) : (
              <p className="notice" style={{ margin: 0 }}>
                {MOCK_MODE
                  ? "Môi trường Personal Lab (Mock) không kết nối nhà cung cấp thực tế."
                  : "Chưa tải được chẩn đoán nhà cung cấp. Bấm Làm mới dữ liệu để kiểm tra lại."}
              </p>
            )}
          </section>
        )}
      </div>

      {/* Staff RBAC Modal */}
      {rbacTarget && (
        <Modal title={`Phân quyền chuyên môn · ${rbacTarget.name}`} onClose={() => setRbacTarget(null)}>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <strong style={{ fontSize: 14, display: "block", marginBottom: 8 }}>
                1. Nhóm nghiệp vụ được phép truy cập
              </strong>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {ALL_STAFF_GROUPS.map((g) => {
                  const checked = selectedGroups.includes(g);
                  return (
                    <label
                      key={g}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "6px 12px",
                        borderRadius: "var(--washi-radius-sm)",
                        background: checked ? "var(--washi-vermilion-soft)" : "var(--washi-warm)",
                        border: `1px solid ${checked ? "var(--washi-vermilion-border)" : "var(--washi-border)"}`,
                        cursor: "pointer",
                        fontSize: 13.5,
                        fontWeight: checked ? 600 : 400,
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedGroups((prev) =>
                            prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g],
                          )
                        }
                      />
                      <span>{g}</span>
                    </label>
                  );
                })}
              </div>
              <button
                type="button"
                disabled={workingId === rbacTarget.id}
                onClick={handleSaveStaffGroups}
                className="washi-btn washi-btn-primary washi-btn-sm"
                style={{ marginTop: 12 }}
              >
                Lưu nhóm nghiệp vụ
              </button>
            </div>

            <div style={{ borderTop: "1px solid var(--washi-border-subtle)", paddingTop: 14 }}>
              <strong style={{ fontSize: 14, display: "block", marginBottom: 8 }}>
                2. Điều chỉnh quyền tác nghiệp chi tiết (Grant / Revoke)
              </strong>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <select
                  value={permCodeInput}
                  onChange={(e) => setPermCodeInput(e.target.value)}
                  className="washi-select"
                  style={{ flex: "1 1 200px", minWidth: 0 }}
                >
                  {COMMON_PERMISSION_CODES.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={workingId === rbacTarget.id}
                  onClick={() => handleTogglePermissionOverride(permCodeInput, true)}
                  className="washi-btn washi-btn-primary washi-btn-sm"
                >
                  Cấp quyền
                </button>
                <button
                  type="button"
                  disabled={workingId === rbacTarget.id}
                  onClick={() => handleTogglePermissionOverride(permCodeInput, false)}
                  className="washi-btn washi-btn-danger washi-btn-sm"
                >
                  Thu hồi quyền
                </button>
              </div>
              <div style={{ marginTop: 10, fontSize: 12.5, color: "var(--washi-ink-secondary)" }}>
                Quyền hiệu lực hiện tại ({effectivePermissions.length}):{" "}
                <span style={{ fontFamily: "var(--font-washi-mono)" }}>
                  {effectivePermissions.length > 0 ? effectivePermissions.join(", ") : "Chưa có"}
                </span>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </main>
  );
}

export default AdminWorkspace;
