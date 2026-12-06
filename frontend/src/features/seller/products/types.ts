export interface ProductFormData {
  title: string;
  price: number;
  quantity: number;
  category: string;
  condition: "SEALED" | "LIKE_NEW" | "USED";
  description: string;
  images: string[];
  saleFormat: "BUY_NOW" | "AUCTION";
  reservePrice?: number;
  startingPrice?: number;
  buyNowPrice?: number;
  serviceMode?: "ONLINE" | "PREMIUM_OFFLINE";
}

export interface SellerProductItem {
  id: string;
  title: string;
  price: number;
  quantity: number;
  category: string;
  status: string;
  condition: string;
  images: string[];
  saleFormat?: string;
  serviceMode?: string;
  createdAt?: string;
}
