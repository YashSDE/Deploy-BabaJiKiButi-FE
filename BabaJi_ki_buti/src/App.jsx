// App.jsx
import { Routes, Route, useLocation } from "react-router-dom";
import NavBar from "./components/NavBar";
import Loading from "./components/loading";
import { Toaster } from "react-hot-toast";
import { useEffect, useState } from "react";
import { useMe } from "./auth/user/useMe";
import ProtectedRoute from "./auth/ProtectedRoute";
import RequireAdmin from "./auth/RequireAuth";

/* Sections & Pages */
import HomePage from "./page/home/HomePage";
import Product from "./page/shopNow/shop";
import Wishlist from "./page/wishlist/Wishlist";
import NotFound from "./page/error/NotFound";
import LoginPage from "./page/login/LoginPage";
import SignUpPage from "./page/register/SignUpPage";
import PrivacySection from "./page/privacy/PrivacyPage";
import ReturnRefundSection from "./page/returns/ReturnRefundPage";
import TermSection from "./page/terms/TermPage";
import ContactPage from "./page/contact/ContactPage";
import AboutPage from "./page/about/AboutPage";
import SessionsPage from "./page/account/SessionsPage";
import BMIPage from "./page/BMI/BMIPage";
import NutrientPage from "./page/service/nutrient/NutrientPage";
import PanchkarmaPage from "./page/panchkarma/PanchkarmaPage";
import OPDPage from "./page/OPD/OPDPage";
import NaadiPage from "./page/naadi/NaadiPage";
import RemediosPage from "./page/service/remedios/RemediosPage";
import TherapyPage from "./page/service/therapy/TherapyPage";
import CartSection from "./page/cart/CartPage";
import PaymentPage from "./page/payment/paymentPage";
import ThankYou from "./page/order/ThankYou";
import AccountPage from "./page/profile/AccountPage";
import AddressPage from "./page/address/AddressPage";
import PDPpage from "./page/shopNow/products/PDPpage";
import OrderDetails from "./page/orders/OrderDetails";
import FooterSection from "./sections/FooterSection";
import AdminShell from "./components/(admin)/AdminShell";
import DashboardBody from "./components/(admin)/src/component/Dashboard";
import CatalogPage from "./page/admin/catalog/CatalogPage";
import InventoryPage from "./page/admin/inventory/InventoryPage";
import PricingPage from "./page/admin/pricing/PricingPage";
import OrderPage from "./page/admin/orders/OrderPage";
import AddProductPage from "./page/admin/catalog/AddProdPage";
import ReturnPage from "./page/admin/return/ReturnPage";
import CustomerPage from "./page/admin/users/CustomerPage";
import CouponPage from "./page/admin/pricing/coupon/CouponPage";
import AddStockPage from "./page/admin/inventory/AddStockPage";
import AnnouncementsPage from "./components/(admin)/src/component/campaigns/announcements/AnnouncementsPage";
import DoshaPage from "./page/dosha/DoshaPage";
import RootRedirect from "./RootRedirect";
import SubscriptionPage from "./page/admin/subscriptions/SubscriptionPage";
import ReviewPage from "./page/admin/reviews/ReviewPage";
import ReportPage from "./page/admin/reports/ReportPage";
import ReferralLoyaltyPage from "./page/admin/referralloyalty/ReferralLoyaltyPage";
import Subscribe from "./page/subscription/Subscribe";
import AdminUserSubscriptionsHistoryPage from "./components/(admin)/src/component/subscriptions/AdminUserSubscriptionsHistoryPage";
import { ScrollTrigger } from "gsap/all"; // ⬅️ ADD THIS
import AdminProfilePage from "./page/admin/profile/AdminProfilePage";

