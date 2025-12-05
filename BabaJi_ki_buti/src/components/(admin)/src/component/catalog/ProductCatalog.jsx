// ProductCatalog.jsx
import React, { useState, useEffect, useMemo } from "react";
import {
  Search,
  Plus,
  ChevronDown,
  Package,
  Eye,
  Box,
  MoreVertical,
  Edit2,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import {
  getAllProducts,
  updateProductPartial,
  deleteProductApi,
} from "../../../../../auth/product/products";

/* ---------------------- helpers ---------------------- */
const formatINR0 = (num) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(num || 0));

// Parse LocalDateTime from string | number | Date | array | object
const parseAnyDate = (v) => {
  if (v == null) return null;

  if (typeof v === "number") {
    const ms = v < 1e12 ? v * 1000 : v;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v;

  if (Array.isArray(v)) {
    const [Y, M = 1, D = 1, h = 0, m = 0, s = 0, nanos = 0] = v;
    const ms = Math.floor((nanos || 0) / 1e6);
    const d = new Date(Y, (M || 1) - 1, D || 1, h || 0, m || 0, s || 0, ms);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  if (typeof v === "object") {
    const Y = v.year,
      M = v.month,
      D = v.day || v.dayOfMonth || v.day_of_month;
    const h = v.hour ?? 0,
      m = v.minute ?? 0,
      s = v.second ?? 0,
      nanos = v.nano ?? 0;
    if (Y && M && D) {
      const ms = Math.floor((nanos || 0) / 1e6);
      const d = new Date(Y, M - 1, D, h, m, s, ms);
      return Number.isNaN(d.getTime()) ? null : d;
    }
  }

  if (typeof v === "string") {
    let s = v.trim();
    if (!s) return null;
    if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(s)) s = s.replace(" ", "T");
    s = s.replace(/(\.\d{3})\d+$/, "$1");
    let d = new Date(s);
    if (!Number.isNaN(d.getTime())) return d;
    if (!/[zZ]|[+\-]\d{2}:?\d{2}$/.test(s)) {
      d = new Date(s + "Z");
      if (!Number.isNaN(d.getTime())) return d;
    }
  }
  return null;
};

const toDate = (v) => {
  if (!v) return null;
  const d = v instanceof Date ? v : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};

const getRelativeTime = (input) => {
  const date = toDate(input);
  if (!date) return "—";
  const now = new Date();
  const diffMs = now - date;
  if (diffMs < 60000) return "Just now";
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${mins} min${mins > 1 ? "s" : ""} ago`;
  const hours = Math.floor(diffMs / 3600000);
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  const days = Math.floor(diffMs / 86400000);
  return `${days} day${days > 1 ? "s" : ""} ago`;
};

const fmtAbsDateTime = (input) => {
  const d = toDate(input);
  if (!d) return "";
  return d.toLocaleString();
};

const stockBand = (n) => (n >= 50 ? "High" : n >= 15 ? "Medium" : "Low");

const getStatusColor = (s) => {
  switch (s) {
    case "ACTIVE":
      return "bg-green-100 text-green-700";
    case "INACTIVE":
      return "bg-red-100 text-red-700";
    case "DRAFT":
      return "bg-gray-100 text-gray-700";
    case "LOW_STOCK":
      return "bg-orange-100 text-orange-700";
    default:
      return "bg-gray-100 text-gray-700";
  }
};

const getStockColor = (s) =>
  s === "High"
    ? "bg-green-100 text-green-700"
    : s === "Medium"
    ? "bg-orange-100 text-orange-700"
    : "bg-red-100 text-red-700";

const stockClassFromCount = (n) => getStockColor(stockBand(Number(n || 0)));

/* ---------------------- dropdown option lists (NEW) ---------------------- */

const STATUS_OPTIONS = [
  "All Status",
  "ACTIVE",
  "INACTIVE",
  "DRAFT",
  "LOW_STOCK",
];

const CATEGORY_OPTIONS = [
  "All Categories",
  "Immunity & General Wellness",
  "Energy & Stamina",
  "Digestive Health",
  "Nutritional Supplements",
  "Men’s Health",
  "Women’s Health",
  "Weight Management",
];

/* ---------------------- component ---------------------- */
export default function ProductCatalog() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [categoryFilter, setCategoryFilter] = useState("All Categories");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [products, setProducts] = useState([]);

  const [actionMenuOpenId, setActionMenuOpenId] = useState(null);

  // edit modal state
  const [editingProduct, setEditingProduct] = useState(null);
  const [editForm, setEditForm] = useState({
    status: "ACTIVE",
    sellingPrice: "",
    stock: "",
    title: "",
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // NEW: optional info message to show in edit modal
  const [editInfoMessage, setEditInfoMessage] = useState("");

  // NEW: dropdown open state for filters
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const apiItems = await getAllProducts();

        if (import.meta.env?.DEV) {
          console.log("[Catalog] /products/all raw:", apiItems);
        }

        const rows = (apiItems || []).map((p, idx) => {
          const status = p.status || "DRAFT";

          const category =
            Array.isArray(p.categories) && p.categories.length
              ? p.categories
                  .map(
                    (c) => c.categoryName || c.name || c.title || ""
                  )
                  .filter(Boolean)
                  .join(", ")
              : "Uncategorized";

          const variantsCount = Array.isArray(p.variants)
            ? p.variants.length
            : 0;

          const rawUpdated =
            p.updatedAt ??
            p.updated_at ??
            p.audit?.updatedAt ??
            p.audit?.updated_at ??
            null;
          const rawCreated =
            p.createdAt ??
            p.created_at ??
            p.audit?.createdAt ??
            p.audit?.created_at ??
            null;

          const updatedAt = parseAnyDate(rawUpdated ?? rawCreated);

          if (import.meta.env?.DEV) {
            console.log(`[Catalog] row #${idx}`, {
              id: p.productId ?? p.id,
              slug: p.slug,
              title: p.title ?? p.name,
              rawUpdated,
              rawCreated,
              parsedUpdated: updatedAt,
            });
          }

          const sellingPrice = p.sellingPrice ?? null;
          const mrp = p.mrp ?? null;

          let priceRange = "—";
          if (sellingPrice && mrp) {
            priceRange = `${formatINR0(
              sellingPrice
            )} (MRP ${formatINR0(mrp)})`;
          } else if (sellingPrice) {
            priceRange = `${formatINR0(sellingPrice)}`;
          }

          return {
            id: p.productId ?? p.id,
            slug: p.slug,
            name: p.title ?? p.name ?? p.slug,
            title: p.title ?? p.name ?? p.slug,
            code: (p.slug || "").toUpperCase(),
            image: p.productImg || "/images/box.svg",
            status,
            category,
            variants: variantsCount,
            sellingPrice,
            mrp,
            priceRange,
            stock: Number(p.stock ?? 0),
            updated: updatedAt,
          };
        });

        setProducts(rows);
      } catch (e) {
        console.error("[Catalog] Failed to load products", e);
        setError("Failed to load products");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchesSearch =
        !q ||
        (p.name || "").toLowerCase().includes(q) ||
        (p.code || "").toLowerCase().includes(q) ||
        (p.slug || "").toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "All Status" || p.status === statusFilter;
      const matchesCategory =
        categoryFilter === "All Categories" ||
        (p.category || "")
          .split(",")
          .map((s) => s.trim())
          .includes(categoryFilter);
      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [products, searchQuery, statusFilter, categoryFilter]);

  const stats = useMemo(() => {
    const total = products.length;
    const active = products.filter((p) => p.status === "ACTIVE").length;
    const inactive = products.filter((p) => p.status === "INACTIVE").length;
    const lowStock = products.filter((p) => {
      const band = stockBand(p.stock);
      return band === "Low" || p.status === "LOW_STOCK";
    }).length;
    return {
      totalProducts: total,
      activeProducts: active,
      inactiveProducts: inactive,
      lowStockProducts: lowStock,
    };
  }, [products]);

  /* ---------------------- edit / delete handlers ---------------------- */

  const openEditModal = (product, infoMessage = "") => {
    setEditingProduct(product);
    setEditForm({
      status: product.status || "ACTIVE",
      sellingPrice: product.sellingPrice != null ? product.sellingPrice : "",
      stock: product.stock != null ? product.stock : "",
      title: product.title || product.name || "",
    });
    setEditInfoMessage(infoMessage); // <--- set message if provided
    setActionMenuOpenId(null);
  };

  const closeEditModal = () => {
    setEditingProduct(null);
    setSavingEdit(false);
    setEditInfoMessage(""); // <--- reset
  };

  const handleEditChange = (field, value) => {
    setEditForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSaveEdit = async () => {
    if (!editingProduct) return;

    const payload = {
      status: editForm.status,
      sellingPrice:
        editForm.sellingPrice !== "" ? Number(editForm.sellingPrice) : null,
      stock: editForm.stock !== "" ? Number(editForm.stock) : null,
      title: editForm.title,
    };

    setSavingEdit(true);
    try {
      const updated = await updateProductPartial(editingProduct.id, payload);

      // Update local state so table refreshes
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== editingProduct.id) return p;

          const newSelling = payload.sellingPrice ?? p.sellingPrice;
          const newMrp = p.mrp;

          let priceRange = "—";
          if (newSelling && newMrp) {
            priceRange = `${formatINR0(
              newSelling
            )} (MRP ${formatINR0(newMrp)})`;
          } else if (newSelling) {
            priceRange = `${formatINR0(newSelling)}`;
          }

          return {
            ...p,
            status: payload.status ?? p.status,
            sellingPrice: newSelling,
            stock: payload.stock ?? p.stock,
            title: payload.title ?? p.title,
            name: payload.title || p.name,
            priceRange,
          };
        })
      );

      alert("Product updated successfully.");
      closeEditModal();
    } catch (e) {
      console.error("[Catalog] Failed to update product", e);
      const msg =
        e?.response?.data?.message ||
        e?.response?.data?.error ||
        "Failed to update product.";
      alert(msg);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (product) => {
    if (!product) return;

    const ok = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );
    if (!ok) return;

    setDeletingId(product.id);
    try {
      await deleteProductApi(product.id);

      // ✅ Only remove from UI if delete really succeeded
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      alert("Product deleted successfully.");
    } catch (e) {
      console.error("[Catalog] Failed to delete product", e);
      const msgFromBackend =
        e?.response?.data?.message || e?.response?.data?.error || "";

      // Show a clear message
      alert(
        (msgFromBackend ||
          "This product cannot be deleted right now (most likely mapped to carts or wishlists).") +
          "\n\nYou can mark this product as INACTIVE instead of deleting."
      );

      // 🔁 Open edit modal with status preset to INACTIVE
      openEditModal(
        { ...product, status: "INACTIVE" },
        "This product could not be deleted (probably mapped with carts/wishlists). Please mark it as INACTIVE instead."
      );
    } finally {
      setDeletingId(null);
      setActionMenuOpenId(null);
    }
  };

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-1">
            Product Catalog
          </h1>
          <p className="text-gray-600">
            Manage your Ayurveda products, variants, and inventory
          </p>
        </div>
        <button
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 font-medium transition-colors"
          onClick={() => (window.location.href = "catalog/addProdPage")}
        >
          <Plus className="w-5 h-5" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Stats */}
      {/* Stats */}
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
  {/* Total products */}
  <div className="bg-white rounded-lg border border-gray-200 p-5">
    <div className="flex items-center justify-between mb-3">
      <span className="text-sm font-medium text-gray-600">
        Total Products
      </span>
      <Package className="w-5 h-5 text-gray-400" />
    </div>
    <div className="text-2xl font-bold text-gray-900 mb-1">
      {stats.totalProducts}
    </div>
    {/* label */}
    <p className="text-sm text-gray-500 mt-1">
      All items in catalog
    </p>
  </div>

  {/* Active */}
  <div className="bg-white rounded-lg border border-gray-200 p-5">
    <div className="flex items-center justify-between mb-3">
      <span className="text-sm font-medium text-gray-600">
        Active Products
      </span>
      <Eye className="w-5 h-5 text-gray-400" />
    </div>
    <div className="text-2xl font-bold text-gray-900 mb-1">
      {stats.activeProducts}
    </div>
    {/* label */}
    <p className="text-sm font-medium text-emerald-600">
      Currently live / visible
    </p>
  </div>

  {/* Inactive */}
  <div className="bg-white rounded-lg border border-gray-200 p-5">
    <div className="flex items-center justify-between mb-3">
      <span className="text-sm font-medium text-gray-600">
        Inactive Products
      </span>
      <Box className="w-5 h-5 text-gray-400" />
    </div>
    <div className="text-2xl font-bold text-gray-900 mb-1">
      {stats.inactiveProducts}
    </div>
    {/* label */}
    <p className="text-sm font-medium text-amber-600">
      Hidden / paused items
    </p>
  </div>

  {/* Low stock */}
  <div className="bg-white rounded-lg border border-gray-200 p-5">
    <div className="flex items-center justify-between mb-3">
      <span className="text-sm font-medium text-gray-600">
        Low Stock
      </span>
      <AlertTriangle className="w-5 h-5 text-gray-400" />
    </div>
    <div className="text-2xl font-bold text-gray-900 mb-1">
      {stats.lowStockProducts}
    </div>
    {/* label */}
    <p className="text-sm font-medium text-red-600">
      Needs restocking soon
    </p>
  </div>
