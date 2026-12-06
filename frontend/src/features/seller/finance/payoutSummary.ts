import type { PayoutResponseDTO } from "../../../services/api/orderApi";

export function payoutBucket(payout: PayoutResponseDTO) {
  if (payout.status === "PAID" && payout.paidAt) return "PAID";
  if (payout.status === "CANCELLED") return "CANCELLED";
  if (payout.status === "DISPUTE_LOCKED") return "DISPUTE";
  if (payout.settlementBlocked || payout.status === "BLOCKED_BY_POLICY" || payout.status === "PENDING_FEE_POLICY") return "BLOCKED";
  if (payout.status === "HOLDING_7_DAYS") return "HOLDING";
  return "PENDING";
}

export function sumPaidPayouts(payouts: PayoutResponseDTO[]) {
  const paid = payouts.filter(payout => payoutBucket(payout) === "PAID");
  return paid.reduce((sum, payout) => ({
    gross: sum.gross + Number(payout.grossAmount),
    fee: sum.fee + Number(payout.platformFeeAmount),
    net: sum.net + Number(payout.netPayoutAmount),
  }), { gross: 0, fee: 0, net: 0 });
}
