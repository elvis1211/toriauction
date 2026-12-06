import type { Order } from "../../../lab/domain";
import type {
  OrderResponseDTO,
  OrderType,
  ReturnReason,
  ReturnResponseDTO,
  ReturnStatus,
  ShippingStatus,
} from "../../../services/api/orderApi";

function mapLabShipping(shipping: Order["shipping"]): ShippingStatus {
  switch (shipping) {
    case "LABEL_CREATED":
      return "LABEL_CREATED";
    case "HANDED_OVER":
      return "HANDED_OVER";
    case "DELIVERED":
      return "DELIVERED";
    case "DELIVERY_FAILED":
      return "DELIVERY_FAILED";
    case "NONE":
    default:
      return "NONE";
  }
}

export function mapLabOrderToDto(order: Order): OrderResponseDTO {
  const orderType: OrderType = order.auction ? "ONLINE_AUCTION" : "FIXED_PRICE";
  const subtotal = order.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const depositCredit = order.depositCredit ?? 0;

  return {
    id: order.id,
    orderCode: order.id,
    buyerId: order.buyer,
    sellerId: order.seller,
    orderType,
    status: order.status,
    paymentMethod: order.method,
    paymentStatus: order.payment,
    reservationStatus: order.reservation,
    shippingStatus: mapLabShipping(order.shipping),
    totalAmount: order.total,
    subtotal: subtotal > 0 ? subtotal : order.total,
    shippingFee: 0,
    amountDue: Math.max(0, order.total - depositCredit),
    depositCredit: depositCredit > 0 ? depositCredit : undefined,
    recipientName: order.recipient,
    recipientPhone: order.phone,
    shippingAddress: order.address,
    auctionId: order.auction,
    trackingNumber: order.tracking,
    carrierCode: order.tracking ? "GHN" : undefined,
    carrierDeliveryConfirmed: order.shipping === "DELIVERED",
    cancellationStatus: order.cancellation,
    cancelReason: order.cancelReason,
    returnsStatus: order.returns,
    reservationExpiresAt: order.expires
      ? new Date(order.expires).toISOString()
      : undefined,
    sellerConfirmedAt: order.confirmedAt
      ? new Date(order.confirmedAt).toISOString()
      : undefined,
    handedOverAt: order.handedOverAt
      ? new Date(order.handedOverAt).toISOString()
      : undefined,
    deliveredAt: order.deliveredAt
      ? new Date(order.deliveredAt).toISOString()
      : undefined,
    payoutLocked: order.settlement === "BLOCKED",
    isSlaBreached: Boolean(order.slaBreachedAt),
    createdAt: new Date(order.created).toISOString(),
    items: order.items.map((item, idx) => ({
      id: `${order.id}-item-${idx + 1}`,
      orderId: order.id,
      productId: item.product,
      productName: item.name,
      unitPrice: item.price,
      quantity: item.quantity,
      totalPrice: item.price * item.quantity,
      imageUrl: item.image,
    })),
  };
}

export function mapLabOrderReturnToDtos(order: Order): ReturnResponseDTO[] {
  if (!order.returns || order.returns === "NONE") return [];
  const statusMap: Record<Exclude<Order["returns"], "NONE">, ReturnStatus> = {
    PENDING: "REQUESTED",
    APPROVED: "APPROVED",
    REJECTED: "REJECTED",
    RECEIVED: "RECEIVED",
  };
  const validReasons: ReturnReason[] = [
    "DEFECTIVE",
    "MISDESCRIPTION",
    "TRANSIT_DAMAGE",
    "MISSING_ACCESSORIES",
  ];
  const reason: ReturnReason = validReasons.includes(
    order.returnReason as ReturnReason,
  )
    ? (order.returnReason as ReturnReason)
    : "DEFECTIVE";

  return [
    {
      id: `${order.id}-return-1`,
      orderId: order.id,
      buyerId: order.buyer,
      reason,
      description: order.returnDescription || "Yêu cầu đổi trả trong môi trường thử nghiệm.",
      evidenceUrls: order.evidence || undefined,
      status: statusMap[order.returns],
      recipientType: "SELLER",
      staffNotes: order.returnDecision,
      createdAt: new Date(order.deliveredAt ?? order.created).toISOString(),
    },
  ];
}