</div>


      {/* Products */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-900 mb-1">
            Products
          </h2>
          <p className="text-sm text-gray-600">
            Search and filter your product catalog
          </p>
        </div>

        {/* Filters */}
        <div className="p-4 border-b border-gray-200 flex items-center space-x-4">
          <div className="flex items-center space-x-2 flex-1 max-w-md bg-gray-50 px-3 py-2 rounded-lg">
            <Search className="w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 outline-none text-sm text-gray-600 bg-transparent"
            />
          </div>

          {/* Status filter - custom dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setIsStatusDropdownOpen((prev) => !prev)
              }
              className="flex items-center justify-between gap-2 min-w-[150px] bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <span className="truncate">
                {statusFilter || "All Status"}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-gray-400 transition-transform ${
                  isStatusDropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isStatusDropdownOpen && (
              <div className="absolute right-0 mt-2 w-48 rounded-xl shadow-lg bg-white border border-gray-100 z-30 max-h-60 overflow-y-auto">
                <div className="py-1 text-sm text-gray-700">
                  {STATUS_OPTIONS.map((option) => {
                    const isActive = option === statusFilter;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => {
                          setStatusFilter(option);
                          setIsStatusDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 flex items-center justify-between hover:bg-gray-50 ${
                          isActive ? "bg-emerald-50 text-emerald-700" : ""
                        }`}
                      >
                        <span>{option}</span>
                        {isActive && (
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Category filter - custom dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setIsCategoryDropdownOpen((prev) => !prev)
              }
              className="flex items-center justify-between gap-2 min-w-[200px] bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <span className="truncate">
                {categoryFilter || "All Categories"}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-gray-400 transition-transform ${
                  isCategoryDropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isCategoryDropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl shadow-lg bg-white border border-gray-100 z-30 max-h-60 overflow-y-auto">
                <div className="py-1 text-sm text-gray-700">
                  {CATEGORY_OPTIONS.map((option) => {
                    const isActive = option === categoryFilter;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => {
                          setCategoryFilter(option);
                          setIsCategoryDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 flex items-center justify-between hover:bg-gray-50 ${
                          isActive ? "bg-emerald-50 text-emerald-700" : ""
                        }`}
                      >
                        <span className="truncate">{option}</span>
                        {isActive && (
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Table / Loading / Error */}
        {loading ? (
          <div className="p-8 text-center text-gray-600">
            Loading products…
          </div>
        ) : error ? (
          <div className="p-8 text-center text-red-600">{error}</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Image
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Product
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Category
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Variants
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Price
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Stock
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Updated
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredProducts.map((product) => (
                    <tr
                      key={product.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center overflow-hidden">
                          <img
                            src={product.image}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-semibold text-gray-900">
                          {product.name}
                        </div>
                        <div className="text-sm text-gray-500">
                          {product.code}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                            product.status
                          )}`}
                        >
                          {product.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {product.category}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {product.variants} variants
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">
                        {product.priceRange}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${stockClassFromCount(
                            product.stock
                          )}`}
                        >
                          {product.stock}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-sm text-gray-500">
                        <span title={fmtAbsDateTime(product.updated)}>
                          {getRelativeTime(product.updated)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="relative inline-block text-left">
                          <button
                            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                            onClick={() =>
                              setActionMenuOpenId((prev) =>
                                prev === product.id ? null : product.id
                              )
                            }
                          >
                            <MoreVertical className="w-4 h-4 text-gray-600" />
                          </button>

                          {actionMenuOpenId === product.id && (
                            <div className="origin-top-right absolute right-0 mt-2 w-40 rounded-lg shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-10">
                              <div className="py-1 text-sm text-gray-700">
                                <button
                                  className="w-full flex items-center gap-2 px-4 py-2 hover:bg-gray-100"
                                  onClick={() => openEditModal(product)}
                                >
                                  <Edit2 className="w-4 h-4" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  className="w-full flex items-center gap-2 px-4 py-2 hover:bg-gray-100 text-red-600"
                                  onClick={() => handleDelete(product)}
                                  disabled={deletingId === product.id}
                                >
                                  <Trash2 className="w-4 h-4" />
                                  <span>
                                    {deletingId === product.id
                                      ? "Deleting..."
                                      : "Delete"}
                                  </span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredProducts.length === 0 && (
              <div className="text-center py-12">
                <Package className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-600 mb-2">No products found</p>
                <p className="text-sm text-gray-500">
                  Try adjusting your search or filters
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Edit Modal */}
      {editingProduct && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-20">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6">
            <div className="mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Edit Product
              </h3>
              <p className="text-sm text-gray-500">
                Update basic fields for{" "}
                <span className="font-medium">
                  {editingProduct.name}
                </span>
              </p>

              {editInfoMessage && (
                <div className="mt-3 flex items-start gap-2 rounded-md bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
                  <AlertTriangle className="w-4 h-4 mt-0.5" />
                  <p>{editInfoMessage}</p>
                </div>
              )}
            </div>

            <div className="space-y-4">
              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Title (EN)
                </label>
                <input
                  type="text"
                  value={editForm.title}
                  onChange={(e) =>
                    handleEditChange("title", e.target.value)
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Status */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <select
                  value={editForm.status}
                  onChange={(e) =>
                    handleEditChange("status", e.target.value)
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                  <option value="DRAFT">DRAFT</option>
                  <option value="LOW_STOCK">LOW_STOCK</option>
                </select>
              </div>

              {/* Selling price + stock */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Selling Price (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={editForm.sellingPrice}
                    onChange={(e) =>
                      handleEditChange("sellingPrice", e.target.value)
                    }
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Stock
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={editForm.stock}
                    onChange={(e) =>
                      handleEditChange("stock", e.target.value)
                    }
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                className="px-4 py-2 text-sm rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
                onClick={closeEditModal}
                disabled={savingEdit}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-4 py-2 text-sm rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
                onClick={handleSaveEdit}
                disabled={savingEdit}
              >
                {savingEdit ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