// App.jsx (top of file, after imports)
function ScrollToTopOnRouteChange() {
  const location = useLocation();

  useEffect(() => {
    // prevent browser from restoring old scroll positions
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    // always jump to top on route change
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [location.pathname]);

  return null;
}


const App = () => {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin");
const isHome = location.pathname === "/home"; // ⬅️ ADD THIS

  const { me, loading: meLoading } = useMe();
  const userId = me?.id ?? null;

  // 🔥 one global loader state
  const [globalLoading, setGlobalLoading] = useState(true);

  // 🔥 run loader on first load + on every route change
  useEffect(() => {
    setGlobalLoading(true);

    const timer = setTimeout(() => {
      setGlobalLoading(false);
    }, 800); // you can change the duration

    return () => clearTimeout(timer);
  }, [location.pathname]);

  // 🔥 When the global loader hides, refresh all ScrollTriggers
useEffect(() => {
  if (!globalLoading) {
    requestAnimationFrame(() => {
      try {
        ScrollTrigger.refresh();
      } catch (e) {
        console.warn("ScrollTrigger.refresh after loader failed", e);
      }
    });
  }
}, [globalLoading]);

// 🔥 Also refresh whenever we land on home (/, /home)
useEffect(() => {
  if (isHome) {
    requestAnimationFrame(() => {
      try {
        ScrollTrigger.refresh();
      } catch (e) {
        // silent
      }
    });
  }
}, [isHome]);

  if (meLoading) return <Loading label="Loading account..." />;
  <ScrollToTopOnRouteChange />


  return (
    <>
      <Toaster reverseOrder={false} />
      <main>
        {/* Global loader on every page change */}
        {globalLoading && <Loading label="Please wait..." />}

        {!isAdminRoute && <NavBar />}

        <Routes>

          <Route path="/" element={<RootRedirect />} />
          <Route path="/home" element={<HomePage />} />


          {/* Public */}
          <Route path="/shop" element={<Product userId={userId} />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<SignUpPage />} />
          <Route path="/terms" element={<TermSection />} />
          <Route path="/privacy" element={<PrivacySection />} />
          <Route path="/return" element={<ReturnRefundSection />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/about" element={<AboutPage userId={userId} />} />
          <Route path="/bmi" element={<BMIPage />} />
          <Route path="/dosha" element={<DoshaPage />} />
          <Route path="/opd" element={<OPDPage />} />
          <Route path="/service/nutrient" element={<NutrientPage />} />
          <Route path="/panchkarma" element={<PanchkarmaPage />} />
          <Route path="/naadi" element={<NaadiPage />} />
          <Route path="/service/remedios" element={<RemediosPage />} />
          <Route path="/service/therapy" element={<TherapyPage />} />
          <Route path="/subscribe" element={<Subscribe userId={userId} />} />
          <Route path="/cart" element={<CartSection userId={userId} />} />
          <Route path="/orders/:id" element={<OrderDetails />} />
          <Route path="/order/thank-you" element={<ThankYou />} />
          <Route path="/profile" element={<AccountPage />} />

          {/* Admin */}
          <Route element={<RequireAdmin />}>
            <Route path="/admin" element={<AdminShell />}>
            <Route index element={<DashboardBody />} />
            <Route path="catalog" element={<CatalogPage />} />
            <Route path="inventory" element={<InventoryPage />} />
            <Route path="pricing" element={<PricingPage />} />
            <Route path="orders" element={<OrderPage />} />
            <Route path="catalog/AddProdPage" element={<AddProductPage />} />
            <Route path="returns" element={<ReturnPage />} />
            <Route path="users" element={<CustomerPage />} />
            <Route path="pricing/coupon/CouponPage" element={<CouponPage />} />
            <Route path="inventory/AddStockPage" element={<AddStockPage />} />
            <Route path="campaigns/announcements" element={<AnnouncementsPage />} />
            <Route path="subscriptions" element={<SubscriptionPage />} />
             <Route path="profile" element={<AdminProfilePage />} />
            <Route
             path="users/:userId/subscriptions"
             element={<AdminUserSubscriptionsHistoryPage />}
           />
            <Route path="reviews" element={<ReviewPage />} />
            <Route path="reports" element={<ReportPage />} />
            <Route path="referralloyalty" element={<ReferralLoyaltyPage />} />
          </Route>
          </Route>
          {/* User Auth Routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/sessions" element={<SessionsPage />} />
            <Route path="/address" element={<AddressPage />} />
            <Route path="/payment" element={<PaymentPage />} />
          </Route>

          {/* Product */}
          <Route path="/products/:slug" element={<PDPpage />} />

          {/* 404 */}
          <Route path="*" element={<NotFound />} />
        </Routes>

        {/* Only show global footer on non-admin and non-home pages */}
        {!isAdminRoute && !isHome && <FooterSection />}
      </main>
    </>
  );
};

export default App;
