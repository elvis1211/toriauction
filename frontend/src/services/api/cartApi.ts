import { request } from "./httpClient";
import type { ApiResponse } from "./auctionApi";

export interface CartItemDTO {
  id: string;
  productId: string;
  productName: string;
  imageUrl: string;
  price: number;
  quantity: number;
  availableStock: number;
  sellerId: string;
  sellerName: string;
  valid: boolean;
  validationMessage?: string | null;
}

export interface CartResponseDTO {
  items: CartItemDTO[];
  totalItems: number;
  totalAmount: number;
  hasInvalidItems: boolean;
}

export interface CartAddRequest {
  productId: string;
  quantity: number;
}

export interface CartUpdateRequest {
  quantity: number;
}

export const cartApi = {
  getCart: () => request<ApiResponse<CartResponseDTO>>("GET", "/buyer/cart"),
  addToCart: (productId: string, quantity = 1) =>
    request<ApiResponse<CartResponseDTO>>("POST", "/buyer/cart", { productId, quantity }),
  updateQuantity: (productId: string, quantity: number) =>
    request<ApiResponse<CartResponseDTO>>("PUT", `/buyer/cart/items/${productId}`, { quantity }),
  removeFromCart: (productId: string) =>
    request<ApiResponse<CartResponseDTO>>("DELETE", `/buyer/cart/items/${productId}`),
  clearCart: () => request<ApiResponse<void>>("DELETE", "/buyer/cart"),
};
