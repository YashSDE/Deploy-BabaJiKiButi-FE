import React, { useState, useMemo } from "react";
import {
  Search,
  Filter,
  Download,
  CheckCircle,
  XCircle,
  Package,
  Truck,
  RefreshCw,
  Eye,
  MessageSquare,
  Image as ImageIcon,
  Phone,
  Mail,
  MapPin,
  Tag,
  Calendar,
  AlertCircle,
  ArrowUpRight,
  Clock,
} from "lucide-react";

// Mock data for demonstration
const mockReturns = [
  {
    id: "RMA-001",
    orderId: "ORD-2024-1234",
    customer: "Rajesh Kumar",
    email: "rajesh@example.com",
    phone: "+91 98765 43210",
    items: [
      {
        name: "Ashwagandha Capsules 60ct",
        sku: "ASH-60",
        qty: 2,
        reason: "Defective product",
        price: 599,
        image: "product1.jpg",
      },
    ],
    reason: "Defective product",
    status: "pending",
    createdAt: "2024-11-18T10:30:00",
    images: 3,
    amount: 1198,
    refundMethod: "wallet",
    autoApproved: false,
    priority: "high",
    notes: "Customer reported broken seals on both bottles",
    address: "Mumbai, Maharashtra",
    timeline: [
      { event: "Return requested", time: "2024-11-18 10:30", user: "Customer" },
      { event: "Photos uploaded", time: "2024-11-18 10:35", user: "Customer" },
      { event: "Under review", time: "2024-11-18 11:00", user: "System" },
    ],
  },
  {
    id: "RMA-002",
    orderId: "ORD-2024-1189",
    customer: "Priya Sharma",
    email: "priya@example.com",
    phone: "+91 98123 45678",
    items: [
      {
        name: "Triphala Powder 100g",
        sku: "TRI-100",
        qty: 1,
        reason: "Wrong item received",
        price: 299,
        image: "product2.jpg",
      },
    ],
    reason: "Wrong item received",
    status: "approved",
    createdAt: "2024-11-17T14:20:00",
    images: 2,
    amount: 299,
    refundMethod: "original",
    autoApproved: true,
    priority: "medium",
    notes: "Auto-approved by rule: wrong item + photo proof",
    address: "Delhi, Delhi",
    timeline: [
      { event: "Return requested", time: "2024-11-17 14:20", user: "Customer" },
      { event: "Auto-approved", time: "2024-11-17 14:21", user: "System" },
      { event: "Pickup scheduled", time: "2024-11-17 15:00", user: "Admin" },
    ],
  },
  {
    id: "RMA-003",
    orderId: "ORD-2024-1456",
    customer: "Amit Patel",
    email: "amit@example.com",
    phone: "+91 99887 76655",
    items: [
      {
        name: "Brahmi Oil 100ml",
        sku: "BRA-OIL-100",
        qty: 1,
        reason: "Changed mind",
        price: 399,
        image: "product3.jpg",
      },
    ],
    reason: "Changed mind",
    status: "rejected",
    createdAt: "2024-11-16T09:15:00",
    images: 0,
    amount: 399,
    refundMethod: "original",
    autoApproved: false,
    priority: "low",
    notes: "Return window expired (>15 days)",
    address: "Bangalore, Karnataka",
    timeline: [
      { event: "Return requested", time: "2024-11-16 09:15", user: "Customer" },
      { event: "Rejected - Policy", time: "2024-11-16 10:00", user: "Support" },
    ],
  },
  {
    id: "RMA-004",
    orderId: "ORD-2024-1678",
    customer: "Sneha Reddy",
    email: "sneha@example.com",
    phone: "+91 97654 32109",
    items: [
      {
        name: "Giloy Tablets 60ct",
        sku: "GIL-60",
        qty: 3,
        reason: "Defective product",
        price: 449,
        image: "product4.jpg",
      },
    ],
    reason: "Defective product",
    status: "processing",
    createdAt: "2024-11-19T11:45:00",
    images: 4,
    amount: 1347,
    refundMethod: "wallet",
    autoApproved: false,
    priority: "high",
    notes: "Pickup scheduled for Nov 21",
    address: "Hyderabad, Telangana",
    timeline: [
      { event: "Return requested", time: "2024-11-19 11:45", user: "Customer" },
      { event: "Approved", time: "2024-11-19 12:00", user: "Admin" },
      {
        event: "Pickup scheduled",
        time: "2024-11-19 14:30",
        user: "Logistics",
      },
    ],
  },
  {
    id: "RMA-005",
    orderId: "ORD-2024-1890",
    customer: "Vikram Singh",
    email: "vikram@example.com",
    phone: "+91 96543 21098",
    items: [
      {
        name: "Chyawanprash 500g",
        sku: "CHY-500",
        qty: 2,
        reason: "Quality issue",
        price: 350,
        image: "product5.jpg",
      },
    ],
    reason: "Quality issue",
    status: "completed",
    createdAt: "2024-11-15T08:30:00",
    images: 2,
    amount: 700,
    refundMethod: "wallet",
    autoApproved: false,
    priority: "medium",
    notes: "Refund processed successfully",
    address: "Pune, Maharashtra",
    timeline: [
      { event: "Return requested", time: "2024-11-15 08:30", user: "Customer" },
      { event: "Approved", time: "2024-11-15 09:00", user: "Admin" },
      { event: "Item received", time: "2024-11-17 14:00", user: "Warehouse" },
      { event: "Refund processed", time: "2024-11-17 16:00", user: "Finance" },
      { event: "Completed", time: "2024-11-17 16:15", user: "System" },
    ],
  },
];

