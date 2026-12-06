import type { State, User, Product } from "./domain";
export function seed(now = Date.now()): State {
  const users: User[] = (
    ["BUYER", "BUYER", "SELLER", "STAFF", "ADMIN"] as const
  ).map((role, i) => ({
    id: ["buyer", "buyer2", "seller", "staff", "admin"][i],
    name: [
      "Minh Anh",
      "Hoàng Nam",
      "Torii Studio",
      "Lan · CSKH",
      "Quản trị Lab",
    ][i],
    email: `${["buyer", "buyer2", "seller", "staff", "admin"][i]}@nexus.lab`,
    password: "Nexus123!",
    role,
    roles:
      role === "SELLER"
        ? ["BUYER", "SELLER"]
        : role === "ADMIN"
          ? ["BUYER", "SELLER", "STAFF", "ADMIN"]
          : [role],
    groups:
      role === "STAFF" || role === "ADMIN"
        ? ["REVIEW", "SUPPORT", "AUCTION", "OPERATIONS", "FINANCE"]
        : undefined,
    verified: true,
    identity: role === "SELLER" ? "VERIFIED" : "NONE",
    active: true,
    buyerScore: 100,
    sellerScore: 100,
  }));
  const images = [
    "/images/atlantic-swiss-at-52780.jpg",
    "/images/hermes-himalaya-birkin.jpg",
    "/images/diamond-ring.jpg",
    "/images/thor-mjolnir.jpg",
  ];
  const names = [
    "Atlantic Swiss · Classic Automatic",
    "Hermès Himalaya · Bộ sưu tập riêng",
    "Nhẫn kim cương · Ánh sáng vĩnh cửu",
    "Mjolnir · Phiên bản sưu tầm",
    "Atlantic · Heritage 1988",
    "Hermès · Dấu ấn thủ công",
    "Diamond · Solitaire No. 07",
    "Mjolnir · Collector Edition",
  ];
  const products: Product[] = names.map((name, i) => ({
    id: `p${i + 1}`,
    seller: "seller",
    name,
    category: ["Đồng hồ", "Thời trang", "Trang sức", "Sưu tầm"][i % 4],
    description:
      "Một vật phẩm được lựa chọn cho những người trân trọng thiết kế và câu chuyện đằng sau mỗi chi tiết. Ảnh thực tế từ bộ dữ liệu Nexus; thông tin và giao dịch trong Personal Lab là mô phỏng.",
    condition:
      i % 2 ? "Đã qua sử dụng · Bảo quản tốt" : "Mới · Kèm hộp và phụ kiện",
    image: images[i % 4],
    price: [
      4850000, 28500000, 12600000, 2450000, 6200000, 18500000, 8900000, 1750000,
    ][i],
    stock: i === 0 || i >= 4 ? 1 : 4,
    reserved: i >= 4 && i < 7 ? 1 : 0,
    allocated: 0,
    sold: 0,
    kind: i < 4 ? "FIXED" : "CONSIGNMENT",
    moderation: i === 7 ? "PENDING" : "APPROVED",
    paused: false,
  }));
  return {
    version: 1,
    offset: 0,
    session: null,
    users,
    products,
    auctions: [
      {
        id: "a1",
        product: "p5",
        start: 2000000,
        reserve: 2600000,
        buyNow: 6500000,
        opens: now - MINUTE,
        ends: now + 8 * MINUTE,
        status: "LIVE",
        reservation: "ACTIVE",
        bids: [],
        paid: false,
      },
      {
        id: "a2",
        product: "p6",
        start: 10000000,
        reserve: 12000000,
        buyNow: 25000000,
        opens: now - MINUTE,
        ends: now + 2 * DAY,
        status: "LIVE",
        reservation: "ACTIVE",
        bids: [],
        paid: false,
      },
      {
        id: "a3",
        product: "p7",
        start: 5000000,
        reserve: 6000000,
        opens: now + DAY,
        ends: now + 3 * DAY,
        status: "SCHEDULED",
        reservation: "ACTIVE",
        bids: [],
        paid: false,
      },
    ],
    deposits: [],
    orders: [],
    refunds: [],
    ledger: users
      .filter((u) => u.role === "BUYER")
      .map((u) => ({
        id: `seed-${u.id}`,
        user: u.id,
        amount: 2000000,
        kind: "TOPUP",
        at: now,
        reference: "Số dư demo ban đầu",
      })),
    carts: {},
    audit: [],
    categories: [
      "Đồng hồ",
      "Thời trang",
      "Trang sức",
      "Sưu tầm",
      "Đồng hồ cao cấp",
      "Trang sức & Kim cương",
      "Túi xách hàng hiệu",
      "Đồ cổ & Sưu tầm",
      "Tranh & Nghệ thuật",
      "Rượu vang & Whisky quý hiếm",
      "Xe cổ & Siêu xe",
      "Bút ký cao cấp",
      "Đá quý & Trầm hương",
      "Đồ gốm sứ & Điêu khắc",
      "Nhạc cụ cổ điển",
      "Sách hiếm & Bản thảo",
      "Tiền cổ & Huân chương",
      "Đồ thủ công mỹ nghệ cao cấp",
      "Thiết bị âm thanh Hi-End",
    ],
    keys: {},
  };
}
const MINUTE = 60_000,
  DAY = 86_400_000;
