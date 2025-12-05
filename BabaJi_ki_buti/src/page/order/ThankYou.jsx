// src/pages/order/ThankYou.jsx
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { orderApi } from "../../auth/order/orderApi";
import {
  IndianRupee,
  CheckCircle2,
  XCircle,
  RotateCw,
  FileDown,
  MapPin,
} from "lucide-react";
import { useMe } from "../../auth/user/useMe";
import { cartApi } from "../../auth/cart/cartApi";
import { getProductById } from "../../auth/product/products";

const INR = (n) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(n || 0));

const PRODUCT_PLACEHOLDER =
  "https://placehold.co/1024x1024/f6f6f6/9aa1a9?text=Product+Image";

export default function ThankYou() {
  const [params] = useSearchParams();
  const publicOrderId = params.get("orderId");

  const { me } = typeof useMe === "function" ? useMe() : { me: null };
  const userId = me?.id ?? null;

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [softError, setSoftError] = useState("");
  const triesRef = useRef(0);
  const maxPolls = 7;
  const pollDelayMs = 4000;

  const cleanedCartRef = useRef(false);

  // Cache productId -> image URL for order items
  const [productImages, setProductImages] = useState({});

  const fetchOrder = useCallback(async () => {
    if (!publicOrderId) {
      setSoftError("Missing order id in URL.");
      setLoading(false);
      return;
    }
    try {
      setSoftError("");
      const data = await orderApi.getSmartByPublicId(publicOrderId);
      setOrder(data || null);
    } catch (e) {
      setSoftError(e?.message || "Failed to fetch your order.");
    } finally {
      setLoading(false);
    }
  }, [publicOrderId]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  // Poll while not PAID
  useEffect(() => {
    if (!order || loading) return;
    const shouldPoll =
      order?.paymentStatus !== "PAID" && triesRef.current < maxPolls;
    if (!shouldPoll) return;

    const t = setTimeout(async () => {
      triesRef.current += 1;
      try {
        const data = await orderApi.getSmartByPublicId(publicOrderId);
        setOrder(data || null);
      } catch {
        /* ignore */
      }
    }, pollDelayMs);

    return () => clearTimeout(t);
  }, [order, loading, publicOrderId]);

  const status = order?.paymentStatus;
  const isPaid = status === "PAID";

  const onTryAgain = () => {
    window.location.assign("/payment");
  };

  const API_BASE =
    (typeof window !== "undefined" && window.API_BASE_URL) ||
    import.meta?.env?.VITE_API_BASE ||
    "";

  const toUrl = (path) =>
    API_BASE
      ? API_BASE.replace(/\/+$/, "") +
        (path.startsWith("/") ? path : `/${path}`)
      : path;

  const onDownloadReceipt = () => {
    if (!publicOrderId) return;
    const path = `/api/orders/public/${encodeURIComponent(
      publicOrderId
    )}/receipt`;
    window.open(toUrl(path), "_blank", "noopener,noreferrer");
  };

  // After payment success, remove purchased products from cart
  useEffect(() => {
    if (!order || !userId) return;
    if (order.paymentStatus !== "PAID") return;
    if (cleanedCartRef.current) return;

    cleanedCartRef.current = true;

    (async () => {
      try {
        const lines = order.items || [];
        const productIds = lines
          .map((row) => row.productId ?? row.product_id ?? null)
          .filter(Boolean);

        if (productIds.length > 0) {
          await cartApi.removePurchasedProducts(userId, productIds);
        }
      } catch (e) {
        console.error("Post-payment cart cleanup failed", e);
      }
    })();
  }, [order, userId]);

  // Fetch product info for images once order is loaded
  useEffect(() => {
    if (!order?.items || order.items.length === 0) return;

    let cancelled = false;

    (async () => {
      const ids = Array.from(
        new Set(
          order.items
            .map(
              (row) =>
                row.productId ??
                row.product_id ??
                row.product?.id ??
                row.product?.productId ??
                null
            )
            .filter(Boolean)
        )
      );

      if (!ids.length) return;

      try {
        const pairs = await Promise.all(
          ids.map(async (id) => {
            try {
              const p = await getProductById(id);
              return [id, p];
            } catch {
              return [id, null];
            }
          })
        );

        if (cancelled) return;

        const next = {};
        for (const [id, p] of pairs) {
          if (!p) continue;
          const img =
            p.productImg ||
            p.image ||
            p.image1 ||
            p.productImage ||
            p.thumbnail ||
            p.imageUrl ||
            PRODUCT_PLACEHOLDER;
          next[id] = img;
        }

        setProductImages((prev) => ({ ...prev, ...next }));
      } catch (e) {
        console.error("Failed to fetch product images for order items", e);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [order]);

  // Decide which image to show for each order line
  const resolveItemImage = (row) => {
    if (!row) return PRODUCT_PLACEHOLDER;

    // 1. direct fields on the row
    const direct =
      row.productImg ||
      row.image ||
      row.image1 ||
      row.productImage ||
      row.thumbnail ||
      row.imageUrl;

    if (direct) return direct;

    // 2. nested product object if present
    const pr = row.product;
    const nested =
      pr?.productImg ||
      pr?.image ||
      pr?.image1 ||
      pr?.productImage ||
      pr?.thumbnail ||
      pr?.imageUrl;

    if (nested) return nested;

    // 3. lookup from productImages map
    const pid =
      row.productId ??
      row.product_id ??
      pr?.id ??
      pr?.productId ??
      null;

    if (pid && productImages[pid]) return productImages[pid];

    // 4. fallback
    return PRODUCT_PLACEHOLDER;
  };

  const totalItems = (order?.items || []).reduce(
    (sum, it) => sum + Number(it.quantity || 0),
    0
  );

  return (
    <div className="min-h-screen bg-[#faeade]">
      {/* Top bar with soft gradient + stepper */}
      <header className="sticky top-0 z-20 bg-gradient-to-b from-[#faeade] to-[#f7d8c9] border-b border-[#f1c5b6] backdrop-blur">
        <div className="max-w-7xl h-50 pt-20 mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/80 ring-1 ring-[#f1c5b6] shadow-sm">
              <span className="text-sm font-bold text-[#c85f46]">BB</span>
            </span>
            <span className="font-extrabold text-xl tracking-[0.22px] text-[#4b3029]">
              BabajiKiButi
            </span>
          </div>

          <div className="hidden md:flex items-center gap-2 text-[11px] font-medium text-[#7b554a]">
            <span className="px-3 py-1 rounded-full bg-white/80 ring-1 ring-[#f1c5b6]">
              Cart
            </span>
            <span className="w-5 h-[1px] bg-[#e1b7a8]" />
            <span className="px-3 py-1 rounded-full bg-white/80 ring-1 ring-[#f1c5b6]">
              Address
            </span>
            <span className="w-5 h-[1px] bg-[#e1b7a8]" />
            <span className="px-3 py-1 rounded-full bg-white/80 ring-1 ring-[#f1c5b6]">
              Payment
            </span>
            <span className="w-5 h-[1px] bg-[#e1b7a8]" />
            <span
              className={`px-3 py-1 rounded-full ring-1 ring-inset ${
                isPaid
                  ? "bg-[#e4f7eb] text-[#166534] ring-[#bbf7d0]"
                  : "bg-[#fde8d9] text-[#9a3412] ring-[#fdba74]"
              }`}
            >
              {isPaid ? "Order Placed" : "Payment Pending"}
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-3 sm:px-4 py-6 sm:py-10 space-y-4">
        {/* Top banner */}
        {loading ? null : !softError && (
          <section className="bg-white/90 rounded-2xl shadow-sm border border-[#f1c5b6] ring-1 ring-inset ring-[#f7d8c9] px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start gap-3">
              <div
                className={`mt-0.5 inline-flex items-center justify-center w-9 h-9 rounded-full ${
                  isPaid
                    ? "bg-[#e4f7eb] text-[#15803d]"
                    : "bg-[#fde8d9] text-[#c05621]"
                }`}
              >
                {isPaid ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <RotateCw className="w-5 h-5 animate-spin-slow" />
                )}
              </div>
              <div>
                <p className="text-sm sm:text-base font-semibold text-[#3b2521]">
                  {isPaid
                    ? "Thank you, your order has been placed."
                    : "We are confirming your payment."}
                </p>
                <p className="text-xs sm:text-sm text-[#6d4b42] mt-1">
                  Order reference:{" "}
                  <span className="font-mono font-medium">
                    {order?.orderNumber || publicOrderId || "-"}
                  </span>
                </p>
                <p className="text-xs sm:text-sm text-[#9b7064] mt-0.5">
                  You’ll receive updates on WhatsApp / SMS as soon as your
                  order is packed and shipped.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 sm:gap-3 justify-start sm:justify-end">
              <Link
                to="/orders"
                className="px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#f1c5b6] text-[#4b3029] font-medium bg-white/90 hover:bg-[#fdeee7]"
              >
                View all orders
              </Link>
              <Link
                to="/"
                className="px-3 py-2 text-xs sm:text-sm rounded-lg font-semibold bg-[#cc7f66] text-white hover:bg-[#b86f59] shadow-sm"
              >
                Continue shopping
              </Link>
            </div>
          </section>
        )}

        {/* Loading / error cards */}
        {loading ? (
          <section className="bg-white/90 rounded-2xl border border-[#f1c5b6] ring-1 ring-inset ring-[#f7d8c9] shadow-sm p-6">
            <div className="flex items-center gap-3 text-[#6d4b42]">
              <RotateCw className="animate-spin" />
              <span>Confirming your payment and fetching order details…</span>
            </div>
          </section>
        ) : softError ? (
          <section className="bg-white/90 rounded-2xl border border-red-200 shadow-sm p-6">
            <div className="flex items-center gap-3 text-red-700">
              <XCircle />
              <span>{softError}</span>
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                onClick={fetchOrder}
                className="px-4 py-2 rounded-lg font-semibold bg-[#fdeee7] text-[#4b3029] border border-[#f1c5b6] hover:bg-[#fbd8c9]"
              >
                Retry
              </button>
              <Link
                to="/"
                className="px-4 py-2 rounded-lg font-semibold bg-[#cc7f66] text-white hover:bg-[#b86f59]"
              >
                Go to homepage
              </Link>
            </div>
          </section>
        ) : (
          <>
            {/* Pending payment notice */}
            {!isPaid && (
              <section className="bg-[#fff7eb] border border-[#fcd9b6] rounded-2xl shadow-sm px-4 sm:px-6 py-4">
                <div className="flex items-start gap-3">
                  <XCircle className="mt-0.5 text-[#b45309]" />
                  <div>
                    <p className="font-semibold text-[#92400e] text-sm">
                      {order?.paymentStatus === "NOT_PAID"
                        ? "Payment not completed"
                        : "Payment pending"}
                    </p>
                    <p className="text-xs sm:text-sm text-[#7c2d12] mt-1">
                      If you have already paid, this page will refresh with the
                      latest status. Otherwise, complete your payment to confirm
                      the order.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        onClick={fetchOrder}
                        className="px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-white/90 text-[#92400e] border border-[#fed7aa] hover:bg-[#fffbeb]"
                      >
                        Refresh status
                      </button>
                      <button
                        onClick={onTryAgain}
                        className="px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-[#f97316] text-white hover:bg-[#ea580c]"
                      >
                        Try payment again
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Main layout */}
            <section className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)] gap-4 sm:gap-6">
              {/* LEFT */}
              <div className="space-y-4">
                {/* Status strip */}
                <div className="bg-white/90 rounded-2xl border border-[#f1c5b6] ring-1 ring-inset ring-[#f7d8c9] shadow-sm p-4 flex items-start gap-3">
                  <div className="p-2 rounded-full bg-[#fdeee7] text-[#c85f46]">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#3b2521]">
                      {isPaid
                        ? "Order confirmed"
                        : "Order created, awaiting payment confirmation"}
                    </p>
                    <p className="text-xs sm:text-sm text-[#7b554a] mt-1">
                      {isPaid
                        ? "We’ll notify you once your items are packed and handed over to the courier."
                        : "Complete your payment to reserve your items and confirm this order."}
                    </p>
                  </div>
                </div>

                {/* Address */}
                <div className="bg-white/90 rounded-2xl border border-[#f1c5b6] ring-1 ring-inset ring-[#f7d8c9] shadow-sm p-4 sm:p-5">
                  <div className="flex items-center gap-2 text-[#3b2521] font-semibold text-sm mb-2">
                    <MapPin size={18} className="text-[#c85f46]" />
                    Delivery address
                  </div>
                  <div className="text-xs sm:text-sm text-[#6d4b42] leading-relaxed space-y-0.5">
                    <div>
                      {order?.shipping?.name} — {order?.shipping?.phone}
                    </div>
                    <div className="mt-1">
                      {order?.shipping?.fullAddress}
                      {order?.shipping?.locality
                        ? `, ${order?.shipping?.locality}`
                        : ""}
                    </div>
                    <div>
                      {order?.shipping?.city}, {order?.shipping?.state}{" "}
                      {order?.shipping?.zipCode}
                    </div>
                  </div>
                </div>

                {/* Items */}
                <div className="bg-white/90 rounded-2xl border border-[#f1c5b6] ring-1 ring-inset ring-[#f7d8c9] shadow-sm">
                  <div className="px-4 sm:px-5 py-3 border-b border-[#f1c5b6] flex items-center justify-between">
                    <div className="text-sm font-semibold text-[#3b2521]">
                      Items in this order
                    </div>
                    <div className="text-xs text-[#7b554a]">
                      {totalItems} {totalItems === 1 ? "item" : "items"}
                    </div>
                  </div>

                  <div className="divide-y divide-[#f4cec0]">
                    {(order?.items || []).map((it, idx) => {
                      const qty = Number(it.quantity || 0);
                      const unit = INR(it.price);
                      const line = INR(it.totalAmount);
                      const imgSrc = resolveItemImage(it);
                      const title =
                        it.productName || it.name || it.title || "Product";

                      return (
                        <div
                          key={it.id ?? idx}
                          className="px-4 sm:px-5 py-3 flex gap-3"
                        >
                          {/* Product thumbnail */}
                          <div className="w-14 h-14 rounded-xl border border-[#f1c5b6] bg-[#fff7f1] flex items-center justify-center overflow-hidden">
                            <img
                              src={imgSrc}
                              alt={title}
                              loading="lazy"
                              onError={(e) => {
                                e.currentTarget.src = PRODUCT_PLACEHOLDER;
                              }}
                              className="w-full h-full object-contain"
                            />
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium text-[#3b2521] line-clamp-2">
                              {title}
                            </div>
                            <div className="mt-1 text-xs text-[#7b554a]">
                              Qty: {qty}
                            </div>
                          </div>

                          <div className="text-right text-xs sm:text-sm text-[#3b2521]">
                            <div>{unit}</div>
                            <div className="text-[11px] text-[#9b7064]">
                              Total: {line}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* RIGHT */}
              <aside className="space-y-4">
                {/* Price details */}
                <div className="bg-white/90 rounded-2xl border border-[#f1c5b6] ring-1 ring-inset ring-[#f7d8c9] shadow-sm">
                  <div className="px-4 sm:px-5 py-3 border-b border-[#f1c5b6]">
                    <p className="text-sm font-semibold text-[#3b2521]">
                      Price details
                    </p>
                  </div>

                  <div className="px-4 sm:px-5 py-4 text-xs sm:text-sm text-[#4b3029] space-y-2">
                    <div className="flex justify-between">
                      <span>
                        Price ({totalItems}{" "}
                        {totalItems === 1 ? "item" : "items"})
                      </span>
                      <span className="font-medium">
                        {INR(order?.subtotal)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Discount</span>
                      <span className="font-medium text-[#15803d]">
                        – {INR(order?.discountAmount)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Shipping</span>
                      <span className="font-medium">
                        {INR(order?.shippingAmount)}
                      </span>
                    </div>
                    <div className="h-px my-2 bg-gradient-to-r from-[#f1c5b6] to-transparent" />
                    <div className="flex justify-between text-sm sm:text-base">
                      <span className="font-semibold">Total amount</span>
                      <span className="font-extrabold text-[#c85f46] inline-flex items-center gap-1">
                        <IndianRupee size={14} />
                        {INR(order?.netAmount)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="bg-white/90 rounded-2xl border border-[#f1c5b6] ring-1 ring-inset ring-[#f7d8c9] shadow-sm p-4 space-y-3">
                  {isPaid ? (
                    <>
                      <button
                        onClick={onDownloadReceipt}
                        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg font-semibold bg-[#15803d] text-white hover:bg-[#166534] text-xs sm:text-sm shadow-sm"
                      >
                        <FileDown size={16} /> Download invoice
                      </button>
                      <Link
                        to="/orders"
                        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg font-semibold bg-[#fdeee7] text-[#4b3029] hover:bg-[#fbd8c9] border border-[#f1c5b6] text-xs sm:text-sm"
                      >
                        View order details
                      </Link>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={onTryAgain}
                        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg font-semibold bg-[#cc7f66] text-white hover:bg-[#b86f59] text-xs sm:text-sm shadow-sm"
                      >
                        Complete payment
                      </button>
                      <button
                        onClick={fetchOrder}
                        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg font-semibold bg-[#fdeee7] text-[#4b3029] hover:bg-[#fbd8c9] border border-[#f1c5b6] text-xs sm:text-sm"
                      >
                        Refresh status
                      </button>
                    </>
                  )}
                </div>

                {/* Help box */}
                <div className="bg-white/80 rounded-2xl border border-[#f1c5b6] p-3 text-[11px] sm:text-xs text-[#7b554a]">
                  <p>
                    Need help with this order? Visit{" "}
                    <Link
                      to="/help"
                      className="text-[#c85f46] font-medium hover:underline"
                    >
                      Help &amp; Support
                    </Link>
                    .
                  </p>
                </div>
              </aside>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
