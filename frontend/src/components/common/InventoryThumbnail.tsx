import { Package } from 'lucide-react';
import { ProductImage } from './ProductImage';

/** Own the positioning frame whenever the inventory thumbnail class is used. */
export function InventoryThumbnail({ src, name }: { src?: string | null; name: string }) {
  return <span className="washi-inv-thumb-frame" aria-hidden={!src}>
    <Package size={18} className="washi-inv-thumb-fallback" aria-hidden="true" />
    <ProductImage src={src} alt={name} className="washi-inv-thumb" />
  </span>;
}