const ReturnSection = () => {
  const [returns, setReturns] = useState(mockReturns);
  const [selectedReturns, setSelectedReturns] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [reasonFilter, setReasonFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [selectedReturn, setSelectedReturn] = useState(null);
  const [activeTab, setActiveTab] = useState("details");

  // 👉 Colors aligned to ProductCatalog palette
  const statusConfig = {
    pending: {
      color: "bg-amber-50 text-amber-700 border-amber-200",
      icon: Clock,
      label: "Pending Review",
    },
    approved: {
      color: "bg-emerald-50 text-emerald-700 border-emerald-200",
      icon: CheckCircle,
      label: "Approved",
    },
    rejected: {
      color: "bg-red-50 text-red-700 border-red-200",
      icon: XCircle,
      label: "Rejected",
    },
    processing: {
      color: "bg-blue-50 text-blue-700 border-blue-200",
      icon: RefreshCw,
      label: "Processing",
    },
    completed: {
      color: "bg-gray-50 text-gray-700 border-gray-200",
      icon: CheckCircle,
      label: "Completed",
    },
  };

  const priorityConfig = {
    high: { color: "bg-red-100 text-red-700", dot: "bg-red-500" },
    medium: { color: "bg-amber-100 text-amber-700", dot: "bg-amber-500" },
    low: { color: "bg-gray-100 text-gray-700", dot: "bg-gray-500" },
  };

  const filteredReturns = useMemo(() => {
    return returns.filter((rma) => {
      const matchesSearch =
        rma.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        rma.orderId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        rma.customer.toLowerCase().includes(searchTerm.toLowerCase()) ||
        rma.email.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === "all" || rma.status === statusFilter;
      const matchesReason = reasonFilter === "all" || rma.reason === reasonFilter;
      const matchesPriority =
        priorityFilter === "all" || rma.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesReason && matchesPriority;
    });
  }, [returns, searchTerm, statusFilter, reasonFilter, priorityFilter]);

  const handleSelectReturn = (id) => {
    setSelectedReturns((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedReturns.length === filteredReturns.length) {
      setSelectedReturns([]);
    } else {
      setSelectedReturns(filteredReturns.map((r) => r.id));
    }
  };

  const handleBulkAction = (action) => {
    const newStatus = action === "approve" ? "approved" : "rejected";
    setReturns((prev) =>
      prev.map((r) =>
        selectedReturns.includes(r.id) ? { ...r, status: newStatus } : r
      )
    );
    setSelectedReturns([]);
  };

  const handleStatusChange = (id, newStatus) => {
    setReturns((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: newStatus } : r))
    );
  };

  const stats = useMemo(
    () => ({
      total: returns.length,
      pending: returns.filter((r) => r.status === "pending").length,
      approved: returns.filter((r) => r.status === "approved").length,
      processing: returns.filter((r) => r.status === "processing").length,
      totalAmount: returns.reduce((sum, r) => sum + r.amount, 0),
      avgAmount: Math.round(
        returns.reduce((sum, r) => sum + r.amount, 0) / returns.length
      ),
    }),
    [returns]
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Section */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-1">
                Returns Management
              </h1>
              <p className="text-gray-600">
                Process returns, manage refunds, and track RMA requests
              </p>
            </div>
            <div className="flex gap-3">
              <button className="px-4 py-2.5 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2 text-gray-700 font-medium transition-all shadow-sm">
                <Download className="w-4 h-4" />
                Export Report
              </button>
             
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                  Total Returns
                </span>
                <Package className="w-4 h-4 text-gray-400" />
              </div>
              <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
              <div className="text-xs text-gray-500 mt-1">All time</div>
            </div>

            <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-amber-700 uppercase tracking-wide">
                  Pending
                </span>
                <Clock className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-2xl font-bold text-amber-700">
                {stats.pending}
              </div>
              <div className="text-xs text-amber-600 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                Needs review
              </div>
            </div>

            <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">
                  Approved
                </span>
                <CheckCircle className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="text-2xl font-bold text-emerald-700">
                {stats.approved}
              </div>
              <div className="text-xs text-emerald-600 mt-1">Ready to process</div>
            </div>

            <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-blue-700 uppercase tracking-wide">
                  Processing
                </span>
                <RefreshCw className="w-4 h-4 text-blue-500" />
              </div>
              <div className="text-2xl font-bold text-blue-700">
                {stats.processing}
              </div>
              <div className="text-xs text-blue-600 mt-1">In progress</div>
            </div>

            <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-gray-700 uppercase tracking-wide">
                  Total Value
                </span>
                <span className="text-xs text-gray-400">₹</span>
              </div>
              <div className="text-2xl font-bold text-gray-900">
                ₹{stats.totalAmount.toLocaleString("en-IN")}
              </div>
              <div className="text-xs text-gray-500 mt-1">Refund amount</div>
            </div>

            <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-gray-700 uppercase tracking-wide">
                  Avg Value
                </span>
                <span className="text-xs text-gray-400">₹</span>
              </div>
              <div className="text-2xl font-bold text-gray-900">
                ₹{stats.avgAmount.toLocaleString("en-IN")}
              </div>
              <div className="text-xs text-gray-500 mt-1">Per return</div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6">
        {/* Filters Bar */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search RMA ID, Order ID, Customer name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all text-sm text-gray-700"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-gray-50 text-gray-700 text-sm font-medium"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="processing">Processing</option>
                <option value="completed">Completed</option>
              </select>

              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-gray-50 text-gray-700 text-sm font-medium"
              >
                <option value="all">All Priority</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>

              <select
                value={reasonFilter}
                onChange={(e) => setReasonFilter(e.target.value)}
                className="px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-gray-50 text-gray-700 text-sm font-medium"
              >
                <option value="all">All Reasons</option>
                <option value="Defective product">Defective</option>
                <option value="Wrong item received">Wrong Item</option>
                <option value="Changed mind">Changed Mind</option>
                <option value="Quality issue">Quality Issue</option>
              </select>
            </div>
          </div>

          {/* Bulk Actions */}
          {selectedReturns.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-200 flex items-center gap-4">
              <span className="text-sm font-semibold text-gray-700">
                {selectedReturns.length} selected
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => handleBulkAction("approve")}
                  className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 flex items-center gap-2 text-sm font-medium transition-all shadow-sm"
                >
                  <CheckCircle className="w-4 h-4" />
                  Approve Selected
                </button>
                <button
                  onClick={() => handleBulkAction("reject")}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-2 text-sm font-medium transition-all shadow-sm"
                >
                  <XCircle className="w-4 h-4" />
                  Reject Selected
                </button>
                <button className="px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 flex items-center gap-2 text-sm font-medium transition-all shadow-sm">
                  <Truck className="w-4 h-4" />
                  Generate Labels
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Returns Cards */}
        <div className="space-y-4">
          {/* Header row with select all */}
          {filteredReturns.length > 0 && (
            <div className="flex items-center justify-between text-xs text-gray-500 px-1">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={
                    filteredReturns.length > 0 &&
                    selectedReturns.length === filteredReturns.length
                  }
                  onChange={handleSelectAll}
                  className="w-4 h-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>Select all in view</span>
              </label>
              <span>{filteredReturns.length} results</span>
            </div>
          )}

          {filteredReturns.map((rma) => {
            const StatusIcon = statusConfig[rma.status].icon;
            return (
              <div
                key={rma.id}
                className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md hover:border-gray-300 transition-all"
              >
                <div className="p-6">
                  <div className="flex items-start gap-4">
                    {/* Checkbox */}
                    <div className="pt-1">
                      <input
                        type="checkbox"
                        checked={selectedReturns.includes(rma.id)}
                        onChange={() => handleSelectReturn(rma.id)}
                        className="w-4 h-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                      />
                    </div>

                    {/* Product Image */}
                    <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Package className="w-8 h-8 text-gray-400" />
                    </div>

                    {/* Main Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="text-lg font-bold text-gray-900">
                              {rma.id}
                            </h3>
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusConfig[rma.status].color}`}
                            >
                              <StatusIcon className="w-3 h-3" />
                              {statusConfig[rma.status].label}
                            </span>
                            {rma.autoApproved && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Auto-approved
                              </span>
                            )}
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${priorityConfig[rma.priority].color}`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${priorityConfig[rma.priority].dot}`}
                              ></span>
                              {rma.priority.charAt(0).toUpperCase() +
                                rma.priority.slice(1)}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600">
                            Order:{" "}
                            <span className="font-semibold text-emerald-600">
                              {rma.orderId}
                            </span>
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-gray-900">
                            ₹{rma.amount.toLocaleString("en-IN")}
                          </div>
                          <div className="text-xs text-gray-500 mt-0.5">
                            {rma.refundMethod === "wallet"
                              ? "Wallet Refund"
                              : "Original Payment"}
                          </div>
                        </div>
                      </div>

                      {/* Customer Info */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 pb-4 border-b border-gray-100">
                        <div className="flex items-center gap-2 text-sm">
                          <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center">
                            <span className="text-emerald-700 font-semibold text-xs">
                              {rma.customer.charAt(0)}
                            </span>
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">
                              {rma.customer}
                            </p>
                            <p className="text-gray-500 text-xs">{rma.email}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Phone className="w-4 h-4 text-gray-400" />
                          <span>{rma.phone}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <MapPin className="w-4 h-4 text-gray-400" />
                          <span>{rma.address}</span>
                        </div>
                      </div>

                      {/* Items */}
                      <div className="mb-4">
                        {rma.items.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg"
                          >
                            <div className="flex-1">
                              <p className="font-semibold text-gray-900 text-sm">
                                {item.name}
                              </p>
                              <p className="text-xs text-gray-600">
                                SKU: {item.sku} • Qty: {item.qty} • Reason:{" "}
                                {item.reason}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold text-gray-900 text-sm">
                                ₹{item.price * item.qty}
                              </p>
                              <p className="text-xs text-gray-500">
                                ₹{item.price} each
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Footer Actions */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4 text-xs text-gray-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            {new Date(rma.createdAt).toLocaleDateString(
                              "en-IN",
                              {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              }
                            )}
                          </span>
                          {rma.images > 0 && (
                            <span className="flex items-center gap-1">
                              <ImageIcon className="w-3.5 h-3.5" />
                              {rma.images} photos
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Tag className="w-3.5 h-3.5" />
                            {rma.reason}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setSelectedReturn(rma)}
                            className="px-4 py-2 bg-gray-100 text-gray-800 rounded-lg hover:bg-gray-200 text-sm font-medium transition-all flex items-center gap-1.5"
                          >
                            <Eye className="w-4 h-4" />
                            View Details
                          </button>

                          {rma.status === "pending" && (
                            <>
                              <button
                                onClick={() =>
                                  handleStatusChange(rma.id, "approved")
                                }
                                className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 text-sm font-medium transition-all flex items-center gap-1.5"
                              >
                                <CheckCircle className="w-4 h-4" />
                                Approve
                              </button>
                              <button
                                onClick={() =>
                                  handleStatusChange(rma.id, "rejected")
                                }
                                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium transition-all flex items-center gap-1.5"
                              >
                                <XCircle className="w-4 h-4" />
                                Reject
                              </button>
                            </>
                          )}

                          {rma.status === "approved" && (
                            <button className="px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 text-sm font-medium transition-all flex items-center gap-1.5">
                              <Truck className="w-4 h-4" />
                              Schedule Pickup
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {filteredReturns.length === 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
              <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No returns found
              </h3>
              <p className="text-gray-600">
                Try adjusting your filters to see more results
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Detail Modal */}
      {selectedReturn && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden shadow-2xl border border-gray-200">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
                  <Package className="w-6 h-6 text-emerald-600" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">
                    {selectedReturn.id}
                  </h2>
                  <p className="text-gray-500 text-sm">Return Request Details</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedReturn(null)}
                className="text-gray-500 hover:text-gray-800 transition-colors p-2 hover:bg-gray-100 rounded-lg"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            {/* Tabs */}
            <div className="bg-white border-b border-gray-200 px-6">
              <div className="flex gap-1">
                {["details", "timeline", "notes"].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-6 py-3 font-semibold text-sm transition-all relative ${
                      activeTab === tab
                        ? "text-emerald-600"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                    {activeTab === tab && (
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-600" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Modal Content */}
            <div className="overflow-y-auto max-h-[calc(90vh-200px)] p-6">
              {activeTab === "details" && (
                <div className="space-y-6">
                  {/* Status Banner */}
                  <div
                    className={`rounded-xl p-5 border-2 ${statusConfig[selectedReturn.status].color}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {React.createElement(
                          statusConfig[selectedReturn.status].icon,
                          { className: "w-8 h-8" }
                        )}
                        <div>
                          <div className="font-bold text-lg">
                            {statusConfig[selectedReturn.status].label}
                          </div>
                          <div className="text-sm opacity-80">
                            Created{" "}
                            {new Date(
                              selectedReturn.createdAt
                            ).toLocaleString("en-IN")}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-3xl font-bold">
                          ₹{selectedReturn.amount.toLocaleString("en-IN")}
                        </div>
                        <div className="text-sm opacity-80 mt-1">
                          Refund:{" "}
                          {selectedReturn.refundMethod === "wallet"
                            ? "Wallet Credit"
                            : "Original Payment Method"}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Quick Info Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                      <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">
                        Order Reference
                      </div>
                      <div className="font-bold text-emerald-600 text-lg">
                        {selectedReturn.orderId}
                      </div>
                      <button className="text-xs text-emerald-600 hover:text-emerald-700 mt-1 flex items-center gap-1">
                        View Order <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                      <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">
                        Priority Level
                      </div>
                      <span
                        className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-semibold ${priorityConfig[selectedReturn.priority].color}`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${priorityConfig[selectedReturn.priority].dot}`}
                        ></span>
                        {selectedReturn.priority.charAt(0).toUpperCase() +
                          selectedReturn.priority.slice(1)}{" "}
                        Priority
                      </span>
                    </div>
                    <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                      <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">
                        Return Reason
                      </div>
                      <div className="font-semibold text-gray-900">
                        {selectedReturn.reason}
                      </div>
                      {selectedReturn.autoApproved && (
                        <span className="text-xs text-emerald-600 mt-1 inline-block">
                          Auto-approved by rules
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Customer Information */}
                  <div className="bg-gradient-to-br from-emerald-50 to-white rounded-xl p-5 border border-emerald-200">
                    <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-4 flex items-center gap-2">
                      <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
                        <span className="text-white font-bold text-sm">
                          {selectedReturn.customer.charAt(0)}
                        </span>
                      </div>
                      Customer Information
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <div className="text-xs text-gray-600 mb-1">
                          Full Name
                        </div>
                        <div className="font-semibold text-gray-900">
                          {selectedReturn.customer}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-600 mb-1 flex items-center gap-1">
                          <Mail className="w-3 h-3" /> Email Address
                        </div>
                        <div className="font-semibold text-gray-900">
                          {selectedReturn.email}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-600 mb-1 flex items-center gap-1">
                          <Phone className="w-3 h-3" /> Phone Number
                        </div>
                        <div className="font-semibold text-gray-900">
                          {selectedReturn.phone}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-600 mb-1 flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> Location
                        </div>
                        <div className="font-semibold text-gray-900">
                          {selectedReturn.address}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Return Items */}
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-3">
                      Return Items
                    </h3>
                    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                      {selectedReturn.items.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-5 border-b border-gray-200 last:border-b-0 hover:bg-gray-50 transition-colors"
                        >
                          <div className="flex gap-4">
                            <div className="w-20 h-20 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                              <Package className="w-10 h-10 text-gray-400" />
                            </div>
                            <div className="flex-1">
                              <h4 className="font-bold text-gray-900 mb-1">
                                {item.name}
                              </h4>
                              <div className="flex flex-wrap gap-3 text-sm text-gray-600 mb-2">
                                <span className="flex items-center gap-1">
                                  <Tag className="w-3.5 h-3.5" />
                                  SKU: {item.sku}
                                </span>
                                <span>•</span>
                                <span>Quantity: {item.qty}</span>
                                <span>•</span>
                                <span>₹{item.price} each</span>
                              </div>
                              <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-50 border border-amber-200 rounded-lg text-sm">
                                <AlertCircle className="w-4 h-4 text-amber-600" />
                                <span className="text-amber-700 font-medium">
                                  Reason: {item.reason}
                                </span>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-xl font-bold text-gray-900">
                                ₹
                                {(item.price * item.qty).toLocaleString("en-IN")}
                              </div>
                              <div className="text-xs text-gray-500 mt-1">
                                Subtotal
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                      <div className="p-5 bg-gray-50">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-gray-900">
                            Total Refund Amount
                          </span>
                          <span className="text-2xl font-bold text-gray-900">
                            ₹{selectedReturn.amount.toLocaleString("en-IN")}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Uploaded Photos */}
                  {selectedReturn.images > 0 && (
                    <div>
                      <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-3">
                        Uploaded Evidence ({selectedReturn.images} photos)
                      </h3>
                      <div className="grid grid-cols-4 gap-3">
                        {Array.from({ length: selectedReturn.images }).map(
                          (_, idx) => (
                            <div
                              key={idx}
                              className="aspect-square bg-gray-100 rounded-xl border-2 border-gray-200 hover:border-emerald-400 transition-all cursor-pointer overflow-hidden group"
                            >
                              <div className="w-full h-full flex items-center justify-center">
                                <ImageIcon className="w-12 h-12 text-gray-400 group-hover:text-emerald-500 transition-colors" />
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "timeline" && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-4">
                    Activity Timeline
                  </h3>
                  <div className="relative">
                    <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gray-200" />
                    {selectedReturn.timeline.map((event, idx) => (
                      <div
                        key={idx}
                        className="relative flex gap-4 mb-6 last:mb-0"
                      >
                        <div className="w-12 h-12 bg-emerald-600 rounded-full flex items-center justify-center flex-shrink-0 relative z-10 shadow-lg">
                          <CheckCircle className="w-6 h-6 text-white" />
                        </div>
                        <div className="flex-1 pt-2">
                          <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                            <div className="font-semibold text-gray-900 mb-1">
                              {event.event}
                            </div>
                            <div className="text-sm text-gray-600 flex items-center gap-2">
                              <Clock className="w-3.5 h-3.5" />
                              {event.time}
                              <span className="text-gray-400">•</span>
                              <span className="text-emerald-600 font-medium">
                                {event.user}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "notes" && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-4">
                    Internal Notes
                  </h3>
                  <div className="bg-amber-50 border-l-4 border-amber-400 rounded-r-xl p-5">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <div className="font-semibold text-amber-900 mb-1">
                          System Note
                        </div>
                        <p className="text-amber-800">{selectedReturn.notes}</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Add New Note
                    </label>
                    <textarea
                      placeholder="Add internal note for this return..."
                      rows="4"
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none text-sm text-gray-800"
                    ></textarea>
                    <button className="mt-3 px-5 py-2.5 bg-gray-900 text-white rounded-lg hover:bg-gray-800 text-sm font-medium transition-all flex items-center gap-2">
                      <MessageSquare className="w-4 h-4" />
                      Add Note
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer Actions */}
            <div className="bg-gray-50 border-t border-gray-200 px-6 py-4">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setSelectedReturn(null)}
                  className="px-5 py-2.5 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm font-medium transition-all"
                >
                  Close
                </button>

                <div className="flex gap-3">
                  {selectedReturn.status === "pending" && (
                    <>
                      <button
                        onClick={() => {
                          handleStatusChange(selectedReturn.id, "rejected");
                          setSelectedReturn(null);
                        }}
                        className="px-5 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium transition-all flex items-center gap-2 shadow-sm"
                      >
                        <XCircle className="w-4 h-4" />
                        Reject Return
                      </button>
                      <button
                        onClick={() => {
                          handleStatusChange(selectedReturn.id, "approved");
                          setSelectedReturn(null);
                        }}
                        className="px-5 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 text-sm font-medium transition-all flex items-center gap-2 shadow-sm"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Approve &amp; Process
                      </button>
                    </>
                  )}

                  {selectedReturn.status === "approved" && (
                    <>
                      <button className="px-5 py-2.5 bg-emerald-50 text-emerald-700 rounded-lg hover:bg-emerald-100 text-sm font-medium transition-all flex items-center gap-2 shadow-sm border border-emerald-200">
                        <RefreshCw className="w-4 h-4" />
                        Restock Items
                      </button>
                      <button className="px-5 py-2.5 bg-gray-900 text-white rounded-lg hover:bg-gray-800 text-sm font-medium transition-all flex items-center gap-2 shadow-sm">
                        <Truck className="w-4 h-4" />
                        Generate Pickup Label
                      </button>
                    </>
                  )}

                  {selectedReturn.status === "processing" && (
                    <button className="px-5 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 text-sm font-medium transition-all flex items-center gap-2 shadow-sm">
                      <CheckCircle className="w-4 h-4" />
                      Process Refund
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReturnSection;