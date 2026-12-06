import { useState } from "react";
import { useUser } from "../../lab/store";
import type { StaffGroup } from "../../lab/domain";
import {
  StaffWorkspaceLayout,
  STAFF_NAV_ITEMS,
  type StaffTabId,
} from "./StaffWorkspaceLayout";

import { ReviewStaffCenter } from "./review/ReviewStaffCenter";
import { AuctionStaffCenter } from "./auction/AuctionStaffCenter";
import { OperationsStaffCenter } from "./operations/OperationsStaffCenter";
import { SupportStaffCenter } from "./support/SupportStaffCenter";
import { FinanceStaffCenter } from "./finance/FinanceStaffCenter";

interface StaffHubProps {
  defaultTab?: StaffTabId;
  lockTab?: boolean;
}

export function StaffHub({ defaultTab = "review", lockTab = false }: StaffHubProps) {
  const u = useUser();
  const isAdmin = u?.role === "ADMIN" || u?.roles?.includes("ADMIN");
  const staffGroups: StaffGroup[] =
    u?.groups && u.groups.length > 0
      ? u.groups
      : isAdmin
        ? ["REVIEW", "SUPPORT", "AUCTION", "OPERATIONS", "FINANCE"]
        : [];

  const firstAllowedTab: StaffTabId =
    STAFF_NAV_ITEMS.find((t) => t.id === defaultTab && (isAdmin || staffGroups.includes(t.group)))?.id ||
    STAFF_NAV_ITEMS.find((t) => isAdmin || staffGroups.includes(t.group))?.id ||
    defaultTab;

  const [tab, setTab] = useState<StaffTabId>(firstAllowedTab);

  if (lockTab) {
    return (
      <StaffWorkspaceLayout activeTab={defaultTab}>
        {defaultTab === "review" && <ReviewStaffCenter />}
        {defaultTab === "auction" && <AuctionStaffCenter />}
        {defaultTab === "operations" && <OperationsStaffCenter />}
        {defaultTab === "support" && <SupportStaffCenter />}
        {defaultTab === "finance" && <FinanceStaffCenter />}
      </StaffWorkspaceLayout>
    );
  }

  return (
    <StaffWorkspaceLayout activeTab={tab} onSelectTab={setTab}>
      {tab === "review" && <ReviewStaffCenter />}
      {tab === "auction" && <AuctionStaffCenter />}
      {tab === "operations" && <OperationsStaffCenter />}
      {tab === "support" && <SupportStaffCenter />}
      {tab === "finance" && <FinanceStaffCenter />}
    </StaffWorkspaceLayout>
  );
}

export default StaffHub;
