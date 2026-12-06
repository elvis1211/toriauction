import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight, ArrowUpRight, ShieldCheck, Sparkles } from "lucide-react";
import { useLab } from "../../../lab/store";
import { ProductCard } from "../../../lab/ui";

export function Landing() {
  const { state } = useLab();
  const products = state.products.filter(
    (p) => p.kind === "FIXED" && p.moderation === "APPROVED" && !p.paused,
  );
  return (
    <>
      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="edition">
              <span className="live-dot" /> THE NEXUS EDIT / VOL. 01
            </div>
            <h1>
              Mỗi vật phẩm.
              <br />
              Một câu chuyện.
              <br />
              <em>Một kết nối mới.</em>
            </h1>
            <p>
              Khám phá những lựa chọn có cá tính. Mua món đồ bạn yêu, đấu giá
              điều bạn muốn và trao giá trị một hành trình tiếp theo.
            </p>
            <div className="button-row">
              <Link className="button lime" to="/products">
                Khám phá Marketplace <ArrowUpRight size={18} />
              </Link>
              <Link className="hero-secondary" to="/auctions">
                Bước vào phiên đấu giá <ArrowRight size={17} />
              </Link>
            </div>
            <div className="hero-bottom">
              <span>
                <ShieldCheck size={16} /> Lựa chọn kỹ. Kết nối thật.
              </span>
              <a href="#discover" aria-label="Cuộn khám phá">
                <ArrowDown size={18} />
              </a>
            </div>
          </div>
          <div className="hero-visual">
            <div className="visual-grid" />
            <div className="hero-orbit" />
            <div className="vertical-caption">
              CURATED OBJECTS — NEW PERSPECTIVES
            </div>
            <div className="hero-product">
              <img
                src="/images/atlantic-swiss-at-52780.jpg"
                alt="Đồng hồ Atlantic Swiss trong bộ sưu tập Torii"
              />
            </div>
            <div className="object-number">
              01 <span>/ 04</span>
            </div>
            <div className="hero-caption">
              <span>THE HERITAGE COLLECTION</span>
              <h2>
                Thời gian đi qua.
                <br />
                Giá trị ở lại.
              </h2>
              <Link to="/products/p1" aria-label="Khám phá đồng hồ Atlantic">
                <ArrowUpRight size={24} />
              </Link>
            </div>
            <span className="corner-mark">N / SELECTED</span>
          </div>
        </section>
        <div className="category-band">
          {state.categories.map((c, i) => (
            <Link key={c} to={`/products?category=${encodeURIComponent(c)}`}>
              <span>0{i + 1}</span>
              {c}
              <ArrowUpRight size={17} />
            </Link>
          ))}
        </div>
        <section id="discover" className="container section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">CHỌN LỌC MỖI NGÀY</p>
              <h2>
                Đáng để khám phá<span className="green-period">.</span>
              </h2>
            </div>
            <Link className="text-button" to="/products">
              Xem tất cả sản phẩm <ArrowUpRight size={18} />
            </Link>
          </div>
          <div className="product-grid">
            {products.map((p) => (
              <ProductCard p={p} key={p.id} />
            ))}
          </div>
        </section>
        <section className="auction-feature container">
          <div className="feature-copy">
            <p className="eyebrow">
              <i className="live-dot" /> NEXUS AUCTIONS
            </p>
            <h2>
              Điều đặc biệt
              <br />
              không chờ mãi.
            </h2>
            <p>
              Những vật phẩm khác biệt, những cuộc cạnh tranh đầy cảm hứng. Đặt
              giá thủ công, minh bạch từng bước.
            </p>
            <Link className="button lime" to="/auctions">
              Khám phá phiên đấu giá <ArrowUpRight size={18} />
            </Link>
            <div className="feature-rules">
              <span>
                10% <small>Cọc khởi điểm</small>
              </span>
              <span>
                24h <small>Thanh toán khi thắng</small>
              </span>
            </div>
          </div>
          <div className="feature-lot">
            {state.auctions.slice(0, 1).map((a) => (
              <ProductCard
                key={a.id}
                p={state.products.find((p) => p.id === a.product)!}
                a={a}
              />
            ))}
          </div>
        </section>
        <section className="container section how">
          <div>
            <p className="eyebrow">THÊM GIÁ TRỊ, BỚT KHOẢNG CÁCH</p>
            <h2>
              Đơn giản từ
              <br />
              lần kết nối đầu tiên.
            </h2>
            <Link className="text-button" to="/about">
              Tìm hiểu về Torii <ArrowUpRight size={18} />
            </Link>
          </div>
          <div>
            {[
              [
                "01",
                "Tìm điều bạn yêu",
                "Lựa chọn từ Marketplace hoặc tham gia phiên đấu giá.",
              ],
              [
                "02",
                "An tâm giao dịch",
                "Sản phẩm được kiểm duyệt. Trạng thái thanh toán rõ ràng.",
              ],
              [
                "03",
                "Mở một hành trình mới",
                "Theo dõi đơn hàng và yêu cầu hỗ trợ ngay trên Torii.",
              ],
            ].map(([n, h, p]) => (
              <article key={n}>
                <span>{n}</span>
                <div>
                  <h3>{h}</h3>
                  <p>{p}</p>
                </div>
                <ArrowUpRight size={20} />
              </article>
            ))}
          </div>
        </section>
        <section className="join-banner">
          <Sparkles size={26} />
          <h2>
            Bộ sưu tập tiếp theo
            <br />
            bắt đầu từ bạn.
          </h2>
          <Link className="button lime" to="/register">
            Tạo tài khoản Torii <ArrowUpRight size={18} />
          </Link>
          <small>Khám phá · Mua sắm · Đấu giá · Ký gửi</small>
        </section>
        <p className="kage-note">
          Đây là giao diện Landing dự phòng gọn nhẹ (
          <code>/landing-fallback</code>). Renderer Kage Three.js đã xác minh đầy
          đủ nguồn và assets tại trang chủ <Link to="/">/</Link> ·{" "}
          <Link to="/kage-reference">Xem kiểm kê nguồn Kage</Link>
        </p>
      </main>
    </>
  );
}
