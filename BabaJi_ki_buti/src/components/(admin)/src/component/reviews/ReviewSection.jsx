import React, { useState } from 'react';
import { Search, Plus, Edit2, Trash2, Eye, Star, Filter, Download, Check, X, ChevronDown, MoreVertical, Calendar, User, Package, TrendingUp, AlertCircle } from 'lucide-react';

const ReviewSection = () => {
  const [activeTab, setActiveTab] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedReview, setSelectedReview] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedRows, setSelectedRows] = useState([]);
  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    rating: 'all',
    product: 'all',
    dateFrom: '',
    dateTo: ''
  });

  // Sample data
  const [reviews, setReviews] = useState([
    {
      id: 1,
      productName: 'Ayurvedic Hair Oil - Premium Blend',
      productId: 'P001',
      customerName: 'Admin Review',
      rating: 5,
      title: 'Excellent Product for Hair Growth & Nourishment',
      comment: 'This premium Ayurvedic hair oil has shown remarkable results in strengthening hair roots and promoting natural growth. Made with traditional herbs and natural ingredients including bhringraj, amla, and brahmi. Regular use significantly reduces hair fall and adds natural shine.',
      status: 'published',
      isAdminReview: true,
      createdAt: '2024-11-20',
      helpful: 124,
      images: [],
      verified: true
    },
    {
      id: 2,
      productName: 'Herbal Face Pack - Natural Glow',
      productId: 'P002',
      customerName: 'Priya Sharma',
      rating: 4,
      title: 'Good quality face pack with visible results',
      comment: 'Nice product, works well for my skin type. I have combination skin and this face pack helped reduce oiliness without drying out my cheeks.',
      status: 'pending',
      isAdminReview: false,
      createdAt: '2024-11-19',
      helpful: 8,
      images: [],
      verified: true
    },
    {
      id: 3,
      productName: 'Immunity Booster Capsules',
      productId: 'P003',
      customerName: 'Admin Review',
      rating: 5,
      title: 'Powerful Natural Immunity Support',
      comment: 'Our immunity booster capsules are formulated with time-tested Ayurvedic ingredients like Ashwagandha, Giloy, and Tulsi. These capsules help strengthen the body\'s natural defense system and improve overall vitality.',
      status: 'published',
      isAdminReview: true,
      createdAt: '2024-11-18',
      helpful: 89,
      images: [],
      verified: true
    }
  ]);

  const [formData, setFormData] = useState({
    productId: '',
    rating: 5,
    title: '',
    comment: '',
    customerName: 'Admin Review',
    status: 'published',
    verified: true
  });

  const products = [
    { id: 'P001', name: 'Ayurvedic Hair Oil - Premium Blend', category: 'Hair Care' },
    { id: 'P002', name: 'Herbal Face Pack - Natural Glow', category: 'Skin Care' },
    { id: 'P003', name: 'Immunity Booster Capsules', category: 'Wellness' },
    { id: 'P004', name: 'Digestive Churna - Ayurvedic Blend', category: 'Digestive Health' },
    { id: 'P005', name: 'Joint Pain Relief Oil', category: 'Pain Relief' }
  ];

  const handleCreateReview = () => {
    const newReview = {
      id: reviews.length + 1,
      productName: products.find(p => p.id === formData.productId)?.name || '',
      productId: formData.productId,
      customerName: formData.customerName,
      rating: formData.rating,
      title: formData.title,
      comment: formData.comment,
      status: formData.status,
      isAdminReview: true,
      createdAt: new Date().toISOString().split('T')[0],
      helpful: 0,
      images: [],
      verified: formData.verified
    };

    setReviews([newReview, ...reviews]);
    setShowCreateModal(false);
    resetForm();
  };

  const handleUpdateReview = () => {
    setReviews(reviews.map(review => 
      review.id === selectedReview.id 
        ? { ...review, ...formData, productName: products.find(p => p.id === formData.productId)?.name }
        : review
    ));
    setSelectedReview(null);
    setShowCreateModal(false);
    resetForm();
  };

  const handleDeleteReview = (id) => {
    if (window.confirm('Are you sure you want to delete this review? This action cannot be undone.')) {
      setReviews(reviews.filter(review => review.id !== id));
    }
  };

  const handleStatusChange = (id, newStatus) => {
    setReviews(reviews.map(review => 
      review.id === id ? { ...review, status: newStatus } : review
    ));
  };

  const handleBulkAction = (action) => {
    if (selectedRows.length === 0) return;
    
    if (action === 'delete') {
      if (window.confirm(`Delete ${selectedRows.length} selected reviews?`)) {
        setReviews(reviews.filter(review => !selectedRows.includes(review.id)));
        setSelectedRows([]);
      }
    } else {
      setReviews(reviews.map(review => 
        selectedRows.includes(review.id) ? { ...review, status: action } : review
      ));
      setSelectedRows([]);
    }
  };

  const resetForm = () => {
    setFormData({
      productId: '',
      rating: 5,
      title: '',
      comment: '',
      customerName: 'Admin Review',
      status: 'published',
      verified: true
    });
  };

  const openEditModal = (review) => {
    setSelectedReview(review);
    setFormData({
      productId: review.productId,
      rating: review.rating,
      title: review.title,
      comment: review.comment,
      customerName: review.customerName,
      status: review.status,
      verified: review.verified
    });
    setShowCreateModal(true);
  };

  const filteredReviews = reviews.filter(review => {
    if (activeTab === 'admin' && !review.isAdminReview) return false;
    if (activeTab === 'customer' && review.isAdminReview) return false;
    if (activeTab === 'pending' && review.status !== 'pending') return false;
    
    if (filters.search && !review.productName.toLowerCase().includes(filters.search.toLowerCase()) &&
        !review.title.toLowerCase().includes(filters.search.toLowerCase()) &&
        !review.customerName.toLowerCase().includes(filters.search.toLowerCase())) return false;
    
    if (filters.status !== 'all' && review.status !== filters.status) return false;
    if (filters.rating !== 'all' && review.rating !== parseInt(filters.rating)) return false;
    
    return true;
  });

  const stats = {
    total: reviews.length,
    admin: reviews.filter(r => r.isAdminReview).length,
    pending: reviews.filter(r => r.status === 'pending').length,
    published: reviews.filter(r => r.status === 'published').length,
    avgRating: (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
  };

  const toggleRowSelection = (id) => {
    setSelectedRows(prev => 
      prev.includes(id) ? prev.filter(rowId => rowId !== id) : [...prev, id]
    );
  };

  const toggleAllRows = () => {
    if (selectedRows.length === filteredReviews.length) {
      setSelectedRows([]);
    } else {
      setSelectedRows(filteredReviews.map(r => r.id));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Top Navigation Bar */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Review Management</h1>
              <p className="text-sm text-gray-600 mt-1">Manage and moderate product reviews for Babaji Ki Buti</p>
            </div>
            <button
              onClick={() => { setSelectedReview(null); resetForm(); setShowCreateModal(true); }}
              className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white px-6 py-2.5 rounded-lg flex items-center gap-2 shadow-lg shadow-green-600/30 transition-all duration-200"
            >
              <Plus size={20} />
              Create Admin Review
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-blue-50 rounded-lg">
                <Star className="text-blue-600" size={20} />
              </div>
              <TrendingUp className="text-green-500" size={16} />
            </div>
            <div className="text-sm text-gray-600 mb-1">Total Reviews</div>
            <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
          </div>
          
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-purple-50 rounded-lg">
                <User className="text-purple-600" size={20} />
              </div>
            </div>
            <div className="text-sm text-gray-600 mb-1">Admin Reviews</div>
            <div className="text-2xl font-bold text-purple-600">{stats.admin}</div>
          </div>
          
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-orange-50 rounded-lg">
                <AlertCircle className="text-orange-600" size={20} />
              </div>
            </div>
            <div className="text-sm text-gray-600 mb-1">Pending Review</div>
            <div className="text-2xl font-bold text-orange-600">{stats.pending}</div>
          </div>
          
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-green-50 rounded-lg">
                <Check className="text-green-600" size={20} />
              </div>
            </div>
            <div className="text-sm text-gray-600 mb-1">Published</div>
            <div className="text-2xl font-bold text-green-600">{stats.published}</div>
          </div>
          
          <div className="bg-gradient-to-br from-yellow-50 to-orange-50 p-5 rounded-xl shadow-sm border border-yellow-100 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-white rounded-lg">
                <Star className="text-yellow-500 fill-yellow-500" size={20} />
              </div>
            </div>
            <div className="text-sm text-gray-700 mb-1">Average Rating</div>
            <div className="text-2xl font-bold text-gray-900">{stats.avgRating} / 5.0</div>
          </div>
        </div>

        {/* Tabs & Actions Bar */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6">
          <div className="border-b border-gray-200">
            <div className="flex items-center justify-between px-6 py-4">
              <div className="flex gap-1">
                <button
                  onClick={() => setActiveTab('all')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === 'all' 
                      ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  All Reviews
                  <span className="ml-2 px-2 py-0.5 bg-gray-100 text-gray-700 text-xs rounded-full">{stats.total}</span>
                </button>
                <button
                  onClick={() => setActiveTab('admin')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === 'admin' 
                      ? 'bg-purple-50 text-purple-700 border border-purple-200' 
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  Admin Reviews
                  <span className="ml-2 px-2 py-0.5 bg-gray-100 text-gray-700 text-xs rounded-full">{stats.admin}</span>
                </button>
                <button
                  onClick={() => setActiveTab('customer')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === 'customer' 
                      ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  Customer Reviews
                  <span className="ml-2 px-2 py-0.5 bg-gray-100 text-gray-700 text-xs rounded-full">
                    {reviews.filter(r => !r.isAdminReview).length}
                  </span>
                </button>
                <button
                  onClick={() => setActiveTab('pending')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === 'pending' 
                      ? 'bg-orange-50 text-orange-700 border border-orange-200' 
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  Pending
                  <span className="ml-2 px-2 py-0.5 bg-orange-100 text-orange-700 text-xs rounded-full">{stats.pending}</span>
                </button>
              </div>
              
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-700 font-medium"
              >
                <Filter size={18} />
                Filters
                <ChevronDown size={16} className={`transition-transform ${showFilters ? 'rotate-180' : ''}`} />
              </button>
            </div>
          </div>

          {/* Advanced Filters */}
          {showFilters && (
            <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-gray-700 mb-2">Search</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="text"
                      placeholder="Search by product, title, or customer..."
                      value={filters.search}
                      onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                      className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-2">Status</label>
                  <select
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">All Status</option>
                    <option value="published">Published</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-2">Rating</label>
                  <select
                    value={filters.rating}
                    onChange={(e) => setFilters({ ...filters, rating: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">All Ratings</option>
                    <option value="5">⭐ 5 Stars</option>
                    <option value="4">⭐ 4 Stars</option>
                    <option value="3">⭐ 3 Stars</option>
                    <option value="2">⭐ 2 Stars</option>
                    <option value="1">⭐ 1 Star</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-2">Export</label>
                  <button className="w-full px-4 py-2.5 border border-gray-300 rounded-lg hover:bg-white text-gray-700 font-medium flex items-center justify-center gap-2">
                    <Download size={18} />
                    Export CSV
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Bulk Actions */}
          {selectedRows.length > 0 && (
            <div className="px-6 py-3 bg-blue-50 border-b border-blue-200 flex items-center justify-between">
              <span className="text-sm font-medium text-blue-900">
                {selectedRows.length} review{selectedRows.length > 1 ? 's' : ''} selected
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => handleBulkAction('published')}
                  className="px-4 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium"
                >
                  Approve
                </button>
                <button
                  onClick={() => handleBulkAction('rejected')}
                  className="px-4 py-1.5 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium"
                >
                  Reject
                </button>
                <button
                  onClick={() => handleBulkAction('delete')}
                  className="px-4 py-1.5 bg-gray-600 text-white rounded-lg hover:bg-gray-700 text-sm font-medium"
                >
                  Delete
                </button>
              </div>
            </div>
          )}

          {/* Reviews Table */}
          <div className="overflow-x-auto">
            {filteredReviews.length === 0 ? (
              <div className="p-16 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-4">
                  <Star className="text-gray-400" size={32} />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No reviews found</h3>
                <p className="text-gray-500 mb-6">Get started by creating your first admin review</p>
                <button
                  onClick={() => { setSelectedReview(null); resetForm(); setShowCreateModal(true); }}
                  className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
                >
                  Create Review
                </button>
              </div>
            ) : (
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left">
                      <input
                        type="checkbox"
                        checked={selectedRows.length === filteredReviews.length}
                        onChange={toggleAllRows}
                        className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                      />
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Product & Review
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Rating
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Author
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Helpful
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredReviews.map(review => (
                    <tr key={review.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <input
                          type="checkbox"
                          checked={selectedRows.includes(review.id)}
                          onChange={() => toggleRowSelection(review.id)}
                          className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-start gap-3">
                          <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-green-100 to-green-200 rounded-lg flex items-center justify-center">
                            <Package className="text-green-700" size={24} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="text-sm font-semibold text-gray-900 truncate">
                                {review.productName}
                              </p>
                              {review.verified && (
                                <span className="flex-shrink-0 px-1.5 py-0.5 bg-blue-100 text-blue-700 text-xs rounded flex items-center gap-1">
                                  <Check size={10} />
                                  Verified
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-gray-500 mb-2">ID: {review.productId}</p>
                            <p className="text-sm font-medium text-gray-900 mb-1">{review.title}</p>
                            <p className="text-sm text-gray-600 line-clamp-2">{review.comment}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map(star => (
                              <Star
                                key={star}
                                size={14}
                                className={star <= review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}
                              />
                            ))}
                          </div>
                          <span className="text-sm font-semibold text-gray-900">{review.rating}.0</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-white font-semibold text-xs">
                            {review.customerName.charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{review.customerName}</p>
                            {review.isAdminReview && (
                              <span className="inline-flex items-center px-2 py-0.5 bg-purple-100 text-purple-700 text-xs font-medium rounded-full">
                                Admin
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                          review.status === 'published' 
                            ? 'bg-green-100 text-green-800' 
                            : review.status === 'pending' 
                            ? 'bg-orange-100 text-orange-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {review.status === 'published' && <Check size={12} className="mr-1" />}
                          {review.status === 'pending' && <AlertCircle size={12} className="mr-1" />}
                          {review.status === 'rejected' && <X size={12} className="mr-1" />}
                          {review.status.charAt(0).toUpperCase() + review.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1 text-sm text-gray-600">
                          <Calendar size={14} />
                          {new Date(review.createdAt).toLocaleDateString('en-IN', { 
                            day: '2-digit', 
                            month: 'short', 
                            year: 'numeric' 
                          })}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm font-medium text-gray-900">{review.helpful}</span>
                        <span className="text-xs text-gray-500 ml-1">votes</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {review.status === 'pending' && (
                            <>
                              <button
                                onClick={() => handleStatusChange(review.id, 'published')}
                                className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                                title="Approve"
                              >
                                <Check size={18} />
                              </button>
                              <button
                                onClick={() => handleStatusChange(review.id, 'rejected')}
                                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                title="Reject"
                              >
                                <X size={18} />
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => openEditModal(review)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit2 size={18} />
                          </button>
                          <button
                            className="p-2 text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
                            title="View"
                          >
                            <Eye size={18} />
                          </button>
                          <button
                            onClick={() => handleDeleteReview(review.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Create/Edit Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="px-8 py-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
              <h2 className="text-2xl font-bold text-gray-900">
                {selectedReview ? 'Edit Review' : 'Create Admin Review'}
              </h2>
              <p className="text-sm text-gray-600 mt-1">
                {selectedReview ? 'Update the review details below' : 'Add a professional review to showcase product quality'}
              </p>
            </div>
            
            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto px-8 py-6">
              <div className="space-y-6">
                {/* Product Selection */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Product <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.productId}
                    onChange={(e) => setFormData({ ...formData, productId: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    required
                  >
                    <option value="">Select a product to review</option>
                    {products.map(product => (
                      <option key={product.id} value={product.id}>
                        {product.name} - {product.category}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-2">Choose the product this review is for</p>
                </div>

                {/* Rating Selection */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-3">
                    Rating <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-3">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setFormData({ ...formData, rating: star })}
                        className="focus:outline-none transform hover:scale-110 transition-transform"
                      >
                        <Star
                          size={40}
                          className={star <= formData.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}
                        />
                      </button>
                    ))}
                    <span className="ml-3 text-2xl font-bold text-gray-900">{formData.rating}.0</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">Click on stars to set rating</p>
                </div>

                {/* Review Title */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Review Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g., Excellent Product for Natural Hair Care"
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    required
                  />
                  <p className="text-xs text-gray-500 mt-2">Write a concise, compelling headline for your review</p>
                </div>

                {/* Review Comment */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Review Comment <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={formData.comment}
                    onChange={(e) => setFormData({ ...formData, comment: e.target.value })}
                    placeholder="Share detailed information about the product benefits, ingredients, usage experience, and results. Be specific and authentic to help customers make informed decisions."
                    rows={8}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
                    required
                  />
                  <div className="flex items-center justify-between mt-2">
                    <p className="text-xs text-gray-500">Minimum 50 characters recommended</p>
                    <span className="text-xs text-gray-500">{formData.comment.length} characters</span>
                  </div>
                </div>

                {/* Display Name */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={formData.customerName}
                    onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                    placeholder="Admin Review"
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  />
                  <p className="text-xs text-gray-500 mt-2">Name that will appear on the review</p>
                </div>

                {/* Status and Verification Row */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Status
                    </label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    >
                      <option value="published">Published</option>
                      <option value="pending">Pending</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Verification
                    </label>
                    <label className="flex items-center px-4 py-3 border border-gray-300 rounded-xl cursor-pointer hover:bg-gray-50 transition-colors">
                      <input
                        type="checkbox"
                        checked={formData.verified}
                        onChange={(e) => setFormData({ ...formData, verified: e.target.checked })}
                        className="w-5 h-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                      />
                      <span className="ml-3 text-sm font-medium text-gray-900">Mark as Verified Purchase</span>
                    </label>
                  </div>
                </div>

                {/* Info Box */}
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                  <div className="flex gap-3">
                    <AlertCircle className="text-blue-600 flex-shrink-0 mt-0.5" size={20} />
                    <div>
                      <h4 className="text-sm font-semibold text-blue-900 mb-1">Review Guidelines</h4>
                      <ul className="text-xs text-blue-800 space-y-1">
                        <li>• Provide authentic, detailed information about the product</li>
                        <li>• Highlight key benefits, ingredients, and usage instructions</li>
                        <li>• Use professional language that reflects brand values</li>
                        <li>• Ensure accuracy of all claims and product information</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-8 py-6 border-t border-gray-200 bg-gray-50 flex gap-3">
              <button
                onClick={() => { setShowCreateModal(false); setSelectedReview(null); resetForm(); }}
                className="flex-1 px-6 py-3 border-2 border-gray-300 rounded-xl hover:bg-white hover:border-gray-400 font-semibold text-gray-700 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={selectedReview ? handleUpdateReview : handleCreateReview}
                disabled={!formData.productId || !formData.title || !formData.comment || formData.comment.length < 20}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:from-blue-700 hover:to-indigo-700 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed font-semibold shadow-lg shadow-blue-600/30 transition-all"
              >
                {selectedReview ? 'Update Review' : 'Create Review'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReviewSection;