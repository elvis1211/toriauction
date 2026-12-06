import { TableScroll } from "../../shared/ui/TableScroll";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  Bell,
  CheckCircle2,
  Clock,
  CreditCard,
  Edit3,
  FileCheck2,
  History,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  Settings,
  Smartphone,
  Star,
  Store,
  Trash2,
  Upload,
  User as UserIcon,
} from "lucide-react";
import { useLab } from "../../lab/store";
import { date, money, readImage, text } from "../../lab/ui";
import {
  Breadcrumb,
  Button,
  ConfirmDialog,
  Dialog,
  EmptyState,
  ErrorState,
  FormField,
  Input,
  PasswordInput,
  SectionCard,
  Select,
  Skeleton,
  StatusBadge,
  Tabs,
  Textarea,
  type TabItem,
} from "../../shared/ui";
import {
  mapKycStatus,
  mapRoleLabel,
  mapSecurityEventType,
  mapStaffGroupLabel,
  mapTaskStatus,
  mapTaskTypeLabel,
  stripTechnicalCodes,
  type StatusVisual,
} from "../../shared/presentation/statusMapper";
import {
  isDefaultAddress,
  profileApi,
  type BuyerAddressDTO,
  type FullUserProfileDTO,
  type ProfileSummaryDTO,
  type SecurityEventDTO,
  type UpsertBuyerAddressPayload,
  type UserSessionDTO,
} from "../../services/api/profileApi";
import {
  policyApi,
  type PolicyDocumentDTO,
  type UserPolicyAcceptanceDTO,
} from "../../services/api/policyApi";
import { MOCK_MODE } from "../../lab/services/labService";
import { GhnAddressPicker } from "./GhnAddressPicker";

const PHONE_REGEX = /^(0|\+84)[0-9]{8,10}$/;

function formatDateTime(iso?: string | null): string {
  if (!iso) return "Chưa cập nhật";
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "Chưa cập nhật";
  return date(ts);
}

function addressTypeLabel(type?: string | null): string {
  switch ((type || "").toUpperCase()) {
    case "OFFICE":
      return "Văn phòng";
    case "OTHER":
      return "Khác";
    case "HOME":
    default:
      return "Nhà riêng";
  }
}

function formatFullAddress(a: BuyerAddressDTO): string {
  return [a.streetAddress, a.ward, a.district, a.province].filter(Boolean).join(", ");
}

function emptyAddressForm(): UpsertBuyerAddressPayload {
  return {
    recipientName: "",
    phone: "",
    province: "",
    district: "",
    ward: "",
    streetAddress: "",
    addressType: "HOME",
    isDefault: false,
  };
}

