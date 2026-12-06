import { paginate } from "../../../shared/presentation/pagination";
import { PageNavigation } from "../../../shared/ui/PageNavigation";
import { TableScroll } from "../../../shared/ui/TableScroll";
import { InventoryThumbnail } from "../../../components/common/InventoryThumbnail";
import { useState, useEffect, useCallback } from "react";
import { useLab, useUser } from "../../../lab/store";
import { Badge, money, PageHead, Modal, text } from "../../../lab/ui";
import { mapTaskTypeLabel } from "../../../shared/presentation/statusMapper";
import { sprintBApi, type StaffTaskDTO, type StaffGroupStatsDTO, type ProductResponseDTO } from "../../../services/api/sprintBApi";
import { sprintCApi, type ConsignmentResponseDTO, type SchedulingEligibilityDTO } from "../../../services/api/sprintCApi";
import { auctionApi, type AuctionDTO } from "../../../services/api/auctionApi";
import { CUSTODY_LABELS, INSPECTION_LABELS, warehouseApi, type AuctionReadinessDTO } from "../../../services/api/warehouseApi";
import { MOCK_MODE } from "../../../lab/services/labService";

const fieldStyle = {
  padding: "9px 12px",
  background: "var(--washi-warm)",
  border: "1px solid var(--washi-border)",
  borderRadius: "6px",
  color: "var(--washi-ink)",
  fontSize: "0.9rem",
} as const;

