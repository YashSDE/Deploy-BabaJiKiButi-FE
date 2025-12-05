import React, { useState, useMemo } from "react";
import {
  TrendingUp,
  Download,
  Calendar,
  Filter,
  BarChart3,
  Users,
  ShoppingCart,
  Package,
  IndianRupee,
  Eye,
  ChevronDown,
  FileText,
  Clock,
  RefreshCw,
} from "lucide-react";

// Helper to format INR
const formatINR = (num) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(num || 0));

// Sample data generator (scaled by dateRange)
const generateSampleData = (range) => {
  const categories = [
    "Immunity & General Wellness",
    "Energy & Stamina",
    "Digestive Health",
    "Men's Health",
    "Women's Health",
  ];

  // Simple multiplier based on selected range
  const rangeMultiplierMap = {
    today: 0.2,
    "7days": 0.4,
    "30days": 1,
    "90days": 1.8,
    thisMonth: 1.2,
    lastMonth: 1.1,
    thisYear: 3.5,
    custom: 1,
  };
  const m = rangeMultiplierMap[range] ?? 1;

  const salesByCategory = categories.map((cat) => ({
    category: cat,
    revenue: Math.floor((Math.random() * 500000 + 100000) * m),
    orders: Math.floor((Math.random() * 500 + 50) * m),
    units: Math.floor((Math.random() * 1000 + 100) * m),
  }));

  const topProducts = Array.from({ length: 10 }, (_, i) => ({
    id: i + 1,
    name: `Ayurvedic Product ${i + 1}`,
    sku: `SKU-${1000 + i}`,
    revenue: Math.floor((Math.random() * 200000 + 50000) * m),
    units: Math.floor((Math.random() * 500 + 50) * m),
    avgPrice: Math.floor(Math.random() * 2000 + 500),
  }));

  const customerMetrics = {
    totalCustomers: Math.floor(12458 * m),
    newCustomers: Math.floor(842 * m),
    returningCustomers: Math.floor(11616 * m),
    avgOrderValue: 1847,
    customerLifetimeValue: 4521,
  };

  const orderMetrics = {
    totalOrders: Math.floor(8945 * m),
    completedOrders: Math.floor(7823 * m),
    pendingOrders: Math.floor(456 * m),
    cancelledOrders: Math.floor(666 * m),
    avgOrderValue: 1847,
    totalRevenue: Math.floor(16521847 * m),
  };

  const dailySales = Array.from({ length: 30 }, (_, i) => ({
    date: new Date(Date.now() - (29 - i) * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0],
    revenue: Math.floor((Math.random() * 100000 + 200000) * m),
    orders: Math.floor((Math.random() * 100 + 150) * m),
  }));

  return {
    salesByCategory,
    topProducts,
    customerMetrics,
    orderMetrics,
    dailySales,
  };
};