export function ProfilePage() {
  const { run, notify } = useLab();
  const [searchParams, setSearchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [profile, setProfile] = useState<FullUserProfileDTO | null>(null);
  const [summary, setSummary] = useState<ProfileSummaryDTO | null>(null);
  const [addresses, setAddresses] = useState<BuyerAddressDTO[]>([]);
  const [sessions, setSessions] = useState<UserSessionDTO[]>([]);
  const [securityEvents, setSecurityEvents] = useState<SecurityEventDTO[]>([]);
  const [policies, setPolicies] = useState<PolicyDocumentDTO[]>([]);
  const [acceptances, setAcceptances] = useState<UserPolicyAcceptanceDTO[]>([]);

  // Avatar editing
  const avatarInput = useRef<HTMLInputElement>(null);
  const [avatarDraft, setAvatarDraft] = useState<string>("");
  const [avatarDirty, setAvatarDirty] = useState(false);
  const [avatarSaving, setAvatarSaving] = useState(false);

  // Personal info form state
  const [personalForm, setPersonalForm] = useState({
    name: "",
    fullName: "",
    phone: "",
    contactAddress: "",
    bio: "",
  });
  const [personalErrors, setPersonalErrors] = useState<Record<string, string>>({});
  const [personalSaving, setPersonalSaving] = useState(false);

  // Shop & Bank form state (SELLER)
  const [shopForm, setShopForm] = useState({
    shopName: "",
    shopDescription: "",
    returnPolicySummary: "",
    bankName: "",
    bankAccountNumber: "",
    bankAccountHolder: "",
  });
  const [shopSaving, setShopSaving] = useState(false);

  // Buyer Address modal state
  const [addressDialogOpen, setAddressDialogOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addressForm, setAddressForm] = useState<UpsertBuyerAddressPayload>(emptyAddressForm);
  const [useGhnAddress, setUseGhnAddress] = useState(false);
  const [addressErrors, setAddressErrors] = useState<Record<string, string>>({});
  const [addressSaving, setAddressSaving] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deletingAddress, setDeletingAddress] = useState(false);

  // Password change state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [revokeTargetId, setRevokeTargetId] = useState<string | null>(null);
  const [revokingSession, setRevokingSession] = useState(false);

  // Preferences state
  const [prefsForm, setPrefsForm] = useState({
    notifOrderUpdates: true,
    notifAuctionBids: true,
    notifSecurityAlerts: true,
    notifPromotions: false,
  });
  const [prefsSaving, setPrefsSaving] = useState(false);

  // Admin audit search filter
  const [auditSearch, setAuditSearch] = useState("");

  // Tab switch confirmation for unsaved form changes & avatar removal confirm
  const [pendingTab, setPendingTab] = useState<string | null>(null);
  const [confirmRemoveAvatar, setConfirmRemoveAvatar] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      if (MOCK_MODE) {
        setLoadError("Trang hồ sơ chi tiết cần kết nối tới máy chủ Backend thực tế.");
        setLoading(false);
        return;
      }
      const [meData, summaryData] = await Promise.all([
        profileApi.getMe(),
        profileApi.getSummary().catch(() => null),
      ]);
      setProfile(meData);
      setSummary(summaryData);
      setAvatarDraft(meData.avatarUrl || "");
      setAvatarDirty(false);
      setPersonalForm({
        name: meData.name || "",
        fullName: meData.fullName || "",
        phone: meData.phone || "",
        contactAddress: meData.contactAddress || "",
        bio: meData.bio || "",
      });
      setShopForm({
        shopName: meData.shopName || "",
        shopDescription: meData.shopDescription || "",
        returnPolicySummary: meData.returnPolicySummary || "",
        bankName: meData.bankName || "",
        bankAccountNumber: "",
        bankAccountHolder: meData.bankAccountHolder || "",
      });
      setPrefsForm({
        notifOrderUpdates: meData.notifOrderUpdates ?? true,
        notifAuctionBids: meData.notifAuctionBids ?? true,
        notifSecurityAlerts: meData.notifSecurityAlerts ?? true,
        notifPromotions: meData.notifPromotions ?? false,
      });

      const roleUpper = (meData.role || "BUYER").toUpperCase();
      const [addrRes, sessRes, secRes, polRes, accRes] = await Promise.all([
        roleUpper === "BUYER" ? profileApi.getAddresses().catch(() => []) : Promise.resolve([]),
        profileApi.getSessions().catch(() => []),
        profileApi.getSecurityEvents().catch(() => []),
        policyApi.getAllPolicies().then((r) => r.data || []).catch(() => []),
        policyApi.getMyAcceptances().then((r) => r.data || []).catch(() => []),
      ]);
      setAddresses(addrRes);
      setSessions(sessRes);
      setSecurityEvents(secRes);
      setPolicies(polRes);
      setAcceptances(accRes);
    } catch (err) {
      setLoadError((err as Error)?.message || "Không thể tải dữ liệu hồ sơ từ máy chủ.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const role = (profile?.role || "BUYER").toUpperCase();

  const isPersonalDirty = useMemo(() => {
    if (!profile) return false;
    return (
      personalForm.name !== (profile.name || "") ||
      personalForm.fullName !== (profile.fullName || "") ||
      personalForm.phone !== (profile.phone || "") ||
      personalForm.contactAddress !== (profile.contactAddress || "") ||
      personalForm.bio !== (profile.bio || "")
    );
  }, [profile, personalForm]);

  const isShopDirty = useMemo(() => {
    if (!profile || role !== "SELLER") return false;
    return (
      shopForm.shopName !== (profile.shopName || "") ||
      shopForm.shopDescription !== (profile.shopDescription || "") ||
      shopForm.returnPolicySummary !== (profile.returnPolicySummary || "") ||
      shopForm.bankName !== (profile.bankName || "") ||
      shopForm.bankAccountHolder !== (profile.bankAccountHolder || "") ||
      shopForm.bankAccountNumber.trim().length > 0
    );
  }, [profile, role, shopForm]);

  const hasUnsavedChanges = isPersonalDirty || isShopDirty || avatarDirty;

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasUnsavedChanges]);

  const tabItems: TabItem[] = useMemo(() => {
    const base: TabItem[] = [
      { id: "overview", label: "Tổng quan", icon: <Award size={15} /> },
      { id: "personal", label: "Thông tin cá nhân", icon: <UserIcon size={15} /> },
    ];
    if (role === "BUYER") {
      base.push({
        id: "addresses",
        label: "Sổ địa chỉ nhận hàng",
        icon: <MapPin size={15} />,
        badge: addresses.length,
      });
    } else if (role === "SELLER") {
      base.push({
        id: "shop",
        label: "Hồ sơ Cửa hàng & Ngân hàng",
        icon: <Store size={15} />,
      });
    } else if (role === "STAFF") {
      base.push({
        id: "permissions",
        label: "Phân quyền & Tác nghiệp",
        icon: <FileCheck2 size={15} />,
        badge: summary?.staffGroups?.length ?? profile?.staffGroups?.length ?? 0,
      });
    } else if (role === "ADMIN") {
      base.push({
        id: "audit",
        label: "Nhật ký Kiểm toán Cá nhân",
        icon: <History size={15} />,
        badge: summary?.myRecentAuditLogs?.length ?? 0,
      });
    }
    base.push(
      { id: "security", label: "Bảo mật & Đăng nhập", icon: <Lock size={15} /> },
      { id: "settings", label: "Cài đặt & Chính sách", icon: <Settings size={15} /> }
    );
    return base;
  }, [role, addresses.length, summary, profile?.staffGroups]);

  const requestedTab = searchParams.get("tab") || "overview";
  const activeTab = tabItems.some((t) => t.id === requestedTab) ? requestedTab : "overview";

  const applyTabChange = (nextTab: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", nextTab);
    setSearchParams(next, { replace: true });
  };

  const handleTabClick = (nextTab: string) => {
    if (nextTab === activeTab) return;
    if ((activeTab === "personal" && isPersonalDirty) || (activeTab === "shop" && isShopDirty)) {
      setPendingTab(nextTab);
      return;
    }
    applyTabChange(nextTab);
  };

  const handleAvatarFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImage(file);
      setAvatarDraft(dataUrl);
      setAvatarDirty(true);
    } catch (err) {
      notify((err as Error).message || "Tập tin ảnh đại diện không hợp lệ.");
    } finally {
      e.target.value = "";
    }
  };

  const handleSaveAvatar = async (nextUrl?: string) => {
    const urlToSave = nextUrl !== undefined ? nextUrl : avatarDraft;
    setAvatarSaving(true);
    try {
      const updated = await profileApi.updateProfile({ avatarUrl: urlToSave });
      setProfile(updated);
      setAvatarDraft(updated.avatarUrl || "");
      setAvatarDirty(false);
      notify(urlToSave ? "Đã cập nhật ảnh đại diện thành công." : "Đã gỡ ảnh đại diện.");
    } catch (err) {
      notify((err as Error)?.message || "Không thể lưu ảnh đại diện.");
    } finally {
      setAvatarSaving(false);
    }
  };

  const handleSavePersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!personalForm.name.trim() || personalForm.name.trim().length < 2) {
      errs.name = "Tên hiển thị cần tối thiểu 2 ký tự.";
    }
    if (personalForm.phone.trim() && !PHONE_REGEX.test(personalForm.phone.trim())) {
      errs.phone = "Số điện thoại phải bắt đầu bằng 0 hoặc +84 và gồm 9–11 chữ số.";
    }
    setPersonalErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setPersonalSaving(true);
    try {
      const updated = await profileApi.updateProfile({
        name: personalForm.name.trim(),
        fullName: personalForm.fullName.trim(),
        phone: personalForm.phone.trim(),
        contactAddress: personalForm.contactAddress.trim(),
        bio: personalForm.bio.trim(),
      });
      setProfile(updated);
      setPersonalForm({
        name: updated.name || "",
        fullName: updated.fullName || "",
        phone: updated.phone || "",
        contactAddress: updated.contactAddress || "",
        bio: updated.bio || "",
      });
      await run({ type: "tick" }).catch(() => {});
      notify("Đã lưu thông tin cá nhân vào hệ thống.");
    } catch (err) {
      notify((err as Error)?.message || "Không thể cập nhật thông tin cá nhân.");
    } finally {
      setPersonalSaving(false);
    }
  };

  const handleSaveShop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopForm.shopName.trim()) {
      notify("Vui lòng nhập Tên cửa hàng hiển thị.");
      return;
    }
    setShopSaving(true);
    try {
      const updated = await profileApi.updateProfile({
        shopName: shopForm.shopName.trim(),
        shopDescription: shopForm.shopDescription.trim(),
        returnPolicySummary: shopForm.returnPolicySummary.trim(),
        bankName: shopForm.bankName.trim(),
        bankAccountHolder: shopForm.bankAccountHolder.trim(),
        ...(shopForm.bankAccountNumber.trim()
          ? { bankAccountNumber: shopForm.bankAccountNumber.trim() }
          : {}),
      });
      setProfile(updated);
      setShopForm({
        shopName: updated.shopName || "",
        shopDescription: updated.shopDescription || "",
        returnPolicySummary: updated.returnPolicySummary || "",
        bankName: updated.bankName || "",
        bankAccountNumber: "",
        bankAccountHolder: updated.bankAccountHolder || "",
      });
      notify("Đã lưu hồ sơ cửa hàng và thông tin ngân hàng giải ngân.");
    } catch (err) {
      notify((err as Error)?.message || "Không thể lưu thông tin cửa hàng.");
    } finally {
      setShopSaving(false);
    }
  };

  const openCreateAddress = () => {
    setUseGhnAddress(false);
    setEditingAddressId(null);
    setAddressForm({
      ...emptyAddressForm(),
      recipientName: profile?.fullName || profile?.name || "",
      phone: profile?.phone || "",
      isDefault: addresses.length === 0,
    });
    setAddressErrors({});
    setAddressDialogOpen(true);
  };

  const openEditAddress = (addr: BuyerAddressDTO) => {
    setUseGhnAddress(Boolean(addr.ghnProvinceId));
    setEditingAddressId(addr.id);
    setAddressForm({
      recipientName: addr.recipientName,
      phone: addr.phone,
      province: addr.province,
      district: addr.district,
      ward: addr.ward,
      ghnProvinceId: addr.ghnProvinceId,
      ghnDistrictId: addr.ghnDistrictId,
      ghnWardCode: addr.ghnWardCode,
      streetAddress: addr.streetAddress,
      addressType: addr.addressType || "HOME",
      isDefault: isDefaultAddress(addr),
    });
    setAddressErrors({});
    setAddressDialogOpen(true);
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!addressForm.recipientName.trim()) errs.recipientName = "Vui lòng nhập tên người nhận.";
    if (!PHONE_REGEX.test(addressForm.phone.trim())) {
      errs.phone = "Số điện thoại chưa đúng định dạng Việt Nam (VD: 0912345678).";
    }
    if (!addressForm.province.trim()) errs.province = "Vui lòng nhập Tỉnh / Thành phố.";
    if (!addressForm.district.trim()) errs.district = "Vui lòng nhập Quận / Huyện.";
    if (!addressForm.ward.trim()) errs.ward = "Vui lòng nhập Phường / Xã.";
    if (useGhnAddress && (!addressForm.ghnProvinceId || !addressForm.ghnDistrictId || !addressForm.ghnWardCode)) {
      errs.ghn = "Hãy chọn đủ tỉnh, quận và phường từ danh mục GHN.";
    }
    if (!addressForm.streetAddress.trim()) errs.streetAddress = "Vui lòng nhập số nhà, tên đường.";
    setAddressErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setAddressSaving(true);
    try {
      const payload: UpsertBuyerAddressPayload = {
        recipientName: addressForm.recipientName.trim(),
        phone: addressForm.phone.trim(),
        province: addressForm.province.trim(),
        district: addressForm.district.trim(),
        ward: addressForm.ward.trim(),
        ghnProvinceId: useGhnAddress ? addressForm.ghnProvinceId : undefined,
        ghnDistrictId: useGhnAddress ? addressForm.ghnDistrictId : undefined,
        ghnWardCode: useGhnAddress ? addressForm.ghnWardCode : undefined,
        streetAddress: addressForm.streetAddress.trim(),
        addressType: addressForm.addressType,
        isDefault: addressForm.isDefault,
      };
      if (editingAddressId) {
        await profileApi.updateAddress(editingAddressId, payload);
        notify("Đã cập nhật địa chỉ nhận hàng.");
      } else {
        await profileApi.createAddress(payload);
        notify("Đã thêm địa chỉ nhận hàng mới.");
      }
      const [freshAddresses, freshSummary] = await Promise.all([
        profileApi.getAddresses(),
        profileApi.getSummary().catch(() => summary),
      ]);
      setAddresses(freshAddresses);
      if (freshSummary) setSummary(freshSummary);
      setAddressDialogOpen(false);
    } catch (err) {
      notify((err as Error)?.message || "Không thể lưu địa chỉ nhận hàng.");
    } finally {
      setAddressSaving(false);
    }
  };

  const handleSetDefaultAddress = async (id: string) => {
    try {
      await profileApi.setDefaultAddress(id);
      const freshAddresses = await profileApi.getAddresses();
      setAddresses(freshAddresses);
      notify("Đã đặt làm địa chỉ nhận hàng mặc định.");
    } catch (err) {
      notify((err as Error)?.message || "Không thể đổi địa chỉ mặc định.");
    }
  };

  const handleConfirmDeleteAddress = async () => {
    if (!deleteTargetId) return;
    setDeletingAddress(true);
    try {
      await profileApi.deleteAddress(deleteTargetId);
      const [freshAddresses, freshSummary] = await Promise.all([
        profileApi.getAddresses(),
        profileApi.getSummary().catch(() => summary),
      ]);
      setAddresses(freshAddresses);
      if (freshSummary) setSummary(freshSummary);
      setDeleteTargetId(null);
      notify("Đã xóa địa chỉ khỏi sổ địa chỉ.");
    } catch (err) {
      notify((err as Error)?.message || "Không thể xóa địa chỉ.");
    } finally {
      setDeletingAddress(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (!passwordForm.currentPassword) {
      setPasswordError("Vui lòng nhập mật khẩu hiện tại.");
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      setPasswordError("Mật khẩu mới cần tối thiểu 8 ký tự.");
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError("Xác nhận mật khẩu mới không trùng khớp.");
      return;
    }
    setPasswordSaving(true);
    try {
      const msg = await profileApi.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      const freshMe = await profileApi.getMe().catch(() => profile);
      if (freshMe) setProfile(freshMe);
      const freshEvents = await profileApi.getSecurityEvents().catch(() => securityEvents);
      setSecurityEvents(freshEvents);
      notify(msg || "Đổi mật khẩu thành công.");
    } catch (err) {
      setPasswordError((err as Error)?.message || "Không thể đổi mật khẩu. Vui lòng kiểm tra lại mật khẩu hiện tại.");
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleRevokeSession = async () => {
    if (!revokeTargetId) return;
    setRevokingSession(true);
    try {
      await profileApi.revokeSession(revokeTargetId);
      const [freshSessions, freshEvents] = await Promise.all([
        profileApi.getSessions().catch(() => []),
        profileApi.getSecurityEvents().catch(() => []),
      ]);
      setSessions(freshSessions);
      setSecurityEvents(freshEvents);
      setRevokeTargetId(null);
      notify("Đã thu hồi phiên đăng nhập.");
    } catch (err) {
      notify((err as Error)?.message || "Không thể thu hồi phiên đăng nhập.");
    } finally {
      setRevokingSession(false);
    }
  };

  const handleSavePreferences = async () => {
    setPrefsSaving(true);
    try {
      const updated = await profileApi.updatePreferences({
        ...prefsForm,
        notifSecurityAlerts: true,
      });
      setProfile(updated);
      setPrefsForm({
        notifOrderUpdates: updated.notifOrderUpdates ?? prefsForm.notifOrderUpdates,
        notifAuctionBids: updated.notifAuctionBids ?? prefsForm.notifAuctionBids,
        notifSecurityAlerts: true,
        notifPromotions: updated.notifPromotions ?? prefsForm.notifPromotions,
      });
      notify("Đã lưu tùy chọn thông báo.");
    } catch (err) {
      notify((err as Error)?.message || "Không thể lưu tùy chọn thông báo.");
    } finally {
      setPrefsSaving(false);
    }
  };

  const filteredAdminAudit = useMemo(() => {
    const list = summary?.myRecentAuditLogs || [];
    const q = auditSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (item) =>
        (item.action || "").toLowerCase().includes(q) ||
        (item.targetType || "").toLowerCase().includes(q) ||
        (item.details || "").toLowerCase().includes(q) ||
        (item.targetId || "").toLowerCase().includes(q)
    );
  }, [summary?.myRecentAuditLogs, auditSearch]);

  if (loading) {
    return (
      <main className="container section" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <Skeleton height={28} width={240} />
        <SectionCard>
          <div style={{ display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
            <Skeleton height={84} width={84} />
            <div style={{ flex: 1, minWidth: 220, display: "flex", flexDirection: "column", gap: 10 }}>
              <Skeleton height={24} width="45%" />
              <Skeleton height={16} width="65%" />
            </div>
          </div>
        </SectionCard>
        <div className="ak-stats-grid">
          <Skeleton height={92} />
          <Skeleton height={92} />
          <Skeleton height={92} />
          <Skeleton height={92} />
        </div>
      </main>
    );
  }

  if (loadError || !profile) {
    return (
      <main className="container section">
        <Breadcrumb items={[{ label: "Trang chủ", to: "/" }, { label: "Hồ sơ tài khoản" }]} />
        <ErrorState
          title="Chưa thể tải hồ sơ tài khoản"
          message={loadError || "Phiên đăng nhập không hợp lệ hoặc máy chủ tạm thời không phản hồi."}
          onRetry={() => void loadAll()}
        />
      </main>
    );
  }

  const accountActiveVisual: StatusVisual = profile.active
    ? { label: "Đang hoạt động", tone: "success" }
    : { label: "Đang tạm khóa", tone: "danger" };

  const reputationScore =
    summary?.reputationScore ??
    (role === "SELLER" ? profile.sellerScore : profile.buyerScore);

  return (
    <main className="container section" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <Breadcrumb
        items={[
          { label: "Trang chủ", to: "/" },
          ...(role === "SELLER"
            ? [{ label: "Kênh Người Bán", to: "/seller" }]
            : role === "STAFF"
            ? [{ label: "Trung tâm Vận hành", to: "/staff" }]
            : role === "ADMIN"
            ? [{ label: "Bảng Quản trị", to: "/admin" }]
            : []),
          { label: "Hồ sơ & Cài đặt tài khoản" },
        ]}
      />

      {/* Profile Identity Header Card */}
      <SectionCard>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 24,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap", flex: "1 1 360px" }}>
            {/* Avatar & Upload Controls */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <div
                style={{
                  width: 88,
                  height: 88,
                  borderRadius: "50%",
                  overflow: "hidden",
                  border: "2px solid var(--washi-vermilion)",
                  background: "var(--washi-warm)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 32,
                  fontWeight: 700,
                  color: "var(--washi-ink)",
                }}
              >
                {avatarDraft ? (
                  <img
                    src={avatarDraft}
                    alt={`Ảnh đại diện của ${profile.name}`}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : (
                  (profile.fullName || profile.name || "U").charAt(0).toUpperCase()
                )}
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center", alignItems: "center" }}>
                <Button type="button" variant="outline" size="sm" onClick={() => avatarInput.current?.click()}>
                  <Upload size={13} /> Đổi ảnh
                </Button>
                <input
                  ref={avatarInput}
                  id="profile-avatar-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarFileSelect}
                  hidden
                />
                {avatarDirty && (
                  <Button size="sm" loading={avatarSaving} onClick={() => void handleSaveAvatar()}>
                    Lưu ảnh
                  </Button>
                )}
                {(avatarDraft || profile.avatarUrl) && !avatarDirty && (
                  <Button
                    size="sm"
                    variant="ghost"
                    loading={avatarSaving}
                    onClick={() => setConfirmRemoveAvatar(true)}
                  >
                    Gỡ ảnh
                  </Button>
                )}
              </div>
              <span style={{ fontSize: 11, color: "var(--washi-ink-muted)" }}>JPEG / PNG / WebP · tối đa 2MB</span>
            </div>

            {/* Identity Details */}
            <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0, flex: "1 1 220px", overflowWrap: "anywhere" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <h1 style={{ margin: 0, fontSize: "clamp(1.4rem, 2.5vw, 1.85rem)", fontWeight: 700, color: "var(--washi-ink)" }}>
                  {profile.fullName || profile.name}
                </h1>
                <StatusBadge
                  visual={{ label: mapRoleLabel(role), tone: role === "ADMIN" ? "danger" : role === "STAFF" ? "info" : role === "SELLER" ? "warning" : "neutral" }}
                />
                <StatusBadge visual={accountActiveVisual} />
              </div>

              {profile.fullName && profile.name && profile.fullName !== profile.name && (
                <div style={{ fontSize: 13.5, color: "var(--washi-ink)" }}>
                  Tên hiển thị trên sàn: <strong>{profile.name}</strong>
                </div>
              )}

              <div style={{ display: "flex", flexWrap: "wrap", gap: 14, fontSize: 13.5, color: "var(--washi-ink-secondary)" }}>
                <span style={{ display: "inline-flex", alignItems: "center", flexWrap: "wrap", minWidth: 0, gap: 6 }}>
                  <Mail size={14} style={{ color: "var(--washi-ink-muted)" }} />
                  <span>{profile.email}</span>
                  <StatusBadge
                    visual={
                      profile.verified
                        ? { label: "Email đã xác minh", tone: "success" }
                        : { label: "Email chưa xác minh", tone: "warning" }
                    }
                  />
                </span>

                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <Phone size={14} style={{ color: "var(--washi-ink-muted)" }} />
                  <span>{profile.phone || "Chưa cập nhật số điện thoại"}</span>
                  {profile.phone && (
                    <StatusBadge
                      visual={
                        profile.phoneVerified
                          ? { label: "SĐT đã xác minh", tone: "success" }
                          : { label: "Chưa xác minh OTP SĐT", tone: "neutral" }
                      }
                    />
                  )}
                </span>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 18, fontSize: 13, color: "var(--washi-ink-secondary)", marginTop: 2 }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <Clock size={14} /> Tham gia: <strong style={{ color: "var(--washi-ink)" }}>{formatDateTime(profile.createdAt)}</strong>
                </span>
                {(role === "BUYER" || role === "SELLER") && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Award size={14} style={{ color: "var(--washi-gold)" }} />
                    <span>Điểm uy tín {role === "SELLER" ? "Người bán" : "Người mua"}:</span>
                    <strong style={{ color: "var(--washi-ink)", fontVariantNumeric: "tabular-nums" }}>{reputationScore} / 100</strong>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Role Quick Actions */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            {role === "BUYER" && (
              <>
                <Link to="/orders" className="ak-btn ak-btn-secondary ak-btn-sm">
                  Đơn hàng <ArrowUpRight size={14} />
                </Link>
                <Link to="/wallet" className="ak-btn ak-btn-secondary ak-btn-sm">
                  Ví & Đặt cọc <ArrowUpRight size={14} />
                </Link>
              </>
            )}
            {role === "SELLER" && (
              <>
                <Link to="/seller" className="ak-btn ak-btn-secondary ak-btn-sm">
                  Kênh Người Bán <ArrowUpRight size={14} />
                </Link>
                <Link to="/seller/onboarding" className="ak-btn ak-btn-outline ak-btn-sm">
                  Hồ sơ KYC <ArrowUpRight size={14} />
                </Link>
                <Link to="/seller?tab=finance" className="ak-btn ak-btn-secondary ak-btn-sm">
                  Tài chính &amp; Doanh thu <ArrowUpRight size={14} />
                </Link>
              </>
            )}
            {role === "STAFF" && (
              <Link to="/staff" className="ak-btn ak-btn-secondary ak-btn-sm">
                Mở Trung tâm Vận hành <ArrowUpRight size={14} />
              </Link>
            )}
            {role === "ADMIN" && (
              <Link to="/admin" className="ak-btn ak-btn-secondary ak-btn-sm">
                Mở Bảng Quản trị <ArrowUpRight size={14} />
              </Link>
            )}
          </div>
        </div>
      </SectionCard>

      {/* Main Profile Tabs */}
      <Tabs items={tabItems} activeId={activeTab} onChange={handleTabClick} />

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="ak-profile-layout">
          {role === "BUYER" && (
            <SectionCard
              title="Hoạt động mua sắm & đấu giá của bạn"
              subtitle="Số liệu được tổng hợp trực tiếp từ lịch sử giao dịch thực tế."
            >
              <div className="ak-stats-grid">
                <div className="ak-stat-tile">
                  <span className="ak-stat-label">Tổng đơn hàng</span>
                  <span className="ak-stat-value">{summary?.totalOrders ?? 0}</span>
                  <span className="ak-field-hint">
                    Chờ thanh toán: {summary?.pendingPaymentOrders ?? 0} · Đang giao: {summary?.shippingOrders ?? 0}
                  </span>
                </div>
                <div className="ak-stat-tile">
                  <span className="ak-stat-label">Đơn hoàn tất / Đã hủy</span>
                  <span className="ak-stat-value">
                    {summary?.completedOrders ?? 0} / {summary?.cancelledOrders ?? 0}
                  </span>
                  <span className="ak-field-hint">Yêu cầu trả hàng: {summary?.returnRequestsCount ?? 0}</span>
                </div>
                <div className="ak-stat-tile">
                  <span className="ak-stat-label">Phiên đấu giá tham gia / Thắng</span>
                  <span className="ak-stat-value">
                    {summary?.auctionsParticipated ?? 0} / {summary?.auctionsWon ?? 0}
                  </span>
                  <span className="ak-field-hint">Cọc đang giữ: {summary?.activeDepositsCount ?? 0} phiên</span>
                </div>
                <div className="ak-stat-tile">
                  <span className="ak-stat-label">Số dư ví khả dụng</span>
                  <span className="ak-stat-value">{money(summary?.availableWalletBalance ?? 0)}</span>
                  <span className="ak-field-hint">
                    Đang tạm giữ cọc: {money(summary?.lockedDepositAmount ?? 0)}
                  </span>
                </div>
                <div className="ak-stat-tile">
                  <span className="ak-stat-label">Sổ địa chỉ nhận hàng</span>
                  <span className="ak-stat-value">{addresses.length}</span>
                  <Link to="?tab=addresses" className="ak-field-hint" style={{ color: "var(--washi-vermilion)" }}>
                    Quản lý địa chỉ giao hàng →
                  </Link>
                </div>
              </div>
            </SectionCard>
          )}

          {role === "SELLER" && (
            <>
              <SectionCard
                title="Trạng thái Định danh Người bán (KYC)"
                action={
                  <Link to="/seller/onboarding" className="ak-btn ak-btn-outline ak-btn-sm">
                    Xem / Cập nhật hồ sơ KYC <ArrowUpRight size={14} />
                  </Link>
                }
              >
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <StatusBadge visual={mapKycStatus(summary?.kycStatus || profile.identityStatus)} />
                    {summary?.kycSubmittedAt && (
                      <span className="ak-field-hint">Gửi hồ sơ: {formatDateTime(summary.kycSubmittedAt)}</span>
                    )}
                    {summary?.kycReviewedAt && (
                      <span className="ak-field-hint">Thẩm định: {formatDateTime(summary.kycReviewedAt)}</span>
                    )}
                  </div>
                  {summary?.kycRejectionReason && (
                    <div
                      style={{
                        padding: 12,
                        borderRadius: 8,
                        background: "rgba(244, 63, 94, 0.08)",
                        border: "1px solid rgba(244, 63, 94, 0.25)",
                        color: "var(--washi-vermilion)",
                        fontSize: 13.5,
                      }}
                    >
                      <strong>Phản hồi từ bộ phận thẩm định:</strong> {stripTechnicalCodes(summary.kycRejectionReason)}
                    </div>
                  )}
                </div>
              </SectionCard>

              <SectionCard
                title="Tổng quan Kinh doanh & Giải ngân"
                subtitle="Thống kê kho hàng, đơn bán, ký gửi đấu giá và quỹ giải ngân thực tế."
              >
                <div className="ak-stats-grid">
                  <div className="ak-stat-tile">
                    <span className="ak-stat-label">Sản phẩm đang hiển thị</span>
                    <span className="ak-stat-value">{summary?.activeProductsCount ?? 0}</span>
                    <span className="ak-field-hint">
                      Chờ duyệt: {summary?.pendingModerationCount ?? 0} · Cần sửa: {summary?.rejectedProductsCount ?? 0}
                    </span>
                  </div>
                  <div className="ak-stat-tile">
                    <span className="ak-stat-label">Đơn bán cần xử lý / Tổng đơn</span>
                    <span className="ak-stat-value">
                      {summary?.ordersAwaitingActionCount ?? 0} / {summary?.totalSellerOrdersCount ?? 0}
                    </span>
                    <span className="ak-field-hint">Ký gửi đấu giá: {summary?.consignmentRequestsCount ?? 0} hồ sơ</span>
                  </div>
                  <div className="ak-stat-tile">
                    <span className="ak-stat-label">Tiền bán chờ đối soát 7 ngày</span>
                    <span className="ak-stat-value">{money(summary?.holdingPayoutAmount ?? 0)}</span>
                    <span className="ak-field-hint">
                      Đang tạm khóa tranh chấp: {money(summary?.disputeLockedPayoutAmount ?? 0)}
                    </span>
                  </div>
                  <div className="ak-stat-tile">
                    <span className="ak-stat-label">Tổng doanh thu đã giải ngân</span>
                    <span className="ak-stat-value">{money(summary?.settledPayoutAmount ?? 0)}</span>
                    <span className="ak-field-hint">
                      Tài khoản nhận: {profile.bankName ? `${profile.bankName} (${profile.maskedBankAccountNumber || "Chưa có số TK"})` : "Chưa liên kết ngân hàng"}
                    </span>
                  </div>
                </div>
              </SectionCard>
            </>
          )}

          {role === "STAFF" && (
            <SectionCard
              title="Phân công Vận hành & Năng suất Công việc"
              subtitle="Thông tin nhóm chuyên môn và số liệu xử lý hồ sơ được ghi nhận trên hệ thống."
            >
              <div className="ak-stats-grid" style={{ marginBottom: 20 }}>
                <div className="ak-stat-tile">
                  <span className="ak-stat-label">Nhóm nghiệp vụ được giao</span>
                  <span className="ak-stat-value">{summary?.staffGroups?.length ?? profile.staffGroups?.length ?? 0}</span>
                  <span className="ak-field-hint">Cấu hình bởi Quản trị viên</span>
                </div>
                <div className="ak-stat-tile">
                  <span className="ak-stat-label">Hồ sơ đang giữ xử lý</span>
                  <span className="ak-stat-value">{summary?.inProgressTasksCount ?? 0}</span>
                </div>
                <div className="ak-stat-tile">
                  <span className="ak-stat-label">Hồ sơ đã hoàn tất</span>
                  <span className="ak-stat-value">{summary?.completedTasksCount ?? 0}</span>
                </div>
                <div className="ak-stat-tile">
                  <span className="ak-stat-label">Phiên đăng nhập hoạt động</span>
                  <span className="ak-stat-value">{summary?.activeSessionsCount ?? sessions.filter((s) => !s.revoked).length}</span>
                </div>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                {(summary?.staffGroups || profile.staffGroups || []).map((grp) => {
                  const info = mapStaffGroupLabel(grp);
                  return (
                    <div
                      key={grp}
                      style={{
                        flex: "1 1 260px",
                        padding: 14,
                        borderRadius: 10,
                        background: "var(--washi-warm)",
                        border: "1px solid var(--washi-border)",
                      }}
                    >
                      <div style={{ fontWeight: 600, color: "var(--washi-ink)", fontSize: 14 }}>{info.title}</div>
                      <div style={{ fontSize: 12.5, color: "var(--washi-ink-secondary)", marginTop: 4 }}>{info.description}</div>
                    </div>
                  );
                })}
              </div>
            </SectionCard>
          )}

          {role === "ADMIN" && (
            <SectionCard
              title="Tổng quan Giám sát Hệ thống"
              subtitle="Thống kê trực tiếp từ cơ sở dữ liệu phục vụ công tác quản trị."
            >
              <div className="ak-stats-grid">
                <div className="ak-stat-tile">
                  <span className="ak-stat-label">Tổng tài khoản hệ thống</span>
                  <span className="ak-stat-value">{summary?.totalUsersCount ?? 0}</span>
                </div>
                <div className="ak-stat-tile">
                  <span className="ak-stat-label">Danh mục sản phẩm</span>
                  <span className="ak-stat-value">{summary?.totalCategoriesCount ?? 0}</span>
                </div>
                <div className="ak-stat-tile">
                  <span className="ak-stat-label">Chính sách hiệu lực</span>
                  <span className="ak-stat-value">{summary?.totalPoliciesCount ?? policies.length}</span>
                </div>
                <div className="ak-stat-tile">
                  <span className="ak-stat-label">Tổng bản ghi kiểm toán</span>
                  <span className="ak-stat-value">{summary?.totalAuditLogsCount ?? 0}</span>
                </div>
              </div>
            </SectionCard>
          )}

          {/* Reputation History Block (Buyer & Seller) */}
          {(role === "BUYER" || role === "SELLER") && (
            <SectionCard
              title="Điểm Uy tín & Lịch sử Biến động"
              subtitle="Điểm uy tín phản ánh mức độ tuân thủ quy định giao dịch và thanh toán đúng hạn trên sàn."
            >
              {summary?.reputationHistory && summary.reputationHistory.length > 0 ? (
                <TableScroll className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Thời gian</th>
                        <th>Nội dung ghi nhận</th>
                        <th>Biến động</th>
                        <th>Điểm sau điều chỉnh</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.reputationHistory.map((item) => (
                        <tr key={item.id}>
                          <td>{formatDateTime(item.createdAt)}</td>
                          <td>{stripTechnicalCodes(item.reason)}</td>
                          <td style={{ color: item.delta >= 0 ? "var(--washi-emerald)" : "var(--washi-vermilion)", fontWeight: 600 }}>
                            {item.delta >= 0 ? `+${item.delta}` : item.delta}
                          </td>
                          <td>{item.resultingScore}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableScroll>
              ) : (
                <EmptyState
                  icon={<Award size={26} />}
                  title={`Điểm uy tín hiện tại: ${reputationScore} / 100`}
                  description="Bạn chưa có biến động trừ hoặc cộng điểm nào. Duy trì thanh toán đúng hạn và giao nhận minh bạch để giữ mức uy tín cao."
                />
              )}
            </SectionCard>
          )}
        </div>
      )}

      {/* TAB 2: PERSONAL INFORMATION */}
      {activeTab === "personal" && (
        <SectionCard
          title="Thông tin cá nhân & Liên hệ"
          subtitle="Cập nhật thông tin hồ sơ hiển thị và liên hệ của bạn. Các trường định danh bảo mật được cố định theo cổng đăng ký."
        >
          <form onSubmit={handleSavePersonal} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div className="ak-form-grid-2">
              <FormField label="Tên hiển thị" htmlFor="prof-name" required error={personalErrors.name}>
                <Input
                  id="prof-name"
                  value={personalForm.name}
                  onChange={(e) => setPersonalForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Tên hiển thị trên sàn"
                />
              </FormField>

              <FormField label="Họ và tên đầy đủ" htmlFor="prof-fullname">
                <Input
                  id="prof-fullname"
                  value={personalForm.fullName}
                  onChange={(e) => setPersonalForm((p) => ({ ...p, fullName: e.target.value }))}
                  placeholder="Nguyễn Văn A"
                />
              </FormField>

              <FormField
                label="Số điện thoại liên hệ"
                htmlFor="prof-phone"
                error={personalErrors.phone}
                hint={
                  profile.phoneVerified
                    ? "Số điện thoại đã được xác minh."
                    : "Chưa hỗ trợ xác minh OTP SMS trực tiếp trên môi trường này."
                }
              >
                <Input
                  id="prof-phone"
                  type="tel"
                  value={personalForm.phone}
                  onChange={(e) => setPersonalForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="0912345678"
                />
              </FormField>

              <FormField label="Địa chỉ liên hệ mặc định" htmlFor="prof-contact-address">
                <Input
                  id="prof-contact-address"
                  value={personalForm.contactAddress}
                  onChange={(e) => setPersonalForm((p) => ({ ...p, contactAddress: e.target.value }))}
                  placeholder="Quận / Huyện, Tỉnh / Thành phố"
                />
              </FormField>

              <FormField label="Email đăng nhập" htmlFor="prof-email" hint="Email đăng nhập không thể tự thay đổi.">
                <Input id="prof-email" value={profile.email} disabled />
              </FormField>

              <FormField label="Vai trò tài khoản" htmlFor="prof-role">
                <Input id="prof-role" value={mapRoleLabel(role)} disabled />
              </FormField>
            </div>

            <FormField label="Giới thiệu ngắn về tài khoản" htmlFor="prof-bio">
              <Textarea
                id="prof-bio"
                rows={3}
                value={personalForm.bio}
                onChange={(e) => setPersonalForm((p) => ({ ...p, bio: e.target.value }))}
                placeholder="Mô tả ngắn về sở thích sưu tầm hoặc phong cách giao dịch của bạn..."
              />
            </FormField>

            <div
              style={{
                padding: 14,
                borderRadius: 8,
                background: "var(--washi-info-soft)",
                border: "1px solid var(--washi-info-soft)",
                fontSize: 13,
                color: "var(--washi-info)",
                lineHeight: 1.5,
              }}
            >
              <strong>Nguyên tắc tách biệt vai trò:</strong> Tài khoản đăng ký ở cổng nào sẽ sử dụng vai trò cố định tại cổng đó. Để đảm bảo minh bạch giao dịch, hệ thống không cho phép chuyển đổi trực tiếp qua lại giữa tài khoản Người mua và Người bán.
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <span className="ak-field-hint">
                {isPersonalDirty ? "Bạn có thay đổi chưa lưu." : "Mọi thông tin đã được đồng bộ với máy chủ."}
              </span>
              <div style={{ display: "flex", gap: 10 }}>
                {isPersonalDirty && (
                  <Button
                    variant="ghost"
                    onClick={() =>
                      setPersonalForm({
                        name: profile.name || "",
                        fullName: profile.fullName || "",
                        phone: profile.phone || "",
                        contactAddress: profile.contactAddress || "",
                        bio: profile.bio || "",
                      })
                    }
                  >
                    Hoàn tác
                  </Button>
                )}
                <Button type="submit" loading={personalSaving} disabled={!isPersonalDirty}>
                  Lưu thay đổi
                </Button>
              </div>
            </div>
          </form>
        </SectionCard>
      )}

      {/* TAB 3A: BUYER ADDRESS BOOK */}
      {activeTab === "addresses" && role === "BUYER" && (
        <SectionCard
          title="Sổ địa chỉ nhận hàng"
          subtitle="Quản lý các địa chỉ giao nhận để tự động điền khi thanh toán đơn hàng và nhận vật phẩm thắng đấu giá."
          action={
            <Button size="sm" icon={<Plus size={15} />} onClick={openCreateAddress}>
              Thêm địa chỉ mới
            </Button>
          }
        >
          {addresses.length === 0 ? (
            <EmptyState
              icon={<MapPin size={28} />}
              title="Chưa có địa chỉ nhận hàng nào"
              description="Thêm địa chỉ nhận hàng mặc định để thanh toán nhanh chóng hơn và không phải nhập lại ở mỗi đơn hàng."
              action={
                <Button size="sm" icon={<Plus size={15} />} onClick={openCreateAddress}>
                  Thêm địa chỉ đầu tiên
                </Button>
              }
            />
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 290px), 1fr))", gap: 14 }}>
              {addresses.map((addr) => {
                const isDef = isDefaultAddress(addr);
                return (
                  <div
                    key={addr.id}
                    style={{
                      padding: 18,
                      borderRadius: 10,
                      background: "var(--washi-warm)",
                      border: isDef
                        ? "1.5px solid var(--washi-vermilion)"
                        : "1px solid var(--washi-border)",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: 12,
                    }}
                  >
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                        <strong style={{ color: "var(--washi-ink)", fontSize: 15 }}>{addr.recipientName}</strong>
                        <div style={{ display: "flex", gap: 6 }}>
                          <StatusBadge visual={{ label: addressTypeLabel(addr.addressType), tone: "neutral" }} />
                          {isDef && <StatusBadge visual={{ label: "Mặc định", tone: "success" }} />}
                        </div>
                      </div>
                      <div style={{ fontSize: 13.5, color: "var(--washi-ink)" }}>SĐT: {addr.phone}</div>
                      <div style={{ fontSize: 13.5, color: "var(--washi-ink-secondary)", lineHeight: 1.5 }}>
                        {formatFullAddress(addr)}
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", paddingTop: 10, borderTop: "1px solid var(--washi-warm)" }}>
                      {!isDef && (
                        <Button
                          size="sm"
                          variant="outline"
                          icon={<Star size={13} />}
                          onClick={() => void handleSetDefaultAddress(addr.id)}
                        >
                          Đặt mặc định
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<Edit3 size={13} />}
                        onClick={() => openEditAddress(addr)}
                      >
                        Chỉnh sửa
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        icon={<Trash2 size={13} />}
                        onClick={() => setDeleteTargetId(addr.id)}
                      >
                        Xóa
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>
      )}

      {/* TAB 3B: SELLER SHOP & BANK */}
      {activeTab === "shop" && role === "SELLER" && (
        <form onSubmit={handleSaveShop} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <SectionCard
            title="Thông tin Cửa hàng Công khai"
            subtitle="Hiển thị trên trang chi tiết sản phẩm để người mua dễ nhận diện và tin tưởng gian hàng của bạn."
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <FormField label="Tên cửa hàng / Nghệ danh gian hàng" htmlFor="shop-name" required>
                <Input
                  id="shop-name"
                  value={shopForm.shopName}
                  onChange={(e) => setShopForm((s) => ({ ...s, shopName: e.target.value }))}
                  placeholder="Ví dụ: Torii Vintage Archive"
                />
              </FormField>

              <FormField label="Giới thiệu cửa hàng" htmlFor="shop-desc">
                <Textarea
                  id="shop-desc"
                  rows={3}
                  value={shopForm.shopDescription}
                  onChange={(e) => setShopForm((s) => ({ ...s, shopDescription: e.target.value }))}
                  placeholder="Chuyên sưu tầm đồng hồ cổ, máy ảnh film và phụ kiện nguyên bản..."
                />
              </FormField>

              <FormField label="Tóm tắt chính sách đổi trả riêng của cửa hàng" htmlFor="shop-return">
                <Textarea
                  id="shop-return"
                  rows={2}
                  value={shopForm.returnPolicySummary}
                  onChange={(e) => setShopForm((s) => ({ ...s, returnPolicySummary: e.target.value }))}
                  placeholder="Cam kết mô tả đúng tình trạng thực tế, hỗ trợ đồng kiểm và bảo vệ hậu mãi 7 ngày theo quy định sàn."
                />
              </FormField>
            </div>
          </SectionCard>

          <SectionCard
            title="Tài khoản Ngân hàng nhận giải ngân (Nội bộ)"
            subtitle="Thông tin bảo mật chỉ dùng để đối soát chuyển khoản doanh thu bán hàng và hoàn cọc cho bạn."
          >
            <div className="ak-form-grid-2">
              <FormField label="Tên ngân hàng" htmlFor="bank-name">
                <Input
                  id="bank-name"
                  value={shopForm.bankName}
                  onChange={(e) => setShopForm((s) => ({ ...s, bankName: e.target.value }))}
                  placeholder="Vietcombank / Techcombank / MB Bank..."
                />
              </FormField>

              <FormField label="Tên chủ tài khoản (Không dấu)" htmlFor="bank-holder">
                <Input
                  id="bank-holder"
                  value={shopForm.bankAccountHolder}
                  onChange={(e) => setShopForm((s) => ({ ...s, bankAccountHolder: e.target.value }))}
                  placeholder="NGUYEN VAN A"
                />
              </FormField>

              <FormField
                label="Số tài khoản ngân hàng mới"
                htmlFor="bank-number"
                hint={
                  profile.maskedBankAccountNumber
                    ? `Số tài khoản hiện tại đang được bảo vệ: ${profile.maskedBankAccountNumber}. Chỉ nhập nếu bạn muốn thay đổi.`
                    : "Nhập số tài khoản ngân hàng chính chủ trùng khớp hồ sơ định danh."
                }
              >
                <Input
                  id="bank-number"
                  value={shopForm.bankAccountNumber}
                  onChange={(e) => setShopForm((s) => ({ ...s, bankAccountNumber: e.target.value }))}
                  placeholder={profile.maskedBankAccountNumber || "Nhập số tài khoản nhận tiền"}
                />
              </FormField>

              <div style={{ display: "flex", alignItems: "center" }}>
                <div
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    background: "var(--washi-gold-soft)",
                    border: "1px solid var(--washi-gold-soft)",
                    fontSize: 12.5,
                    color: "var(--washi-gold)",
                    lineHeight: 1.5,
                  }}
                >
                  <CreditCard size={15} style={{ display: "inline", verticalAlign: "text-bottom", marginRight: 6 }} />
                  Mỗi lần cập nhật số tài khoản ngân hàng đều được ghi nhận trong Nhật ký bảo mật để chống thay đổi trái phép.
                </div>
              </div>
            </div>

            <div style={{ marginTop: 20, display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <Button type="submit" loading={shopSaving} disabled={!isShopDirty}>
                Lưu hồ sơ Cửa hàng & Ngân hàng
              </Button>
            </div>
          </SectionCard>
        </form>
      )}

      {/* TAB 3C: STAFF PERMISSIONS & WORK LOG */}
      {activeTab === "permissions" && role === "STAFF" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <SectionCard
            title="Phạm vi Quyền hạn được cấp (Chỉ đọc)"
            subtitle="Nhóm nghiệp vụ và quyền thao tác thực tế do Quản trị viên hệ thống phân công."
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
              {(summary?.effectivePermissions || []).length > 0 ? (
                summary!.effectivePermissions.map((perm) => (
                  <StatusBadge key={perm} visual={{ label: perm, tone: "info" }} />
                ))
              ) : (
                <span className="ak-field-hint">Chưa có quyền chuyên biệt nào được gắn trực tiếp.</span>
              )}
            </div>
          </SectionCard>

          <SectionCard
            title="Lịch sử Tác nghiệp Gần đây"
            subtitle="Các hồ sơ kiểm duyệt, vận hành, thẩm định và hỗ trợ bạn đã tiếp nhận."
          >
            {summary?.recentTaskHistory && summary.recentTaskHistory.length > 0 ? (
              <TableScroll className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Loại tác vụ</th>
                      <th>Nhóm nghiệp vụ</th>
                      <th>Mã hồ sơ</th>
                      <th>Trạng thái</th>
                      <th>Quyết định</th>
                      <th>Cập nhật</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.recentTaskHistory.map((t) => (
                      <tr key={t.id}>
                        <td>{mapTaskTypeLabel(t.taskType)}</td>
                        <td>{mapStaffGroupLabel(t.permissionGroup).title}</td>
                        <td><code>{t.resourceId}</code></td>
                        <td><StatusBadge visual={mapTaskStatus(t.status)} /></td>
                        <td>{t.resolutionAction ? text(t.resolutionAction) : "Đang chờ xử lý"}</td>
                        <td>{formatDateTime(t.updatedAt || t.claimedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableScroll>
            ) : (
              <EmptyState
                title="Chưa có lịch sử tác nghiệp"
                description="Khi bạn nhận và xử lý hồ sơ tại Trung tâm Vận hành, lịch sử sẽ được ghi nhận tại đây."
              />
            )}
          </SectionCard>
        </div>
      )}

      {/* TAB 3D: ADMIN PERSONAL AUDIT LOG */}
      {activeTab === "audit" && role === "ADMIN" && (
        <SectionCard
          title="Nhật ký Kiểm toán Hành động Quản trị"
          subtitle="Theo dõi các thay đổi bạn đã thực hiện đối với tài khoản, danh mục, chính sách và quy định hệ thống."
          action={
            <div style={{ position: "relative", minWidth: 240 }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--washi-ink-muted)" }} />
              <Input
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Lọc theo hành động hoặc chi tiết..."
                style={{ paddingLeft: 32 }}
              />
            </div>
          }
        >
          {filteredAdminAudit.length > 0 ? (
            <TableScroll className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Thời gian</th>
                    <th>Hành động</th>
                    <th>Đối tượng</th>
                    <th>Chi tiết</th>
                    <th>IP</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAdminAudit.map((log) => (
                    <tr key={log.id}>
                      <td>{formatDateTime(log.createdAt)}</td>
                      <td><StatusBadge visual={{ label: log.action, tone: "info" }} /></td>
                      <td>{log.targetType} #{log.targetId}</td>
                      <td>{stripTechnicalCodes(log.details) || "—"}</td>
                      <td>{log.ipAddress || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
          ) : (
            <EmptyState
              title="Không có bản ghi kiểm toán phù hợp"
              description="Chưa phát sinh hành động quản trị nào khớp với từ khóa tìm kiếm."
            />
          )}
        </SectionCard>
      )}

      {/* TAB 4: SECURITY & SESSIONS */}
      {activeTab === "security" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <SectionCard
            title="Đổi mật khẩu tài khoản"
            subtitle={
              profile.passwordChangedAt
                ? `Lần đổi mật khẩu gần nhất: ${formatDateTime(profile.passwordChangedAt)}`
                : "Khuyến nghị sử dụng mật khẩu mạnh gồm chữ hoa, chữ thường và số."
            }
          >
            <form onSubmit={handleChangePassword} style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 520 }}>
              <FormField label="Mật khẩu hiện tại" htmlFor="sec-cur-pass" required>
                <PasswordInput
                  id="sec-cur-pass"
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))}
                  autoComplete="current-password"
                />
              </FormField>
              <FormField label="Mật khẩu mới (tối thiểu 8 ký tự)" htmlFor="sec-new-pass" required>
                <PasswordInput
                  id="sec-new-pass"
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))}
                  autoComplete="new-password"
                />
              </FormField>
              <FormField label="Xác nhận mật khẩu mới" htmlFor="sec-confirm-pass" required>
                <PasswordInput
                  id="sec-confirm-pass"
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                  autoComplete="new-password"
                />
              </FormField>
              {passwordError && (
                <div className="ak-field-error" role="alert" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <AlertTriangle size={15} /> {passwordError}
                </div>
              )}
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <Button type="submit" icon={<KeyRound size={15} />} loading={passwordSaving}>
                  Cập nhật mật khẩu
                </Button>
                <Button
                  variant="outline"
                  icon={<LogOut size={15} />}
                  onClick={() => void run({ type: "logout" }).catch(() => {})}
                >
                  Đăng xuất thiết bị hiện tại
                </Button>
              </div>
            </form>
          </SectionCard>

          <SectionCard
            title="Phiên đăng nhập đang hoạt động"
            subtitle="Nếu phát hiện thiết bị lạ, hãy thu hồi quyền truy cập ngay lập tức."
          >
            {sessions.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    style={{
                      padding: 14,
                      borderRadius: 8,
                      background: "var(--washi-warm)",
                      border: "1px solid var(--washi-border)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                      <Smartphone size={18} style={{ color: s.revoked ? "var(--washi-ink-muted)" : "var(--washi-info)", marginTop: 2 }} />
                      <div>
                        <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--washi-ink)" }}>
                          {s.deviceInfo || "Trình duyệt Web"}
                        </div>
                        <div style={{ fontSize: 12.5, color: "var(--washi-ink-secondary)", marginTop: 2 }}>
                          IP: {s.ipAddress || "Không rõ"} · Đăng nhập: {formatDateTime(s.createdAt)} · Hết hạn: {formatDateTime(s.expiresAt)}
                        </div>
                      </div>
                    </div>
                    {s.revoked ? (
                      <StatusBadge visual={{ label: "Đã thu hồi", tone: "neutral" }} />
                    ) : (
                      <Button size="sm" variant="danger" onClick={() => setRevokeTargetId(s.id)}>
                        Thu hồi phiên
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="Không có phiên làm việc nào đang lưu"
                description="Các phiên đăng nhập được cấp token làm mới sẽ hiển thị tại đây."
              />
            )}
          </SectionCard>

          <SectionCard
            title="Hoạt động Bảo mật Gần đây"
            subtitle="Ghi nhận đăng nhập, đổi mật khẩu và các sự kiện an toàn tài khoản."
          >
            {securityEvents.length > 0 ? (
              <TableScroll className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Thời gian</th>
                      <th>Sự kiện</th>
                      <th>Địa chỉ IP</th>
                      <th>Chi tiết</th>
                    </tr>
                  </thead>
                  <tbody>
                    {securityEvents.map((ev) => (
                      <tr key={ev.id}>
                        <td>{formatDateTime(ev.createdAt)}</td>
                        <td><StatusBadge visual={mapSecurityEventType(ev.eventType)} /></td>
                        <td>{ev.ipAddress || "—"}</td>
                        <td>{stripTechnicalCodes(ev.details) || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableScroll>
            ) : (
              <EmptyState title="Chưa có nhật ký bảo mật nào" />
            )}
          </SectionCard>
        </div>
      )}

      {/* TAB 5: SETTINGS & POLICIES */}
      {activeTab === "settings" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <SectionCard
            title={
              role === "ADMIN"
                ? "Tùy chọn thông báo quản trị"
                : role === "STAFF"
                  ? "Tùy chọn thông báo tác nghiệp"
                  : role === "SELLER"
                    ? "Tùy chọn thông báo gian hàng"
                    : "Tùy chọn Nhận thông báo"
            }
            subtitle={
              role === "ADMIN"
                ? "Thiết lập kênh cảnh báo kiểm toán, phân quyền và thay đổi cấu hình hệ thống Torii."
                : role === "STAFF"
                  ? "Quản lý thông báo hàng đợi nghiệp vụ, hạn mức thời gian xử lý và bảo mật nội bộ."
                  : role === "SELLER"
                    ? "Quản lý thông báo đơn hàng mới, kết quả kiểm duyệt sản phẩm và phiên đấu giá ký gửi."
                    : "Quản lý loại thông báo bạn muốn nhận từ hệ thống giao dịch Torii."
            }
            action={
              <Button size="sm" loading={prefsSaving} onClick={() => void handleSavePreferences()}>
                Lưu cài đặt thông báo
              </Button>
            }
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {(
                role === "ADMIN"
                  ? [
                      {
                        key: "notifOrderUpdates" as const,
                        title: "Cảnh báo kiểm toán & phân quyền hệ thống",
                        desc: "Thông báo khi có thay đổi nhóm nhân sự, cấp hoặc thu hồi quyền thao tác và nhật ký kiểm toán quan trọng.",
                        locked: false,
                      },
                      {
                        key: "notifAuctionBids" as const,
                        title: "Biến động chính sách & vận hành sàn",
                        desc: "Thông báo khi có phiên bản chính sách mới được kích hoạt hoặc sự cố vận hành cần giám sát.",
                        locked: false,
                      },
                      {
                        key: "notifSecurityAlerts" as const,
                        title: "Cảnh báo bảo mật tài khoản quản trị",
                        desc: "Tùy chọn bảo mật bắt buộc và luôn được lưu ở trạng thái bật.",
                        locked: true,
                      },
                    ]
                  : role === "STAFF"
                    ? [
                        {
                          key: "notifOrderUpdates" as const,
                          title: "Cảnh báo hàng đợi & công việc được phân công",
                          desc: "Thông báo khi có hồ sơ kiểm duyệt, ký gửi, vận đơn hoặc khiếu nại thuộc nhóm nghiệp vụ của bạn.",
                          locked: false,
                        },
                        {
                          key: "notifAuctionBids" as const,
                          title: "Cảnh báo thời hạn xử lý (SLA) & phiên khẩn cấp",
                          desc: "Nhắc việc khi hồ sơ sắp quá hạn xử lý hoặc phiên đấu giá có biến động cần kiểm tra.",
                          locked: false,
                        },
                        {
                          key: "notifSecurityAlerts" as const,
                          title: "Cảnh báo bảo mật tài khoản nội bộ",
                          desc: "Tùy chọn bảo mật bắt buộc và luôn được lưu ở trạng thái bật.",
                          locked: true,
                        },
                      ]
                    : role === "SELLER"
                      ? [
                          {
                            key: "notifOrderUpdates" as const,
                            title: "Đơn hàng mới & tiến độ bàn giao vận chuyển",
                            desc: "Thông báo khi có đơn hàng mới cần xác nhận, tạo vận đơn GHN hoặc đối soát giải ngân.",
                            locked: false,
                          },
                          {
                            key: "notifAuctionBids" as const,
                            title: "Kiểm duyệt vật phẩm, ký gửi & phiên đấu giá",
                            desc: "Thông báo kết quả thẩm định sản phẩm, lịch mở phiên đấu giá và kết quả chốt phiên của shop.",
                            locked: false,
                          },
                          {
                            key: "notifSecurityAlerts" as const,
                            title: "Cảnh báo bảo mật tài khoản người bán",
                            desc: "Tùy chọn bảo mật bắt buộc và luôn được lưu ở trạng thái bật.",
                            locked: true,
                          },
                        ]
                      : [
                          {
                            key: "notifOrderUpdates" as const,
                            title: "Cập nhật đơn hàng & vận chuyển",
                            desc: "Thông báo khi đơn hàng được xác nhận, bàn giao vận chuyển hoặc giao thành công.",
                            locked: false,
                          },
                          {
                            key: "notifAuctionBids" as const,
                            title: "Biến động phiên đấu giá & tiền cọc",
                            desc: "Thông báo khi có lượt trả giá cao hơn, sắp kết thúc phiên hoặc hoàn trả tiền cọc.",
                            locked: false,
                          },
                          {
                            key: "notifSecurityAlerts" as const,
                            title: "Cảnh báo bảo mật tài khoản",
                            desc: "Tùy chọn bảo mật bắt buộc và luôn được lưu ở trạng thái bật.",
                            locked: true,
                          },
                          {
                            key: "notifPromotions" as const,
                            title: "Tin tức sưu tầm & phiên nổi bật",
                            desc: "Thông tin các đợt đấu giá tuyển chọn và bản tin từ sàn.",
                            locked: false,
                          },
                        ]
              ).map((item) => (
                <label
                  key={item.key}
                  style={{
                    margin: 0,
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: 16,
                    padding: 14,
                    borderRadius: 8,
                    background: "var(--washi-warm)",
                    border: "1px solid var(--washi-border)",
                    cursor: item.locked ? "default" : "pointer",
                  }}
                >
                  <div style={{ display: "flex", gap: 10 }}>
                    <Bell size={17} style={{ color: item.locked ? "var(--washi-gold)" : "var(--washi-ink-secondary)", marginTop: 2, flexShrink: 0 }} />
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <span style={{ fontSize: 14, fontWeight: 600, color: "var(--washi-ink)" }}>{item.title}</span>
                        {item.locked && (
                          <StatusBadge visual={{ label: "Bắt buộc", tone: "warning" }} />
                        )}
                      </div>
                      <div style={{ fontSize: 12.5, color: "var(--washi-ink-secondary)", marginTop: 2 }}>{item.desc}</div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={item.locked ? true : prefsForm[item.key]}
                    disabled={item.locked}
                    aria-label={item.title}
                    onChange={(e) => {
                      if (item.locked) return;
                      setPrefsForm((p) => ({ ...p, [item.key]: e.target.checked }));
                    }}
                    style={{ width: 18, height: 18, accentColor: "var(--washi-vermilion)", marginTop: 2, flexShrink: 0 }}
                  />
                </label>
              ))}
            </div>
          </SectionCard>

          <SectionCard
            title={
              role === "ADMIN"
                ? "Tổng quan quản trị chính sách hệ thống"
                : role === "STAFF"
                  ? "Quy tắc vận hành nội bộ & tuân thủ nghiệp vụ"
                  : "Chính sách & Điều khoản áp dụng"
            }
            subtitle={
              role === "ADMIN"
                ? `Toàn bộ ${policies.length} văn bản chính sách và quy tắc vận hành đang hiệu lực trên nền tảng Torii.`
                : role === "STAFF"
                  ? "Quy chế bảo mật dữ liệu và tiêu chuẩn xử lý tác nghiệp dành cho nhân sự vận hành."
                  : "Các quy định giao dịch, đấu giá và cam kết tuân thủ áp dụng cho tài khoản của bạn."
            }
            action={
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {role === "ADMIN" && (
                  <Link to="/admin" className="ak-btn ak-btn-primary ak-btn-sm">
                    Quản trị chính sách <ArrowUpRight size={14} />
                  </Link>
                )}
                <Link to="/terms" className="ak-btn ak-btn-outline ak-btn-sm">
                  Xem toàn bộ chính sách <ArrowUpRight size={14} />
                </Link>
              </div>
            }
          >
            {(() => {
              const isInternalCode = (code?: string) => (code || "").toUpperCase().startsWith("INTERNAL_");
              const isSellerCode = (code?: string) =>
                ["SELLER_RULES", "CONSIGNMENT_POLICY"].includes((code || "").toUpperCase());
              const isBuyerOnlyCode = (code?: string) =>
                ["BUYER_RULES", "PAYMENT_POLICY", "CANCELLATION_POLICY"].includes((code || "").toUpperCase());
              const scopeLabel = (code?: string) => {
                if (isInternalCode(code)) return "Nội bộ nhân sự";
                if (isSellerCode(code)) return "Người bán & Ký gửi";
                if (isBuyerOnlyCode(code)) return "Người mua";
                return "Dùng chung toàn sàn";
              };

              const staffPolicies = policies.filter((p) => isInternalCode(p.policyCode));
              const roleRelevantPolicies = policies.filter((p) => {
                if (role === "SELLER") return !isInternalCode(p.policyCode) && !isBuyerOnlyCode(p.policyCode);
                if (role === "BUYER") return !isInternalCode(p.policyCode) && !isSellerCode(p.policyCode);
                return true;
              });

              if (role === "ADMIN") {
                const publicCount = policies.filter(
                  (p) => !isInternalCode(p.policyCode) && !isSellerCode(p.policyCode)
                ).length;
                const sellerCount = policies.filter((p) => isSellerCode(p.policyCode)).length;
                const internalCount = staffPolicies.length;
                return (
                  <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                    <div className="ak-stat-grid">
                      <div style={{ padding: 14, borderRadius: 8, background: "var(--washi-warm)", border: "1px solid var(--washi-border)" }}>
                        <div style={{ fontSize: 12, color: "var(--washi-ink-secondary)" }}>Chính sách công khai &amp; Người mua</div>
                        <div style={{ fontSize: 22, fontWeight: 700, color: "var(--washi-ink)", marginTop: 4 }}>{publicCount} văn bản</div>
                      </div>
                      <div style={{ padding: 14, borderRadius: 8, background: "var(--washi-warm)", border: "1px solid var(--washi-border)" }}>
                        <div style={{ fontSize: 12, color: "var(--washi-ink-secondary)" }}>Quy định Người bán &amp; Ký gửi</div>
                        <div style={{ fontSize: 22, fontWeight: 700, color: "var(--washi-ink)", marginTop: 4 }}>{sellerCount} văn bản</div>
                      </div>
                      <div style={{ padding: 14, borderRadius: 8, background: "var(--washi-warm)", border: "1px solid var(--washi-border)" }}>
                        <div style={{ fontSize: 12, color: "var(--washi-ink-secondary)" }}>Quy chuẩn Nội bộ Staff</div>
                        <div style={{ fontSize: 22, fontWeight: 700, color: "var(--washi-ink)", marginTop: 4 }}>{internalCount} văn bản</div>
                      </div>
                    </div>
                    {policies.length > 0 && (
                      <TableScroll className="table-wrap">
                        <table>
                          <thead>
                            <tr>
                              <th>Chính sách</th>
                              <th>Phiên bản</th>
                              <th>Nhóm áp dụng</th>
                              <th>Trạng thái</th>
                            </tr>
                          </thead>
                          <tbody>
                            {policies.slice(0, 8).map((doc) => (
                              <tr key={doc.policyCode}>
                                <td>{doc.title}</td>
                                <td><span className="mono">{doc.latestVersionTag || "v1.0"}</span></td>
                                <td>{scopeLabel(doc.policyCode)}</td>
                                <td><StatusBadge visual={{ label: "Đang hiệu lực", tone: "success" }} /></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </TableScroll>
                    )}
                  </div>
                );
              }

              if (role === "STAFF") {
                const groupsList = summary?.staffGroups || profile.staffGroups || [];
                return (
                  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <div style={{ padding: 14, borderRadius: 8, background: "var(--washi-warm)", border: "1px solid var(--washi-border)", fontSize: 13.5, color: "var(--washi-ink)", lineHeight: 1.6 }}>
                      <strong style={{ color: "var(--washi-ink)", display: "block", marginBottom: 4 }}>
                        Phạm vi tuân thủ nghiệp vụ hiện tại:
                      </strong>
                      {groupsList.length > 0
                        ? `Bạn thuộc bộ phận ${groupsList.map((g) => mapStaffGroupLabel(g).title).join(", ")}. Mọi thao tác phê duyệt, đối soát hoặc hủy phiên đều được lưu dấu kiểm toán tự động.`
                        : "Tài khoản nhân sự chịu sự điều chỉnh của bộ quy tắc vận hành nội bộ Torii và cam kết bảo mật thông tin người dùng."}
                    </div>
                    {staffPolicies.length > 0 ? (
                      <TableScroll className="table-wrap">
                        <table>
                          <thead>
                            <tr>
                              <th>Quy chuẩn nội bộ</th>
                              <th>Phiên bản</th>
                              <th>Hiệu lực</th>
                            </tr>
                          </thead>
                          <tbody>
                            {staffPolicies.map((doc) => (
                              <tr key={doc.policyCode}>
                                <td>{doc.title}</td>
                                <td><span className="mono">{doc.latestVersionTag || "v1.0"}</span></td>
                                <td><StatusBadge visual={{ label: "Đang áp dụng", tone: "info" }} /></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </TableScroll>
                    ) : (
                      <p style={{ margin: 0, fontSize: 13, color: "var(--washi-ink-secondary)" }}>
                        Xem chi tiết quy trình nội bộ tại <Link to="/terms">Cổng Chính sách nền tảng</Link>.
                      </p>
                    )}
                  </div>
                );
              }

              if (acceptances.length > 0) {
                return (
                  <TableScroll className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Chính sách</th>
                          <th>Phiên bản</th>
                          <th>Vai trò áp dụng</th>
                          <th>Thời điểm xác nhận</th>
                        </tr>
                      </thead>
                      <tbody>
                        {acceptances.map((acc) => {
                          const doc = policies.find((p) => p.policyCode === acc.policyCode);
                          return (
                            <tr key={acc.id}>
                              <td>{doc?.title || "Điều khoản & Chính sách Sàn Torii"}</td>
                              <td><StatusBadge visual={{ label: `Phiên bản ${acc.versionTag}`, tone: "success" }} /></td>
                              <td>{mapRoleLabel(acc.applicableRole)}</td>
                              <td>{formatDateTime(acc.acceptedAt)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </TableScroll>
                );
              }

              if (roleRelevantPolicies.length > 0) {
                return (
                  <TableScroll className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Chính sách áp dụng</th>
                          <th>Phiên bản</th>
                          <th>Phạm vi</th>
                          <th>Trạng thái</th>
                        </tr>
                      </thead>
                      <tbody>
                        {roleRelevantPolicies.slice(0, 6).map((doc) => (
                          <tr key={doc.policyCode}>
                            <td>{doc.title}</td>
                            <td><span className="mono">{doc.latestVersionTag || "v1.0"}</span></td>
                            <td>{scopeLabel(doc.policyCode)}</td>
                            <td><StatusBadge visual={{ label: "Hiệu lực mặc định", tone: "info" }} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableScroll>
                );
              }

              return (
                <EmptyState
                  icon={<CheckCircle2 size={26} />}
                  title="Chưa có dữ liệu chính sách cho vai trò này"
                  description="Bạn có thể xem toàn bộ quy định giao dịch, đấu giá và bảo vệ người dùng tại trang Chính sách nền tảng."
                  action={
                    <Link to="/terms" className="ak-btn ak-btn-secondary ak-btn-sm">
                      Mở trang Chính sách nền tảng
                    </Link>
                  }
                />
              );
            })()}
          </SectionCard>
        </div>
      )}

      {/* Address Add/Edit Modal */}
      <Dialog
        open={addressDialogOpen}
        title={editingAddressId ? "Chỉnh sửa địa chỉ nhận hàng" : "Thêm địa chỉ nhận hàng mới"}
        description="Thông tin này sẽ dùng để giao nhận đơn hàng và vật phẩm thắng đấu giá."
        onClose={() => setAddressDialogOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setAddressDialogOpen(false)} disabled={addressSaving}>
              Hủy
            </Button>
            <Button type="submit" form="buyer-address-form" loading={addressSaving}>
              {editingAddressId ? "Cập nhật địa chỉ" : "Lưu địa chỉ mới"}
            </Button>
          </>
        }
      >
        <form id="buyer-address-form" onSubmit={handleSaveAddress} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="ak-form-grid-2">
            <FormField label="Họ và tên người nhận" htmlFor="addr-recipient" required error={addressErrors.recipientName}>
              <Input
                id="addr-recipient"
                value={addressForm.recipientName}
                onChange={(e) => setAddressForm((a) => ({ ...a, recipientName: e.target.value }))}
                placeholder="Nguyễn Văn A"
              />
            </FormField>
            <FormField label="Số điện thoại" htmlFor="addr-phone" required error={addressErrors.phone}>
              <Input
                id="addr-phone"
                type="tel"
                value={addressForm.phone}
                onChange={(e) => setAddressForm((a) => ({ ...a, phone: e.target.value }))}
                placeholder="0912345678"
              />
            </FormField>
          </div>

          {!MOCK_MODE && <button type="button" className="text-button" onClick={() => setUseGhnAddress(active => !active)}>
            {useGhnAddress ? "Nhập địa chỉ theo văn bản" : "Chọn địa chỉ từ danh mục GHN"}
          </button>}
          {useGhnAddress ? (
            <>
              <GhnAddressPicker value={addressForm} onChange={selection => setAddressForm(current => ({ ...current, ...selection }))} />
              {addressErrors.ghn && <p role="alert">{addressErrors.ghn}</p>}
            </>
          ) : <>
          <div className="ak-form-grid-2">
            <FormField label="Tỉnh / Thành phố" htmlFor="addr-province" required error={addressErrors.province}>
              <Input
                id="addr-province"
                value={addressForm.province}
                onChange={(e) => setAddressForm((a) => ({ ...a, province: e.target.value }))}
                placeholder="TP. Hồ Chí Minh"
              />
            </FormField>
            <FormField label="Quận / Huyện" htmlFor="addr-district" required error={addressErrors.district}>
              <Input
                id="addr-district"
                value={addressForm.district}
                onChange={(e) => setAddressForm((a) => ({ ...a, district: e.target.value }))}
                placeholder="Quận 1"
              />
            </FormField>
          </div>

            <FormField label="Phường / Xã" htmlFor="addr-ward" required error={addressErrors.ward}>
              <Input
                id="addr-ward"
                value={addressForm.ward}
                onChange={(e) => setAddressForm((a) => ({ ...a, ward: e.target.value }))}
                placeholder="Phường Bến Nghé"
              />
            </FormField>
          </>}
          <div className="ak-form-grid-2">
            <FormField label="Loại địa chỉ" htmlFor="addr-type">
              <Select
                id="addr-type"
                value={addressForm.addressType}
                onChange={(e) => setAddressForm((a) => ({ ...a, addressType: e.target.value }))}
              >
                <option value="HOME">Nhà riêng</option>
                <option value="OFFICE">Văn phòng</option>
                <option value="OTHER">Khác</option>
              </Select>
            </FormField>
          </div>

          <FormField label="Số nhà, tên đường cụ thể" htmlFor="addr-street" required error={addressErrors.streetAddress}>
            <Input
              id="addr-street"
              value={addressForm.streetAddress}
              onChange={(e) => setAddressForm((a) => ({ ...a, streetAddress: e.target.value }))}
              placeholder="Số 123 Đường Lê Lợi"
            />
          </FormField>

          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13.5, color: "var(--washi-ink)", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={addressForm.isDefault}
              onChange={(e) => setAddressForm((a) => ({ ...a, isDefault: e.target.checked }))}
              style={{ accentColor: "var(--washi-vermilion)", width: 16, height: 16 }}
            />
            <span>Đặt làm địa chỉ nhận hàng mặc định</span>
          </label>
        </form>
      </Dialog>

      {/* Confirm Delete Address */}
      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        title="Xóa địa chỉ nhận hàng"
        message="Bạn có chắc chắn muốn xóa địa chỉ này khỏi sổ địa chỉ? Thao tác này không làm thay đổi các đơn hàng đã đặt trước đó."
        confirmLabel="Xóa địa chỉ"
        danger
        loading={deletingAddress}
        onConfirm={() => void handleConfirmDeleteAddress()}
        onCancel={() => setDeleteTargetId(null)}
      />

      {/* Confirm Revoke Session */}
      <ConfirmDialog
        open={Boolean(revokeTargetId)}
        title="Thu hồi phiên đăng nhập"
        message="Thiết bị sử dụng phiên này sẽ không thể tự động gia hạn đăng nhập nữa. Bạn có muốn tiếp tục?"
        confirmLabel="Thu hồi ngay"
        danger
        loading={revokingSession}
        onConfirm={() => void handleRevokeSession()}
        onCancel={() => setRevokeTargetId(null)}
      />

      {/* Confirm Unsaved Tab Switch */}
      <ConfirmDialog
        open={Boolean(pendingTab)}
        title="Thay đổi chưa được lưu"
        message="Bạn đang có chỉnh sửa chưa lưu trong mục hiện tại. Nếu chuyển sang mục khác, những thay đổi chưa lưu sẽ bị bỏ qua."
        confirmLabel="Bỏ thay đổi và chuyển mục"
        cancelLabel="Ở lại chỉnh sửa"
        danger
        onConfirm={() => {
          const next = pendingTab!;
          setPendingTab(null);
          applyTabChange(next);
        }}
        onCancel={() => setPendingTab(null)}
      />

      {/* Confirm Remove Avatar */}
      <ConfirmDialog
        open={confirmRemoveAvatar}
        title="Gỡ ảnh đại diện"
        message="Bạn có chắc chắn muốn gỡ ảnh đại diện hiện tại và quay về biểu tượng chữ cái mặc định?"
        confirmLabel="Gỡ ảnh"
        danger
        loading={avatarSaving}
        onConfirm={() => {
          setConfirmRemoveAvatar(false);
          void handleSaveAvatar("");
        }}
        onCancel={() => setConfirmRemoveAvatar(false)}
      />
    </main>
  );
}

export default ProfilePage;