export function AuctionStaffCenter() {
  const { notify } = useLab();
  const u = useUser();

  const [tab, setTabState] = useState<"consignments" | "auctions" | "tasks">("consignments");
  const [consPage, setConsPage] = useState(1);
  const [aucPage, setAucPage] = useState(1);
  const [taskPage, setTaskPage] = useState(1);
  const PAGE_SIZE = 15;
  const [queueSearch, setQueueSearch] = useState("");
  const [queueStatus, setQueueStatus] = useState("ALL");
  const [consignments, setConsignments] = useState<ConsignmentResponseDTO[]>([]);
  const [auctions, setAuctions] = useState<AuctionDTO[]>([]);
  const [tasks, setTasks] = useState<StaffTaskDTO[]>([]);
  const [stats, setStats] = useState<StaffGroupStatsDTO | null>(null);
  const [productsById, setProductsById] = useState<Record<string, ProductResponseDTO>>({});
  const [readinessByCrId, setReadinessByCrId] = useState<Record<string, AuctionReadinessDTO>>({});
  const [loading, setLoading] = useState<boolean>(!MOCK_MODE);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const setTab = (next: typeof tab) => { setTabState(next); setQueueSearch(""); setQueueStatus("ALL"); setConsPage(1); setAucPage(1); setTaskPage(1); };

  // Proposal Modal
  const [proposalTarget, setProposalTarget] = useState<ConsignmentResponseDTO | null>(null);
  const [marketValuation, setMarketValuation] = useState<number>(2000000);
  const [startingPrice, setStartingPrice] = useState<number>(1000000);
  const [reservePrice, setReservePrice] = useState<number>(1500000);
  const [buyNowPrice, setBuyNowPrice] = useState<number>(0);
  const [appraiserNotes, setAppraiserNotes] = useState<string>("");

  // Premium Editorial Modal
  const [premiumTarget, setPremiumTarget] = useState<ConsignmentResponseDTO | null>(null);
  const [premiumTitle, setPremiumTitle] = useState<string>("");
  const [premiumDesc, setPremiumDesc] = useState<string>("");

  // Schedule Modal
  const [scheduleTarget, setScheduleTarget] = useState<ConsignmentResponseDTO | null>(null);
  const [eligibility, setEligibility] = useState<SchedulingEligibilityDTO | null>(null);
  const [startOffsetMinutes, setStartOffsetMinutes] = useState<number>(0);
  const [durationHours, setDurationHours] = useState<number>(24);

  // Cancel Auction Modal
  const [cancelTarget, setCancelTarget] = useState<AuctionDTO | null>(null);
  const [cancelReason, setCancelReason] = useState<string>("");
  const [cancelEvidenceUrl, setCancelEvidenceUrl] = useState<string>("");
  const [modalError, setModalError] = useState<string>("");

  const hasPermission =
    u?.role === "ADMIN" || (u?.groups && u.groups.includes("AUCTION"));

  const loadData = useCallback(async () => {
    if (MOCK_MODE) return;
    setLoading(true);
    try {
      const [consRes, aucRes, taskRes, statRes, readyRes] = await Promise.allSettled([
        sprintCApi.staffGetConsignmentRequests(),
        auctionApi.getAuctions(),
        sprintBApi.getStaffGroupTasks("AUCTION"),
        sprintBApi.getStaffGroupStats("AUCTION"),
        warehouseApi.listAuctionReadiness(),
      ]);

      if (consRes.status === "fulfilled") {
        setConsignments(consRes.value);
        const ids = Array.from(new Set(consRes.value.map((c) => c.productId).filter(Boolean)));
        if (ids.length > 0) {
          const prods = await Promise.allSettled(ids.map((id) => sprintBApi.getProductDetails(id)));
          const next: Record<string, ProductResponseDTO> = {};
          prods.forEach((r, i) => {
            if (r.status === "fulfilled") next[ids[i]] = r.value;
          });
          setProductsById((prev) => ({ ...prev, ...next }));
        }
      }
      if (aucRes.status === "fulfilled") setAuctions(aucRes.value);
      if (taskRes.status === "fulfilled") setTasks(taskRes.value);
      if (statRes.status === "fulfilled") setStats(statRes.value);
      if (readyRes.status === "fulfilled") {
        const map: Record<string, AuctionReadinessDTO> = {};
        readyRes.value.forEach((r) => {
          map[r.consignmentRequestId] = r;
        });
        setReadinessByCrId(map);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const claimTask = async (task: StaffTaskDTO) => {
    setWorkingId(task.resourceId);
    try {
      await sprintBApi.claimTask(task.id);
      notify("Đã nhận nhiệm vụ.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Không nhận được nhiệm vụ.");
    } finally {
      await loadData();
      setWorkingId(null);
    }
  };

  const openProposalModal = (c: ConsignmentResponseDTO) => {
    const base = c.targetPrice || productsById[c.productId]?.price || 2000000;
    setProposalTarget(c);
    setMarketValuation(base);
    setStartingPrice(Math.max(100000, Math.round(base * 0.5)));
    setReservePrice(Math.max(100000, Math.round(base * 0.8)));
    setBuyNowPrice(0);
    setAppraiserNotes("");
    setModalError("");
  };

  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proposalTarget) return;
    if (reservePrice < startingPrice) {
      setModalError("Giá sàn bảo lưu phải lớn hơn hoặc bằng Giá khởi điểm.");
      return;
    }
    if (buyNowPrice > 0 && buyNowPrice <= reservePrice) {
      setModalError("Giá mua ngay (nếu có) phải lớn hơn Giá sàn bảo lưu.");
      return;
    }
    setWorkingId(proposalTarget.id);
    setModalError("");
    try {
      await sprintCApi.staffCreateProposal(proposalTarget.id, {
        marketValuation,
        startingPrice,
        reservePrice,
        buyNowPrice: buyNowPrice > 0 ? buyNowPrice : undefined,
        appraiserNotes: appraiserNotes.trim() || undefined,
      });
      notify("Đã phát hành đề xuất thẩm định giá cho người bán!");
      setProposalTarget(null);
      await loadData();
    } catch (err) {
      setModalError((err instanceof Error ? err.message : "") || "Không thể tạo đề xuất thẩm định giá.");
    } finally {
      setWorkingId(null);
    }
  };

  const openPremiumModal = (c: ConsignmentResponseDTO) => {
    setPremiumTarget(c);
    setPremiumTitle(c.premiumTitle || productsById[c.productId]?.name || "");
    setPremiumDesc(c.premiumDescription || "");
    setModalError("");
  };

  const handleSubmitPremium = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!premiumTarget) return;
    if (!premiumTitle.trim()) {
      setModalError("Tiêu đề biên tập đặc quyền là bắt buộc.");
      return;
    }
    setWorkingId(premiumTarget.id);
    setModalError("");
    try {
      await sprintCApi.staffUpdatePremiumContent(premiumTarget.id, {
        premiumTitle: premiumTitle.trim(),
        premiumDescription: premiumDesc.trim() || undefined,
      });
      notify("Đã cập nhật nội dung biên tập chuẩn Premium!");
      setPremiumTarget(null);
      await loadData();
    } catch (err) {
      setModalError((err instanceof Error ? err.message : "") || "Không thể cập nhật nội dung Premium.");
    } finally {
      setWorkingId(null);
    }
  };

  const openScheduleModal = async (c: ConsignmentResponseDTO) => {
    setScheduleTarget(c);
    setEligibility(null);
    setModalError("");
    try {
      const elig = await sprintCApi.staffCheckSchedulingEligibility(c.id);
      setEligibility(elig);
    } catch (err) {
      setModalError((err instanceof Error ? err.message : "") || "Không thể kiểm tra điều kiện lập lịch.");
    }
  };

  const handleScheduleAuction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleTarget) return;
    setWorkingId(scheduleTarget.id);
    setModalError("");
    try {
      const nowMs = Date.now();
      const opensAt = new Date(nowMs + Math.max(0, startOffsetMinutes) * 60000).toISOString();
      const endsAt = new Date(nowMs + (Math.max(0, startOffsetMinutes) + durationHours * 60) * 60000).toISOString();
      const created = await auctionApi.staffScheduleAuction({
        consignmentRequestId: scheduleTarget.id,
        opensAt,
        endsAt,
      });
      if (startOffsetMinutes === 0 && created.status === "SCHEDULED") {
        await auctionApi.staffActivateAuction(created.id);
        notify("Đã lập lịch và kích hoạt phiên đấu giá LIVE ngay lập tức!");
      } else {
        notify("Đã lập lịch phiên đấu giá thành công!");
      }
      setScheduleTarget(null);
      await loadData();
    } catch (err) {
      setModalError((err instanceof Error ? err.message : "") || "Không thể lập lịch phiên đấu giá.");
    } finally {
      setWorkingId(null);
    }
  };

  const handleAuctionLifecycle = async (auctionId: string, action: "activate" | "close") => {
    setWorkingId(auctionId);
    try {
      if (action === "activate") {
        await auctionApi.staffActivateAuction(auctionId);
        notify("Đã kích hoạt phiên đấu giá sang trạng thái ĐANG DIỄN RA.");
      } else {
        await auctionApi.staffCloseAuction(auctionId);
        notify("Đã chốt kết quả phiên đấu giá.");
      }
      await loadData();
    } catch (err) {
      notify((err instanceof Error ? err.message : "") || "Không thể cập nhật trạng thái phiên đấu giá.");
    } finally {
      setWorkingId(null);
    }
  };

  const handleCancelAuction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelTarget) return;
    if (cancelReason.trim().length < 5) {
      setModalError("Vui lòng nhập lý do hủy phiên tối thiểu 5 ký tự.");
      return;
    }
    setWorkingId(cancelTarget.id);
    setModalError("");
    try {
      await auctionApi.staffCancelAuction(cancelTarget.id, {
        reason: cancelReason.trim(),
        evidenceUrl: cancelEvidenceUrl.trim() || undefined,
      });
      notify("Đã hủy phiên đấu giá và hoàn cọc cho các khách hàng liên quan.");
      setCancelTarget(null);
      setCancelReason("");
      setCancelEvidenceUrl("");
      await loadData();
    } catch (err) {
      setModalError((err instanceof Error ? err.message : "") || "Không thể hủy phiên đấu giá.");
    } finally {
      setWorkingId(null);
    }
  };

  const sortedConsignments = [...consignments]
                .sort((a, b) => {
                  const priority = (c: ConsignmentResponseDTO) => {
                    const hasOpenTask = tasks.some(
                      (task) =>
                        task.resourceId === c.id &&
                        ["ONLINE_APPRAISAL", "PREMIUM_APPRAISAL"].includes(task.taskType) &&
                        task.status !== "COMPLETED",
                    );
                    if (["SUBMITTED", "PROPOSAL_PENDING"].includes(c.status) && hasOpenTask) return 0;
                    if (["SUBMITTED", "PROPOSAL_PENDING"].includes(c.status)) return 1;
                    if (c.schedulingEligible) return 2;
                    return 3;
                  };
                  return priority(a) - priority(b) || a.id.localeCompare(b.id);
                });
  const matchesQueue = (status: string, values: Array<string | undefined>) =>
    (queueStatus === "ALL" || status === queueStatus) && (!queueSearch.trim() || values.some(value => value?.toLowerCase().includes(queueSearch.trim().toLowerCase())));
  const consPagination = paginate(sortedConsignments.filter(c => matchesQueue(c.status, [c.id, c.productId, productsById[c.productId]?.name])), consPage, PAGE_SIZE);
  const auctionPagination = paginate(auctions.filter(a => matchesQueue(a.status, [a.id, a.productName])), aucPage, PAGE_SIZE);
  const taskPagination = paginate(tasks.filter(t => matchesQueue(t.status, [t.id, t.resourceId, mapTaskTypeLabel(t.taskType)])), taskPage, PAGE_SIZE);

  return (
    <main className="container section" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <PageHead
        eyebrow="BỘ PHẬN THẨM ĐỊNH & ĐẤU GIÁ (AUCTION)"
        title="Trung tâm Thẩm định Ký gửi & Điều hành Phiên Đấu giá"
        description="Phát hành đề xuất định giá theo phiên bản, biên tập nội dung hiện vật cao cấp và điều phối mở/chốt phiên đấu giá."
        action={
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            style={{
              padding: "9px 16px",
              borderRadius: "6px",
              border: "1px solid var(--washi-border)",
              background: "transparent",
              color: "var(--washi-ink)",
              cursor: "pointer",
              fontSize: "0.85rem",
            }}
          >
            {loading ? "Đang tải..." : "Làm mới dữ liệu"}
          </button>
        }
      />

      {/* Interactive Metrics Row */}
      <div className="washi-operational-kpis">
        <button
          type="button"
          onClick={() => setTab("consignments")}
          style={{
            textAlign: "left",
            cursor: "pointer",
            padding: "16px",
            background: "var(--washi-card)",
            border: `1px solid ${tab === "consignments" ? "var(--washi-gold)" : "var(--washi-border)"}`,
            borderRadius: "8px",
          }}
        >
          <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Hồ sơ ký gửi cần điều phối</p>
          <strong style={{ fontSize: "1.4rem", color: "var(--washi-gold)", fontVariantNumeric: "tabular-nums" }}>
            {consignments.length}
          </strong>
        </button>

        <button
          type="button"
          onClick={() => setTab("auctions")}
          style={{
            textAlign: "left",
            cursor: "pointer",
            padding: "16px",
            background: "var(--washi-card)",
            border: `1px solid ${tab === "auctions" ? "var(--washi-emerald)" : "var(--washi-border)"}`,
            borderRadius: "8px",
          }}
        >
          <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Phiên đấu giá đang LIVE</p>
          <strong style={{ fontSize: "1.4rem", color: "var(--washi-emerald)", fontVariantNumeric: "tabular-nums" }}>
            {auctions.filter((a) => a.status === "LIVE").length} / {auctions.length}
          </strong>
        </button>

        <button
          type="button"
          onClick={() => setTab("tasks")}
          style={{
            textAlign: "left",
            cursor: "pointer",
            padding: "16px",
            background: "var(--washi-card)",
            border: `1px solid ${tab === "tasks" ? "var(--washi-info)" : "var(--washi-border)"}`,
            borderRadius: "8px",
          }}
        >
          <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Nhiệm vụ nhóm AUCTION (Chờ / Đang làm)</p>
          <strong style={{ fontSize: "1.4rem", color: "var(--washi-info)", fontVariantNumeric: "tabular-nums" }}>
            {stats?.unclaimedCount ?? 0} / {stats?.inProgressCount ?? 0}
          </strong>
        </button>
      </div>

      {/* Sub Tabs */}
      <div style={{ display: "flex", gap: "8px", borderBottom: "1px solid var(--washi-border)", paddingBottom: "10px", flexWrap: "wrap" }}>
        {[
          ["consignments", `Hồ sơ ký gửi & Thẩm định (${consignments.length})`],
          ["auctions", `Quản lý phiên đấu giá (${auctions.length})`],
          ["tasks", `Hàng đợi nhiệm vụ Đấu giá (${tasks.length})`],
        ].map(([k, l]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k as typeof tab)}
            style={{
              padding: "8px 16px",
              borderRadius: "6px",
              border: `1px solid ${tab === k ? "var(--washi-vermilion)" : "transparent"}`,
              background: tab === k ? "var(--washi-warm)" : "transparent",
              color: tab === k ? "var(--washi-ink)" : "var(--washi-ink-secondary)",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {l}
          </button>
        ))}
      </div>

      <div className="washi-ops-toolbar">
        <input type="search" className="washi-input" aria-label="Tìm trong phân hệ đấu giá" placeholder="Tìm hiện vật, mã hồ sơ hoặc nhiệm vụ…"
          value={queueSearch} onChange={event => { setQueueSearch(event.target.value); setConsPage(1); setAucPage(1); setTaskPage(1); }} />
        <select className="washi-select" aria-label="Lọc trạng thái đấu giá" value={queueStatus}
          onChange={event => { setQueueStatus(event.target.value); setConsPage(1); setAucPage(1); setTaskPage(1); }}>
          <option value="ALL">Tất cả trạng thái</option>
          {[...new Set((tab === "consignments" ? consignments : tab === "auctions" ? auctions : tasks).map(item => item.status))].sort().map(status => <option key={status} value={status}>{text(status)}</option>)}
        </select>
      </div>
      {tab === "consignments" && (
        <section className="panel" style={{ padding: "20px", background: "var(--washi-card)", border: "1px solid var(--washi-border)", borderRadius: "8px" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {consPagination.total === 0 ? (
              <div style={{ padding: "32px", textAlign: "center", color: "var(--washi-ink-muted)" }}>Chưa có hồ sơ ký gửi nào.</div>
            ) : (
              consPagination.items
                .map((c) => {
                const prod = productsById[c.productId];
                const isBusy = workingId === c.id;
                const appraisal = tasks.find((task) => task.resourceId === c.id
                  && ["ONLINE_APPRAISAL", "PREMIUM_APPRAISAL"].includes(task.taskType)
                  && task.status !== "COMPLETED");
                const activeLease = appraisal && ["IN_PROGRESS", "REASSIGNED"].includes(appraisal.status)
                  && Date.parse(appraisal.leaseExpiresAt ?? "") > Date.now();
                const canAppraise = activeLease && appraisal.assignedTo === u?.id;
                const canClaim = appraisal && (["PENDING", "RELEASED", "EXPIRED"].includes(appraisal.status)
                  || (["IN_PROGRESS", "REASSIGNED"].includes(appraisal.status) && !activeLease));
                const needsProposal = ["SUBMITTED", "PROPOSAL_PENDING"].includes(c.status);
                const linkedAuction = auctions.find((a) => a.consignmentRequestId === c.id && a.status !== "UNSOLD");
                const isClosedConsignment = ["REJECTED", "CANCELLED", "WITHDRAWN"].includes(c.status);
                const isReadyForPrimarySchedule =
                  !linkedAuction &&
                  !isClosedConsignment &&
                  (c.status === "FEE_PAID" || c.status === "UNSOLD" || c.schedulingEligible);
                const showReadyBadge = c.schedulingEligible && !linkedAuction && !isClosedConsignment;
                const readiness = readinessByCrId[c.id];
                return (
                  <div
                    key={c.id} data-consignment-id={c.id}
                    style={{
                      padding: "14px 16px",
                      borderRadius: "8px",
                      background: "var(--washi-warm)",
                      border: "1px solid var(--washi-border)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "10px" }}>
                      <div style={{ display: "flex", gap: "12px", alignItems: "center", minWidth: 0, flex: "1 1 260px" }}>
                        <InventoryThumbnail src={prod?.imageUrl} name={prod?.name || `Hiện vật #${c.productId.slice(0, 8)}`} />
                        <div style={{ minWidth: 0 }}>
                          <strong style={{ color: "var(--washi-ink)", fontSize: "0.96rem", display: "block" }}>
                            {prod?.name || `Hiện vật #${c.productId.slice(0, 8)}`}
                          </strong>
                          <div style={{ fontSize: "0.81rem", color: "var(--washi-ink-secondary)", marginTop: "2px", lineHeight: 1.5 }}>
                            Gói: <strong>{c.serviceType === "PREMIUM" ? "Ký gửi kho cao cấp" : "Ký gửi trực tuyến"}</strong> · Kỳ vọng: {c.targetPrice ? money(c.targetPrice) : "Chưa nêu"}
                            {c.serviceType === "ONLINE"
                              ? " · Người bán tự lưu giữ (Online)"
                              : c.physicalCustody
                              ? " · Đã nhập kho bảo an"
                              : " · Chờ nhập kho bảo an"}
                            {c.feePolicyStatus ? ` · Phí dịch vụ: ${text(c.feePolicyStatus)}` : ""}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
                        <Badge value={c.status} />
                        {showReadyBadge && <Badge value="READY_TO_SCHEDULE" />}
                        {c.serviceType === "PREMIUM" && readiness && (
                          <span
                            style={{
                              padding: "3px 9px",
                              borderRadius: "9999px",
                              fontSize: "0.73rem",
                              fontWeight: 600,
                              background: readiness.readyForAuction ? "var(--washi-emerald-soft)" : "var(--washi-vermilion-soft)",
                              color: readiness.readyForAuction ? "var(--washi-emerald)" : "var(--washi-vermilion)",
                              border: `1px solid ${readiness.readyForAuction ? "var(--washi-emerald-border)" : "var(--washi-vermilion-border)"}`,
                            }}
                          >
                            Kho: {CUSTODY_LABELS[readiness.custodyStatus]} · {INSPECTION_LABELS[readiness.inspectionStatus]}
                          </span>
                        )}
                      </div>
                    </div>

                    {c.latestProposal && (
                      <div style={{ fontSize: "0.82rem", color: "var(--washi-ink)", background: "var(--washi-card)", border: "1px solid var(--washi-border-subtle)", padding: "8px 12px", borderRadius: "6px" }}>
                        Đề xuất v{c.latestProposal.versionNumber} (<Badge value={c.latestProposal.status} />):
                        {" "}Khởi điểm <strong>{money(c.latestProposal.startingPrice)}</strong> · Bảo lưu{" "}
                        <strong>{money(c.latestProposal.reservePrice)}</strong> · Đặt cọc 10%{" "}
                        <strong>{money(c.latestProposal.requiredDeposit)}</strong>
                      </div>
                    )}

                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                      {needsProposal && canClaim && !canAppraise && (
                        <button
                          type="button"
                          className="washi-btn washi-btn-primary washi-btn-sm"
                          disabled={!hasPermission || isBusy}
                          onClick={() => void claimTask(appraisal)}
                        >
                          Nhận việc thẩm định
                        </button>
                      )}
                      {needsProposal && activeLease && !canAppraise && (
                        <span style={{ fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Hồ sơ đang được chuyên viên khác thẩm định.</span>
                      )}
                      {needsProposal && canAppraise && <button
                        type="button"
                        disabled={!hasPermission || isBusy}
                        onClick={() => openProposalModal(c)}
                        style={{ padding: "7px 14px", borderRadius: "6px", border: "1px solid rgba(59,130,246,0.5)", background: "var(--washi-info-soft)", color: "var(--washi-info)", fontWeight: 600, fontSize: "0.83rem", cursor: "pointer" }}
                      >
                        {c.latestProposal ? "Cập nhật đề xuất định giá" : "Tạo đề xuất định giá"}
                      </button>}

                      {c.serviceType === "PREMIUM" && c.physicalCustody && (
                        <button
                          type="button"
                          disabled={!hasPermission || isBusy}
                          onClick={() => openPremiumModal(c)}
                          style={{ padding: "7px 14px", borderRadius: "6px", border: "1px solid rgba(168,85,247,0.5)", background: "rgba(168,85,247,0.14)", color: "#5b21b6", fontWeight: 600, fontSize: "0.83rem", cursor: "pointer" }}
                        >
                          Biên tập Premium
                        </button>
                      )}

                      {isReadyForPrimarySchedule && (
                        <button
                          type="button"
                          disabled={!hasPermission || isBusy}
                          onClick={() => openScheduleModal(c)}
                          style={{ padding: "7px 14px", borderRadius: "6px", border: "none", background: "var(--washi-gold)", color: "#fff", fontWeight: 600, fontSize: "0.83rem", cursor: "pointer" }}
                        >
                          {c.status === "UNSOLD" ? "Kiểm tra và lập lịch lại" : "Kiểm tra & Lập lịch đấu giá"}
                        </button>
                      )}
                      {!linkedAuction && !isReadyForPrimarySchedule && !isClosedConsignment && (
                        <button
                          type="button"
                          disabled={!hasPermission || isBusy}
                          onClick={() => openScheduleModal(c)}
                          className="washi-btn washi-btn-outline washi-btn-sm"
                        >
                          Xem điều kiện lập lịch
                        </button>
                      )}
                      {linkedAuction && (
                        <span style={{ fontSize: "0.82rem", color: "var(--washi-emerald)", fontWeight: 600 }}>
                          Đã gắn phiên #{/^demo-auction-/i.test(linkedAuction.id) ? linkedAuction.id.replace(/^demo-auction-/i, "AUC-") : linkedAuction.id.slice(0, 8)} ({text(linkedAuction.status)})
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <PageNavigation {...consPagination} noun="hồ sơ ký gửi" onChange={setConsPage} />
        </section>
      )}

      {tab === "auctions" && (
        <section className="panel" style={{ padding: "20px", background: "var(--washi-card)", border: "1px solid var(--washi-border)", borderRadius: "8px" }}>
          <TableScroll className="table-wrap" style={{ overflowX: "auto" }} pinActions>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--washi-border)", background: "var(--washi-warm)" }}>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Sản phẩm / Phiên</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Khởi điểm / Giá cao nhất</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Khung giờ mở - đóng</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Trạng thái</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)", textAlign: "right" }}>Điều hành</th>
                </tr>
              </thead>
              <tbody>
                {auctionPagination.total === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: "32px", textAlign: "center", color: "var(--washi-ink-muted)" }}>Chưa có phiên đấu giá nào.</td>
                  </tr>
                ) : (
                  auctionPagination.items.map((a) => {
                    const isBusy = workingId === a.id;
                    return (
                      <tr key={a.id} style={{ borderBottom: "1px solid var(--washi-warm)" }}>
                        <td style={{ padding: "12px 14px" }}>
                          <strong style={{ color: "var(--washi-ink)", display: "block" }}>{a.productName}</strong>
                          <small style={{ color: "var(--washi-ink-secondary)" }}>Phiên #{a.id.slice(0, 8)} · {a.totalBids} lượt trả giá</small>
                        </td>
                        <td style={{ padding: "12px 14px", fontVariantNumeric: "tabular-nums" }}>
                          <div>Khởi điểm: {money(a.startPrice)}</div>
                          <strong style={{ color: "var(--washi-emerald)" }}>Hiện tại: {money(a.currentHighestBid || a.startPrice)}</strong>
                        </td>
                        <td style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>
                          <div>Mở: {new Date(a.opensAt).toLocaleString("vi-VN")}</div>
                          <div>Đóng: {new Date(a.endsAt).toLocaleString("vi-VN")}</div>
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          <Badge value={a.status} />
                        </td>
                        <td style={{ padding: "12px 14px", textAlign: "right" }}>
                          <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end", flexWrap: "wrap" }}>
                            {a.status === "SCHEDULED" && (
                              <button
                                type="button"
                                disabled={!hasPermission || isBusy}
                                onClick={() => handleAuctionLifecycle(a.id, "activate")}
                                style={{ padding: "6px 12px", borderRadius: "4px", border: "none", background: "var(--washi-emerald)", color: "#fff", fontWeight: 600, fontSize: "0.8rem", cursor: "pointer" }}
                              >
                                Mở phiên ngay
                              </button>
                            )}
                            {a.status === "LIVE" && (
                              <button
                                type="button"
                                disabled={!hasPermission || isBusy || Date.parse(a.endsAt) > Date.now()}
                                onClick={() => handleAuctionLifecycle(a.id, "close")}
                                style={{ padding: "6px 12px", borderRadius: "4px", border: "none", background: "var(--washi-gold)", color: "#fff", fontWeight: 600, fontSize: "0.8rem", cursor: "pointer" }}
                              >
                                Chốt kết quả phiên
                              </button>
                            )}
                            {(a.status === "SCHEDULED" || a.status === "LIVE") && (
                              <button
                                type="button"
                                disabled={!hasPermission || isBusy}
                                onClick={() => {
                                  setCancelTarget(a);
                                  setCancelReason("");
                                  setCancelEvidenceUrl("");
                                  setModalError("");
                                }}
                                style={{ padding: "6px 12px", borderRadius: "4px", border: "1px solid rgba(225,29,72,0.5)", background: "transparent", color: "var(--washi-vermilion)", fontSize: "0.8rem", cursor: "pointer" }}
                              >
                                Hủy phiên
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </TableScroll>
          <PageNavigation {...auctionPagination} noun="phiên đấu giá" onChange={setAucPage} />
        </section>
      )}

      {tab === "tasks" && (
        <section className="panel" style={{ padding: "20px", background: "var(--washi-card)", border: "1px solid var(--washi-border)", borderRadius: "8px" }}>
          <h3 style={{ margin: "0 0 12px 0", fontSize: "1.05rem", color: "var(--washi-ink)" }}>Nhiệm vụ nhóm Thẩm định &amp; Đấu giá</h3>
          {tasks.length === 0 ? (
            <div style={{ padding: "24px", color: "var(--washi-ink-muted)" }}>Không có nhiệm vụ nào trong hàng đợi Đấu giá.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {taskPagination.items.map((t) => (
                <div key={t.id} style={{ padding: "12px", borderRadius: "6px", background: "var(--washi-warm)", border: "1px solid var(--washi-border)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                  <div>
                    <strong style={{ color: "var(--washi-ink)" }}>{mapTaskTypeLabel(t.taskType)}</strong> · Hồ sơ #{t.resourceId.slice(0, 8)}
                    {t.resolutionNote && <div style={{ fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>{t.resolutionNote}</div>}
                  </div>
                  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                    <Badge value={t.status} />
                    {(t.status === "PENDING" || t.status === "RELEASED" || t.status === "EXPIRED") && (
                      <button
                        type="button"
                        onClick={() => void claimTask(t)}
                        style={{ padding: "5px 12px", borderRadius: "4px", border: "none", background: "var(--washi-vermilion)", color: "#fff", fontSize: "0.8rem", cursor: "pointer" }}
                      >
                        Nhận việc
                      </button>
                    )}
                    {t.status === "IN_PROGRESS" && t.assignedTo === u?.id && (
                      <button
                        type="button"
                        onClick={() => sprintBApi.releaseTask(t.id, "Trả lại hàng đợi").then(() => { notify("Đã trả nhiệm vụ."); loadData(); })}
                        style={{ padding: "5px 10px", borderRadius: "4px", border: "1px solid var(--washi-border)", background: "transparent", color: "var(--washi-ink)", fontSize: "0.8rem", cursor: "pointer" }}
                      >
                        Trả hàng đợi
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          <PageNavigation {...taskPagination} noun="nhiệm vụ" onChange={setTaskPage} />
        </section>
      )}

      {/* Proposal Modal */}
      {proposalTarget && (
        <Modal title="Phát hành đề xuất thẩm định giá" onClose={() => setProposalTarget(null)}>
          <form onSubmit={handleSubmitProposal} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ fontSize: "0.85rem", color: "var(--washi-ink-secondary)" }}>
              Hệ thống tự động tính tiền đặt cọc tham gia đấu giá bằng 10% Giá khởi điểm ({money(Math.round(startingPrice * 0.1))}).
            </div>
            <label style={{ fontSize: "0.85rem", color: "var(--washi-ink)" }}>
              Định giá thị trường (VNĐ)
              <input type="number" min="10000" required value={marketValuation} onChange={(e) => setMarketValuation(Number(e.target.value))} style={{ ...fieldStyle, width: "100%", marginTop: "4px" }} />
            </label>
            <label style={{ fontSize: "0.85rem", color: "var(--washi-ink)" }}>
              Giá khởi điểm (VNĐ)
              <input type="number" min="10000" required value={startingPrice} onChange={(e) => setStartingPrice(Number(e.target.value))} style={{ ...fieldStyle, width: "100%", marginTop: "4px" }} />
            </label>
            <label style={{ fontSize: "0.85rem", color: "var(--washi-ink)" }}>
              Giá sàn bảo lưu bí mật (VNĐ)
              <input type="number" min="10000" required value={reservePrice} onChange={(e) => setReservePrice(Number(e.target.value))} style={{ ...fieldStyle, width: "100%", marginTop: "4px" }} />
            </label>
            <label style={{ fontSize: "0.85rem", color: "var(--washi-ink)" }}>
              Giá mua ngay (VNĐ - để 0 nếu không áp dụng)
              <input type="number" min="0" value={buyNowPrice} onChange={(e) => setBuyNowPrice(Number(e.target.value))} style={{ ...fieldStyle, width: "100%", marginTop: "4px" }} />
            </label>
            <label style={{ fontSize: "0.85rem", color: "var(--washi-ink)" }}>
              Ghi chú chuyên viên thẩm định
              <textarea rows={2} value={appraiserNotes} onChange={(e) => setAppraiserNotes(e.target.value)} style={{ ...fieldStyle, width: "100%", marginTop: "4px" }} />
            </label>
            {modalError && <div style={{ color: "var(--washi-vermilion)", fontSize: "0.85rem" }}>{modalError}</div>}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
              <button type="button" onClick={() => setProposalTarget(null)} style={{ padding: "8px 14px", background: "transparent", border: "1px solid var(--washi-border)", borderRadius: "6px", color: "var(--washi-ink)", cursor: "pointer" }}>Đóng</button>
              <button type="submit" disabled={workingId === proposalTarget.id} style={{ padding: "8px 16px", background: "var(--washi-emerald)", border: "none", borderRadius: "6px", color: "#fff", fontWeight: 600, cursor: "pointer" }}>Gửi đề xuất</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Premium Content Modal */}
      {premiumTarget && (
        <Modal title="Biên tập nội dung Premium" onClose={() => setPremiumTarget(null)}>
          <form onSubmit={handleSubmitPremium} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <label style={{ fontSize: "0.85rem", color: "var(--washi-ink)" }}>
              Tiêu đề biên tập *
              <input type="text" required value={premiumTitle} onChange={(e) => setPremiumTitle(e.target.value)} style={{ ...fieldStyle, width: "100%", marginTop: "4px" }} />
            </label>
            <label style={{ fontSize: "0.85rem", color: "var(--washi-ink)" }}>
              Mô tả biên tập chuyên nghiệp
              <textarea rows={4} value={premiumDesc} onChange={(e) => setPremiumDesc(e.target.value)} style={{ ...fieldStyle, width: "100%", marginTop: "4px" }} />
            </label>
            {modalError && <div style={{ color: "var(--washi-vermilion)", fontSize: "0.85rem" }}>{modalError}</div>}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
              <button type="button" onClick={() => setPremiumTarget(null)} style={{ padding: "8px 14px", background: "transparent", border: "1px solid var(--washi-border)", borderRadius: "6px", color: "var(--washi-ink)", cursor: "pointer" }}>Đóng</button>
              <button type="submit" disabled={workingId === premiumTarget.id} style={{ padding: "8px 16px", background: "#5b21b6", border: "none", borderRadius: "6px", color: "#fff", fontWeight: 600, cursor: "pointer" }}>Lưu nội dung Premium</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Schedule Auction Modal */}
      {scheduleTarget && (
        <Modal title="Kiểm tra điều kiện & Lập lịch Đấu giá" onClose={() => setScheduleTarget(null)}>
          <form onSubmit={handleScheduleAuction} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {!eligibility ? (
              <div style={{ color: "var(--washi-ink-secondary)", fontSize: "0.9rem" }}>Đang kiểm tra điều kiện lập lịch từ hệ thống...</div>
            ) : (
              <div style={{ padding: "12px", borderRadius: "6px", background: eligibility.eligible ? "var(--washi-emerald-soft)" : "var(--washi-vermilion-soft)", border: `1px solid ${eligibility.eligible ? "var(--washi-emerald)" : "var(--washi-vermilion)"}` }}>
                <strong style={{ color: eligibility.eligible ? "var(--washi-emerald)" : "var(--washi-vermilion)" }}>
                  {eligibility.eligible ? "Đủ điều kiện mở phiên đấu giá" : "Chưa đủ điều kiện lập lịch"}
                </strong>
                {eligibility.blockers?.length > 0 && (
                  <ul style={{ margin: "6px 0 0 18px", fontSize: "0.83rem", color: "var(--washi-vermilion)" }}>
                    {eligibility.blockers.map((b, i) => <li key={i}>{b}</li>)}
                  </ul>
                )}
              </div>
            )}
            <label style={{ fontSize: "0.85rem", color: "var(--washi-ink)" }}>
              Mở phiên sau (phút — nhập 0 để kích hoạt LIVE ngay)
              <input type="number" min="0" value={startOffsetMinutes} onChange={(e) => setStartOffsetMinutes(Number(e.target.value))} style={{ ...fieldStyle, width: "100%", marginTop: "4px" }} />
            </label>
            <label style={{ fontSize: "0.85rem", color: "var(--washi-ink)" }}>
              Thời lượng phiên đấu giá (giờ)
              <input type="number" min="1" max="336" value={durationHours} onChange={(e) => setDurationHours(Number(e.target.value))} style={{ ...fieldStyle, width: "100%", marginTop: "4px" }} />
            </label>
            {modalError && <div style={{ color: "var(--washi-vermilion)", fontSize: "0.85rem" }}>{modalError}</div>}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
              <button type="button" onClick={() => setScheduleTarget(null)} style={{ padding: "8px 14px", background: "transparent", border: "1px solid var(--washi-border)", borderRadius: "6px", color: "var(--washi-ink)", cursor: "pointer" }}>Đóng</button>
              <button type="submit" disabled={!eligibility?.eligible || workingId === scheduleTarget.id} style={{ padding: "8px 16px", background: "var(--washi-gold)", border: "none", borderRadius: "6px", color: "#fff", fontWeight: 600, cursor: eligibility?.eligible ? "pointer" : "not-allowed", opacity: eligibility?.eligible ? 1 : 0.5 }}>
                {startOffsetMinutes === 0 ? "Lập lịch & Mở phiên ngay" : "Lập lịch phiên đấu giá"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Cancel Auction Modal */}
      {cancelTarget && (
        <Modal title={`Hủy phiên · ${cancelTarget.productName}`} onClose={() => setCancelTarget(null)}>
          <form onSubmit={handleCancelAuction} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <label style={{ fontSize: "0.85rem", color: "var(--washi-ink)" }}>
              Lý do hủy phiên *
              <textarea rows={3} required value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} style={{ ...fieldStyle, width: "100%", marginTop: "4px" }} />
            </label>
            <label style={{ fontSize: "0.85rem", color: "var(--washi-ink)" }}>
              URL biên bản / bằng chứng (nếu có)
              <input type="url" value={cancelEvidenceUrl} onChange={(e) => setCancelEvidenceUrl(e.target.value)} style={{ ...fieldStyle, width: "100%", marginTop: "4px" }} />
            </label>
            {modalError && <div style={{ color: "var(--washi-vermilion)", fontSize: "0.85rem" }}>{modalError}</div>}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
              <button type="button" onClick={() => setCancelTarget(null)} style={{ padding: "8px 14px", background: "transparent", border: "1px solid var(--washi-border)", borderRadius: "6px", color: "var(--washi-ink)", cursor: "pointer" }}>Đóng</button>
              <button type="submit" disabled={workingId === cancelTarget.id} style={{ padding: "8px 16px", background: "var(--washi-vermilion)", border: "none", borderRadius: "6px", color: "#fff", fontWeight: 600, cursor: "pointer" }}>Xác nhận hủy phiên</button>
            </div>
          </form>
        </Modal>
      )}
    </main>
  );
}

export default AuctionStaffCenter;