export default function ReportSection() {
  const [dateRange, setDateRange] = useState("30days");
  const [reportType, setReportType] = useState("overview");
  const [isDateDropdownOpen, setIsDateDropdownOpen] = useState(false);
  const [isReportTypeDropdownOpen, setIsReportTypeDropdownOpen] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const data = useMemo(() => generateSampleData(dateRange), [dateRange]);

  const dateRangeOptions = [
    { value: "today", label: "Today" },
    { value: "7days", label: "Last 7 Days" },
    { value: "30days", label: "Last 30 Days" },
    { value: "90days", label: "Last 90 Days" },
    { value: "thisMonth", label: "This Month" },
    { value: "lastMonth", label: "Last Month" },
    { value: "thisYear", label: "This Year" },
    { value: "custom", label: "Custom Range" },
  ];

  const reportTypes = [
    { value: "overview", label: "Overview Report", icon: BarChart3 },
    { value: "sales", label: "Sales Report", icon: TrendingUp },
    { value: "products", label: "Products Report", icon: Package },
    { value: "customers", label: "Customers Report", icon: Users },
    { value: "orders", label: "Orders Report", icon: ShoppingCart },
  ];

  const handleExport = async (format) => {
    setIsExporting(true);
    setIsExportMenuOpen(false);
    // Simulate export
    await new Promise((resolve) => setTimeout(resolve, 1500));
    alert(`Exporting ${reportType} report as ${format.toUpperCase()} for "${dateRange}" range...`);
    setIsExporting(false);
  };

  const currentDateLabel =
    dateRangeOptions.find((opt) => opt.value === dateRange)?.label ||
    "Last 30 Days";
  const currentReportType =
    reportTypes.find((rt) => rt.value === reportType)?.label || "Overview Report";

  const maxRevenue =
    data.salesByCategory.length > 0
      ? Math.max(...data.salesByCategory.map((c) => c.revenue))
      : 1;

  const sortedTopProducts = useMemo(
    () =>
      [...data.topProducts].sort((a, b) => b.revenue - a.revenue),
    [data.topProducts]
  );

  return (
    <>
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-1">
            Reports &amp; Analytics
          </h1>
          <p className="text-gray-600">
            Comprehensive insights into sales, customers, and operations
          </p>
          <div className="mt-2 inline-flex items-center gap-2 text-xs text-gray-500">
            <FileText className="w-3 h-3" />
            <span>{currentReportType}</span>
            <span>•</span>
            <Calendar className="w-3 h-3" />
            <span>{currentDateLabel}</span>
          </div>
        </div>
        <div className="flex gap-3">
          <button
            className="bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg flex items-center space-x-2 font-medium transition-colors"
            onClick={() => window.location.reload()}
          >
            <RefreshCw className="w-4 h-4" />
            <span>Refresh</span>
          </button>
          <div className="relative">
            <button
              disabled={isExporting}
              className={`${
                isExporting ? "bg-emerald-400" : "bg-emerald-600 hover:bg-emerald-700"
              } text-white px-4 py-2 rounded-lg flex items-center space-x-2 font-medium transition-colors disabled:opacity-70 disabled:cursor-not-allowed`}
              onClick={() => setIsExportMenuOpen((prev) => !prev)}
            >
              <Download
                className={`w-4 h-4 ${isExporting ? "animate-spin" : ""}`}
              />
              <span>{isExporting ? "Exporting..." : "Export"}</span>
              <ChevronDown className="w-4 h-4" />
            </button>
            {isExportMenuOpen && !isExporting && (
              <div className="absolute right-0 mt-2 w-40 rounded-lg shadow-lg bg-white border border-gray-100 z-30">
                <div className="py-1 text-sm text-gray-700">
                  <button
                    onClick={() => handleExport("csv")}
                    className="w-full text-left px-4 py-2 hover:bg-gray-50"
                  >
                    Export as CSV
                  </button>
                  <button
                    onClick={() => handleExport("xlsx")}
                    className="w-full text-left px-4 py-2 hover:bg-gray-50"
                  >
                    Export as XLSX
                  </button>
                  <button
                    onClick={() => handleExport("pdf")}
                    className="w-full text-left px-4 py-2 hover:bg-gray-50"
                  >
                    Export as PDF
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3 flex-wrap">
            {/* Report Type Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setIsReportTypeDropdownOpen((prev) => !prev)
                }
                className="flex items-center justify-between gap-2 min-w-[200px] bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-gray-500" />
                  <span>{currentReportType}</span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-gray-400 transition-transform ${
                    isReportTypeDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {isReportTypeDropdownOpen && (
                <div className="absolute left-0 mt-2 w-64 rounded-lg shadow-lg bg-white border border-gray-100 z-30">
                  <div className="py-1 text-sm text-gray-700">
                    {reportTypes.map((rt) => {
                      const Icon = rt.icon;
                      const isActive = rt.value === reportType;
                      return (
                        <button
                          key={rt.value}
                          onClick={() => {
                            setReportType(rt.value);
                            setIsReportTypeDropdownOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 flex items-center gap-2 hover:bg-gray-50 ${
                            isActive ? "bg-emerald-50 text-emerald-700" : ""
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span>{rt.label}</span>
                          {isActive && (
                            <span className="ml-auto h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Date Range Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setIsDateDropdownOpen((prev) => !prev)
                }
                className="flex items-center justify-between gap-2 min-w-[180px] bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-500" />
                  <span>{currentDateLabel}</span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-gray-400 transition-transform ${
                    isDateDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {isDateDropdownOpen && (
                <div className="absolute left-0 mt-2 w-48 rounded-lg shadow-lg bg-white border border-gray-100 z-30">
                  <div className="py-1 text-sm text-gray-700">
                    {dateRangeOptions.map((option) => {
                      const isActive = option.value === dateRange;
                      return (
                        <button
                          key={option.value}
                          onClick={() => {
                            setDateRange(option.value);
                            setIsDateDropdownOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 flex items-center justify-between hover:bg-gray-50 ${
                            isActive ? "bg-emerald-50 text-emerald-700" : ""
                          }`}
                        >
                          <span>{option.label}</span>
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

          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Clock className="w-4 h-4" />
            <span>Last updated: Just now</span>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {/* Revenue Card */}
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-gray-600">
              Total Revenue
            </span>
            <IndianRupee className="w-5 h-5 text-gray-400" />
          </div>
          <div className="text-2xl font-bold text-gray-900 mb-1">
            {formatINR(data.orderMetrics.totalRevenue)}
          </div>
          <p className="text-sm font-medium text-emerald-600">
            ↑ 12.5% vs last period
          </p>
        </div>

        {/* Orders Card */}
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-gray-600">
              Total Orders
            </span>
            <ShoppingCart className="w-5 h-5 text-gray-400" />
          </div>
          <div className="text-2xl font-bold text-gray-900 mb-1">
            {data.orderMetrics.totalOrders.toLocaleString("en-IN")}
          </div>
          <p className="text-sm font-medium text-emerald-600">
            ↑ 8.3% vs last period
          </p>
        </div>

        {/* AOV Card */}
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-gray-600">
              Avg Order Value
            </span>
            <TrendingUp className="w-5 h-5 text-gray-400" />
          </div>
          <div className="text-2xl font-bold text-gray-900 mb-1">
            {formatINR(data.orderMetrics.avgOrderValue)}
          </div>
          <p className="text-sm font-medium text-emerald-600">
            ↑ 4.2% vs last period
          </p>
        </div>

        {/* Customers Card */}
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-gray-600">
              Total Customers
            </span>
            <Users className="w-5 h-5 text-gray-400" />
          </div>
          <div className="text-2xl font-bold text-gray-900 mb-1">
            {data.customerMetrics.totalCustomers.toLocaleString("en-IN")}
          </div>
          <p className="text-sm font-medium text-emerald-600">
            ↑ {data.customerMetrics.newCustomers} new this period
          </p>
        </div>
      </div>

      {/* Sales by Category & Order Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-bold text-gray-900 mb-1">
              Sales by Category
            </h2>
            <p className="text-sm text-gray-600">
              Revenue breakdown across product categories
            </p>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {data.salesByCategory.map((cat) => {
                const percentage = (cat.revenue / maxRevenue) * 100;
                return (
                  <div key={cat.category}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-700">
                        {cat.category}
                      </span>
                      <span className="text-sm font-semibold text-gray-900">
                        {formatINR(cat.revenue)}
                      </span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2">
                      <div
                        className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${percentage || 0}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-xs text-gray-500">
                        {cat.orders.toLocaleString("en-IN")} orders
                      </span>
                      <span className="text-xs text-gray-500">
                        {cat.units.toLocaleString("en-IN")} units
                      </span>
                    </div>
                  </div>
                );
              })}
              {data.salesByCategory.length === 0 && (
                <p className="text-sm text-gray-500">
                  No category data available for this range.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Order Status Distribution */}
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-bold text-gray-900 mb-1">
              Order Status
            </h2>
            <p className="text-sm text-gray-600">
              Current order fulfillment status
            </p>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-100">
                <div className="text-sm font-medium text-emerald-700 mb-1">
                  Completed
                </div>
                <div className="text-2xl font-bold text-emerald-900">
                  {data.orderMetrics.completedOrders.toLocaleString("en-IN")}
                </div>
                <div className="text-xs text-emerald-600 mt-1">
                  87.4% of total
                </div>
              </div>
              <div className="bg-amber-50 rounded-lg p-4 border border-amber-100">
                <div className="text-sm font-medium text-amber-700 mb-1">
                  Pending
                </div>
                <div className="text-2xl font-bold text-amber-900">
                  {data.orderMetrics.pendingOrders.toLocaleString("en-IN")}
                </div>
                <div className="text-xs text-amber-600 mt-1">
                  5.1% of total
                </div>
              </div>
              <div className="bg-red-50 rounded-lg p-4 border border-red-100">
                <div className="text-sm font-medium text-red-700 mb-1">
                  Cancelled
                </div>
                <div className="text-2xl font-bold text-red-900">
                  {data.orderMetrics.cancelledOrders.toLocaleString("en-IN")}
                </div>
                <div className="text-xs text-red-600 mt-1">
                  7.5% of total
                </div>
              </div>
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <div className="text-sm font-medium text-gray-700 mb-1">
                  Total Orders
                </div>
                <div className="text-2xl font-bold text-gray-900">
                  {data.orderMetrics.totalOrders.toLocaleString("en-IN")}
                </div>
                <div className="text-xs text-gray-600 mt-1">All time</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Top Products Table */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-900 mb-1">
              Top Performing Products
            </h2>
            <p className="text-sm text-gray-600">
              Best-selling products ranked by revenue in selected period
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs text-gray-500">
            <Package className="w-3 h-3" />
            {sortedTopProducts.length} products
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Rank
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Product
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  SKU
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Revenue
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Units Sold
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Avg Price
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {sortedTopProducts.map((product, idx) => (
                <tr
                  key={product.id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="px-6 py-4">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                        idx === 0
                          ? "bg-amber-100 text-amber-700"
                          : idx === 1
                          ? "bg-gray-200 text-gray-700"
                          : idx === 2
                          ? "bg-orange-100 text-orange-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {idx + 1}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-semibold text-gray-900">
                      {product.name}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {product.sku}
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-semibold text-gray-900">
                      {formatINR(product.revenue)}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-700">
                    {product.units.toLocaleString("en-IN")}
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-gray-700">
                    {formatINR(product.avgPrice)}
                  </td>
                  <td className="px-6 py-4">
                    <button
                      className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                      onClick={() =>
                        alert(
                          `Open details for ${product.name} (${product.sku})`
                        )
                      }
                    >
                      <Eye className="w-4 h-4 text-gray-600" />
                    </button>
                  </td>
                </tr>
              ))}
              {sortedTopProducts.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-6 text-center text-sm text-gray-500"
                  >
                    No product data available for this range.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
