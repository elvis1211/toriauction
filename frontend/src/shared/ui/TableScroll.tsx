import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export function TableScroll({ children, className = '', style, pinActions = false }: {
  children: ReactNode; className?: string; style?: CSSProperties; pinActions?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const hintId = useId();
  const [overflow, setOverflow] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => setOverflow(element.scrollWidth > element.clientWidth + 1);
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    if (element.firstElementChild) observer.observe(element.firstElementChild);
    measure();
    return () => observer.disconnect();
  }, [children]);
  return <div className="washi-table-region">
    {overflow && <p id={hintId} className="washi-table-scroll-hint">Vuốt ngang để xem đầy đủ thông tin và thao tác</p>}
    <div ref={ref} className={`table-wrap ${pinActions ? 'has-row-actions' : ''} ${className}`}
      style={style} tabIndex={overflow ? 0 : undefined} role={overflow ? 'region' : undefined}
      aria-label={overflow ? 'Bảng dữ liệu có thể cuộn ngang' : undefined} aria-describedby={overflow ? hintId : undefined}>
      {children}
    </div>
  </div>;
}
