import { orderApi } from "../../../services/api/orderApi";

export async function redirectToVnpay(orderId: string) {
  const { data } = await orderApi.initVNPayPayment(orderId);
  if (!data?.paymentUrl) throw new Error("Chưa có liên kết thanh toán.");
  const url = new URL(data.paymentUrl);
  if (url.origin !== "https://sandbox.vnpayment.vn" || url.pathname !== "/paymentv2/vpcpay.html") {
    throw new Error("Liên kết VNPAY Sandbox không hợp lệ.");
  }
  try {
    sessionStorage.setItem("torii.vnpay.order", orderId);
  } catch {
    // Browser Return can verify the signed response without storage.
  }
  window.location.assign(url.href);
}
