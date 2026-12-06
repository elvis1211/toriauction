import { VNPayReturn } from "../../features/buyer/checkout/VNPayReturn";
import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { SafetyBoundary, ScrollToTop } from "../../lab/SafetyBoundary";
import { LabProvider } from "../../lab/context";
import { Shell, Guard } from "../../lab/Shell";
import { NotFoundState } from "../../shared/ui/WashiStateViews";
import { NotificationsPage } from "../../features/notifications/NotificationsPage";

// Features imports
import {
  RegisterLanding,
  LoginLanding,
  BuyerRegister,
  SellerRegister,
  BuyerLogin,
  SellerLogin,
  InternalLogin,
  OtpVerification,
} from "../../features/auth";

const Catalog = lazy(() => import("../../features/buyer/discovery/Discovery").then(m => ({ default: m.Catalog })));
const Landing = lazy(() => import("../../features/public/home/FallbackLanding").then(m => ({ default: m.Landing })));
const ProductDetail = lazy(() => import("../../features/buyer/discovery/Discovery").then(m => ({ default: m.ProductDetail })));
const Cart = lazy(() => import("../../features/buyer/cart/CartPage").then(m => ({ default: m.CartPage })));
const Checkout = lazy(() => import("../../features/buyer/checkout/CheckoutPage").then(m => ({ default: m.CheckoutPage })));
const OrderList = lazy(() => import("../../features/buyer/orders/OrderListPage").then(m => ({ default: m.OrderListPage })));
const OrderDetail = lazy(() => import("../../features/buyer/orders/OrderDetailPage").then(m => ({ default: m.OrderDetailPage })));
const AuctionDetail = lazy(() => import("../../features/buyer/auction/AuctionDetailPage").then(m => ({ default: m.AuctionDetailPage })));
const Wallet = lazy(() => import("../../features/buyer/wallet/WalletPage").then(m => ({ default: m.WalletPage })));

const Seller = lazy(() => import("../../features/seller/SellerWorkspace").then(m => ({ default: m.SellerWorkspace })));
const SellerOnboardingPage = lazy(() => import("../../features/seller/onboarding/SellerOnboardingPage").then(m => ({ default: m.SellerOnboardingPage })));
const Staff = lazy(() => import("../../features/staff/StaffHub").then(m => ({ default: m.StaffHub })));
const Admin = lazy(() => import("../../features/admin/AdminWorkspace").then(m => ({ default: m.AdminWorkspace })));

import {
  AboutTorii,
  HelpCenter,
  PlatformPolicies,
  AuctionRules,
} from "../../features/public";
import { ProfilePage } from "../../features/profile";

const KageReference = lazy(() => import("../../features/public/home/KageReference"));
const LandingEntrance = lazy(() => import("../../features/public/home/LandingEntrance"));

function RouteFallback() {
  const location = useLocation();
  if (location.pathname === "/") {
    return (
      <div className="cinematic-loading" role="status">
        TORII · Đang mở không gian mới…
      </div>
    );
  }
  return (
    <div className="washi-loading-screen" data-torii-theme="washi" role="status">
      <div className="washi-loading-mark" aria-hidden="true">鳥居</div>
      <span>Đang tải trang…</span>
    </div>
  );
}

