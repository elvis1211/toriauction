import { useState } from "react";
import { PageHead } from "@/lab/ui";
export default function KageReference() {
  const [preview, setPreview] = useState(false);
  return (
    <main className="container section">
      <PageHead
        eyebrow="VERIFIED SOURCE / LOCAL RUNTIME"
        title="Kage · Bản tham chiếu gốc"
        description="HTML canonical được bảo toàn nguyên byte. Runtime và assets đã đối chiếu với iframe công khai của ThreeUI."
      />
      <section className="panel prose">
        <p>
          SHA-256:{" "}
          <code className="break-word">
            a02fb514b62be60051d526ca30a328f76efad5ef538be1818783d72ff24f8852
          </code>
        </p>
        <h2>Dependency đã đóng gói</h2>
        <ul>
          <li>
            <code>secret-pathways-assets/fonts.css</code>
          </li>
          <li>
            <code>secret-pathways-assets/three.min.js</code>
          </li>
          <li>
            14 ảnh WebP gốc và 7 font gốc, có manifest URL/SHA-256. Bản Torii
            dùng ảnh local và Be Vietnam Pro hỗ trợ đầy đủ tiếng Việt.
          </li>
        </ul>
        <p>
          Không có tham chiếu MP3 cần thiết trong HTML hiện tại. Không thêm
          audio. Các file host gốc LandingPages.tsx nêu trong skill không được
          cung cấp.
        </p>
        <p>
          Trang chủ là bản Torii chuyển thể: giữ renderer, shader, cảnh và
          tương tác Kage; thay nội dung, wordmark và font. Bản tham chiếu dưới
          đây vẫn là Kage gốc, không bị sửa để đổi thương hiệu.
        </p>
        {import.meta.env.DEV && (
          <>
            <button onClick={() => setPreview(!preview)}>
              {preview ? "Đóng preview Kage gốc" : "Mở preview Kage gốc"}
            </button>
            {preview && (
              <iframe
                className="kage-frame"
                title="Kage original byte-exact reference"
                src="/landing-pages/kage.html"
                sandbox="allow-scripts"
                referrerPolicy="no-referrer"
              />
            )}
          </>
        )}
      </section>
    </main>
  );
}
