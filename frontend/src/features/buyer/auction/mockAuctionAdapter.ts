import {
  auctionPrice,
  balance,
  bidStep,
  minimumBid,
  type Auction,
  type Product,
  type State,
  type User,
} from "../../../lab/domain";
import type { AuctionDTO, BidDTO } from "../../../services/api/auctionApi";
import type { ProductResponseDTO } from "../../../services/api/sprintBApi";

function maskName(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length <= 2) return `${trimmed[0] ?? "B"}***`;
  return `${trimmed.slice(0, 2)}***${trimmed.slice(-1)}`;
}

export function mapLabAuctionToDto(
  auction: Auction,
  state: State,
  user?: User,
  now = Date.now(),
): {
  auctionDto: AuctionDTO;
  bidsDto: BidDTO[];
  productDto: ProductResponseDTO | null;
  walletAvailable: number;
} {
  const product: Product | undefined = state.products.find(
    (p) => p.id === auction.product,
  );
  const seller = state.users.find((u) => u.id === product?.seller);
  const requiredDeposit = Math.ceil(auction.start * 0.1);
  const hasUserDeposited = Boolean(
    user &&
      state.deposits.some(
        (d) =>
          d.auction === auction.id &&
          d.buyer === user.id &&
          (d.status === "LOCKED" || d.status === "APPLIED"),
      ),
  );
  const currentHighestBid = auction.bids.length
    ? auction.bids[auction.bids.length - 1].amount
    : auction.currentPrice ?? 0;

  const auctionDto: AuctionDTO = {
    id: auction.id,
    productId: auction.product,
    productName: product?.name || `Lô đấu giá ${auction.id}`,
    startPrice: auction.start,
    currentHighestBid: currentHighestBid || auctionPrice(auction),
    minIncrement: bidStep(auction),
    nextMinBid: minimumBid(auction),
    buyNowPrice: auction.buyNow,
    requiredDeposit,
    reservePrice: auction.reserve,
    serverTime: new Date(now).toISOString(),
    opensAt: new Date(auction.opens).toISOString(),
    endsAt: new Date(auction.ends).toISOString(),
    extensionCount: 0,
    status: auction.status,
    winnerId: auction.winner,
    finalPrice: auction.finalPrice,
    payBy: auction.payBy ? new Date(auction.payBy).toISOString() : undefined,
    paid: auction.paid,
    totalBids: auction.totalBids ?? auction.bids.length,
    hasUserDeposited,
    isUserWinner: Boolean(user && auction.winner === user.id),
  };

  const bidsDto: BidDTO[] = auction.bids
    .slice()
    .reverse()
    .map((b) => {
      const bidder = state.users.find((u) => u.id === b.buyer);
      return {
        id: b.id,
        auctionId: auction.id,
        maskedBidderName: maskName(bidder?.name || b.buyer),
        amount: b.amount,
        bidAt: new Date(b.at).toISOString(),
        isOwnBid: Boolean(user && b.buyer === user.id),
      };
    });

  const productDto: ProductResponseDTO | null = product
    ? {
        id: product.id,
        sellerId: product.seller,
        sellerName: product.sellerName || seller?.name,
        sellerShopName: product.sellerShopName || seller?.name,
        sellerScore: product.sellerScore ?? seller?.sellerScore,
        name: product.name,
        categoryId: product.category,
        categoryName: product.category,
        description: product.description,
        condition: product.condition,
        brand: product.brand,
        serial: product.serial,
        custody: product.custody,
        custodyStatus: product.custodyStatus,
        imageUrl: product.image,
        images: product.images?.length ? product.images : product.image ? [product.image] : [],
        price: product.price,
        stock: product.stock,
        reserved: product.reserved,
        allocated: product.allocated,
        sold: product.sold,
        kind: product.kind,
        moderation: product.moderation,
        paused: product.paused,
      }
    : null;

  const walletAvailable = user ? balance(state, user.id) : 0;

  return { auctionDto, bidsDto, productDto, walletAvailable };
}