export function AppRouter() {
  return (
    <SafetyBoundary>
      <BrowserRouter>
        <ScrollToTop />
        <LabProvider>
          <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route element={<Shell />}>
              <Route
                index
                element={
                  <Suspense
                    fallback={
                      <div className="cinematic-loading">
                        TORII · Đang mở không gian mới…
                      </div>
                    }
                  >
                    <LandingEntrance />
                  </Suspense>
                }
              />
              <Route path="landing-fallback" element={<Landing />} />
              <Route path="products" element={<Catalog />} />
              <Route path="products/:id" element={<ProductDetail />} />
              <Route path="auctions" element={<Catalog auctions />} />
              <Route path="auctions/:id" element={<AuctionDetail />} />
              <Route path="about" element={<AboutTorii />} />
              <Route path="login" element={<LoginLanding />} />
              <Route path="login/buyer" element={<BuyerLogin />} />
              <Route path="login/seller" element={<SellerLogin />} />
              <Route path="internal/login" element={<InternalLogin />} />
              <Route path="register" element={<RegisterLanding />} />
              <Route path="register/buyer" element={<BuyerRegister />} />
              <Route path="register/seller" element={<SellerRegister />} />
              <Route path="verify-otp" element={<OtpVerification />} />
              <Route path="auction-rules" element={<AuctionRules />} />
              <Route path="terms" element={<PlatformPolicies />} />
              <Route path="policies" element={<PlatformPolicies />} />
              <Route path="help" element={<HelpCenter />} />
              <Route path="guides" element={<HelpCenter />} />
              <Route path="faq" element={<HelpCenter />} />

              {/* Shared Authenticated Routes */}
              <Route
                element={
                  <Guard roles={["BUYER", "SELLER", "STAFF", "ADMIN"]} />
                }
              >
                <Route path="account" element={<ProfilePage />} />
                <Route path="account/profile" element={<ProfilePage />} />
                <Route path="notifications" element={<NotificationsPage />} />
              </Route>

              {/* Strict Buyer Commercial Routes (ACTOR-EXCL-01..03) */}
              <Route element={<Guard roles={["BUYER"]} />}>
                <Route path="cart" element={<Cart />} />
                <Route path="checkout" element={<Checkout />} />
                <Route path="checkout/vnpay-return" element={<VNPayReturn />} />
                <Route path="buyer/payment/vnpay-return" element={<VNPayReturn />} />
              </Route>

              {/* Order & Wallet History */}
              <Route element={<Guard roles={["BUYER", "SELLER"]} />}>
                <Route path="orders" element={<OrderList />} />
                <Route path="orders/:id" element={<OrderDetail />} />
                <Route path="wallet" element={<Wallet />} />
              </Route>

              {/* Seller Workspace */}
              <Route element={<Guard roles={["SELLER"]} />}>
                <Route path="seller/onboarding" element={<SellerOnboardingPage />} />
                <Route path="seller/profile" element={<ProfilePage />} />
                <Route path="seller/*" element={<Seller />} />
              </Route>

              {/* Staff Workspaces */}
              <Route element={<Guard roles={["STAFF", "ADMIN"]} />}>
                <Route path="staff" element={<Staff />} />
                <Route path="staff/profile" element={<ProfilePage />} />
                <Route element={<Guard roles={["STAFF", "ADMIN"]} group="REVIEW" />}>
                  <Route path="staff/review" element={<Staff defaultTab="review" lockTab />} />
                </Route>
                <Route element={<Guard roles={["STAFF", "ADMIN"]} group="AUCTION" />}>
                  <Route path="staff/auction" element={<Staff defaultTab="auction" lockTab />} />
                </Route>
                <Route element={<Guard roles={["STAFF", "ADMIN"]} group="OPERATIONS" />}>
                  <Route path="staff/operations" element={<Staff defaultTab="operations" lockTab />} />
                </Route>
                <Route element={<Guard roles={["STAFF", "ADMIN"]} group="SUPPORT" />}>
                  <Route path="staff/support" element={<Staff defaultTab="support" lockTab />} />
                </Route>
                <Route element={<Guard roles={["STAFF", "ADMIN"]} group="FINANCE" />}>
                  <Route path="staff/finance" element={<Staff defaultTab="finance" lockTab />} />
                </Route>
                <Route path="staff/auctions" element={<Navigate to="/staff/auction" replace />} />
                <Route path="staff/*" element={<Staff />} />
              </Route>

              {/* Admin Workspace */}
              <Route element={<Guard roles={["ADMIN"]} />}>
                <Route path="admin/profile" element={<ProfilePage />} />
                <Route path="admin/*" element={<Admin />} />
              </Route>

              <Route
                path="kage-reference"
                element={
                  <Suspense fallback={<p>Đang tải kiểm kê nguồn…</p>}>
                    <KageReference />
                  </Suspense>
                }
              />
              <Route
                path="buyer/products"
                element={<Navigate to="/products" replace />}
              />
              <Route
                path="buyer/cart"
                element={<Navigate to="/cart" replace />}
              />
              <Route
                path="buyer/wallet"
                element={<Navigate to="/wallet" replace />}
              />
              <Route
                path="buyer/auctions"
                element={<Navigate to="/auctions" replace />}
              />
              <Route path="*" element={<NotFoundState />} />
            </Route>
          </Routes>
          </Suspense>
        </LabProvider>
      </BrowserRouter>
    </SafetyBoundary>
  );
}

export default AppRouter;
