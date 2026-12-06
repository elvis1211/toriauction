export function PageNavigation({ page, pageCount, start, end, total, noun, onChange }: {
  page: number; pageCount: number; start: number; end: number; total: number;
  noun: string; onChange: (page: number) => void;
}) {
  return <div className="washi-ops-pagination" style={{ flexWrap: "wrap", gap: 8 }}>
    <span>Hiển thị {start}–{end} / {total} {noun}</span>
    <div className="washi-ops-pagination-controls" style={{ flexWrap: "wrap", gap: 6 }}>
      <button type="button" className="washi-btn washi-btn-outline washi-btn-sm" style={{ whiteSpace: "nowrap" }} disabled={page <= 1} onClick={() => onChange(page - 1)}>Trang trước</button>
      <span className="washi-mono" style={{ whiteSpace: "nowrap" }}>Trang {page} / {pageCount}</span>
      <button type="button" className="washi-btn washi-btn-outline washi-btn-sm" style={{ whiteSpace: "nowrap" }} disabled={page >= pageCount} onClick={() => onChange(page + 1)}>Trang sau</button>
    </div>
  </div>;
}
