// src/pages/admin/profile/AdminProfile.jsx
import React, { useEffect, useState, useRef } from "react";
import { useAuth } from "../../../../auth/AuthContext";
import {
  User,
  Mail,
  Phone,
  Shield,
  Lock,
  Bell,
  MapPin,
  Save,
  Camera,
} from "lucide-react";
import {
  changeAdminPassword,
  getAdminProfile,
  updateAdminPreferences,
  updateAdminProfile,
  uploadAdminAvatar,
} from "../../../../auth/admin/AdminProfileAPI";

/** Same API_BASE logic you use elsewhere */
const API_BASE =
  (typeof window !== "undefined" && window.API_BASE_URL) ||
  import.meta?.env?.VITE_API_BASE ||
  "";

/** Default avatar suggestions (serve from /public or CDN) */
const SUGGESTED_AVATARS = [
  "/images/avatars/admin-1.svg",
  "/images/avatars/admin-2.svg",
  "/images/avatars/admin-3.svg",
  "/images/avatars/admin-4.svg",
  "/images/avatars/admin-5.svg",
  "/images/avatars/admin-6.svg",
];

/**
 * Normalize avatar URL:
 * - If BE sends absolute URL -> use as is
 * - If BE sends "/uploads/..." -> prefix with API_BASE
 * - Otherwise -> return as is
 */
function resolveAvatarUrl(avatarUrl) {
  if (!avatarUrl) return null;

  const lower = avatarUrl.toLowerCase();
  if (lower.startsWith("http://") || lower.startsWith("https://")) {
    return avatarUrl;
  }

  if (avatarUrl.startsWith("/uploads/")) {
    return `${API_BASE}${avatarUrl}`;
  }

  // For public static images like "/images/avatars/admin-1.svg"
  return avatarUrl;
}

/**
 * Normalize error responses from Spring backend using ApiResponse<ApiError>.
 * Also gracefully falls back to generic message when it's just Error("...").
 */
function extractApiError(err) {
  const data = err?.response?.data;
  const error = data?.error || data || {};

  const message =
    (typeof error?.message === "string" && error.message.trim()) ||
    (typeof data?.message === "string" && data.message.trim()) ||
    (typeof err?.message === "string" && err.message.trim()) ||
    "Something went wrong. Please try again.";

  const details =
    error?.details && typeof error.details === "object"
      ? error.details
      : data?.details && typeof data.details === "object"
      ? data.details
      : null;

  return { message, details };
}

export default function AdminProfile() {
  const { user, setUser } = useAuth();

  // Initial values from current user (fallbacks if missing)
  const [profile, setProfile] = useState({
    name: user?.name || user?.username || "Admin User",
    email: user?.email || "admin@babajikibuti.com",
    phone: user?.phone || "",
    role: user?.role || "Super Admin",
    location: user?.location || "Haryana, India",
    avatarUrl: user?.avatarUrl || user?.imageUrl || user?.profileImage || null,
  });

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [preferences, setPreferences] = useState({
    emailAlerts: true,
    lowStockAlerts: true,
    orderAlerts: true,
    marketingEmails: false,
  });

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);

  // UI state for messages
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");

  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [passwordFieldErrors, setPasswordFieldErrors] = useState({});

  const [prefsError, setPrefsError] = useState("");
  const [prefsSuccess, setPrefsSuccess] = useState("");

  // Avatar upload state
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const fileInputRef = useRef(null);

  // Optional: on mount, refetch latest profile from backend
  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      try {
        const data = await getAdminProfile();
        if (cancelled) return;

        setUser((prev) => ({ ...prev, ...data }));

        setProfile((prev) => ({
          ...prev,
          name: data.name || data.username || prev.name,
          email: data.email || prev.email,
          phone: data.phone ?? prev.phone,
          role: data.role || prev.role,
          location: data.location || prev.location,
          avatarUrl:
            data.avatarUrl || data.imageUrl || data.profileImage || prev.avatarUrl,
        }));

        setPreferences((prev) => ({
          ...prev,
          orderAlerts:
            typeof data.orderAlerts === "boolean"
              ? data.orderAlerts
              : prev.orderAlerts,
          lowStockAlerts:
            typeof data.lowStockAlerts === "boolean"
              ? data.lowStockAlerts
              : prev.lowStockAlerts,
          emailAlerts:
            typeof data.emailAlerts === "boolean"
              ? data.emailAlerts
              : prev.emailAlerts,
          marketingEmails:
            typeof data.marketingEmails === "boolean"
              ? data.marketingEmails
              : prev.marketingEmails,
        }));
      } catch (err) {
        console.error("Failed to load admin profile", err);
        // silent fail is fine; form still uses AuthContext defaults
      }
    }

    loadProfile();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Also sync when AuthContext user changes (e.g. after /users/me elsewhere)
  useEffect(() => {
    if (!user) return;

    setProfile((prev) => ({
      ...prev,
      name: user.name || user.username || prev.name,
      email: user.email || prev.email,
      phone: user.phone ?? prev.phone,
      role: user.role || prev.role,
      location: user.location || prev.location,
      avatarUrl:
        user.avatarUrl || user.imageUrl || user.profileImage || prev.avatarUrl,
    }));

    setPreferences((prev) => ({
      ...prev,
      orderAlerts:
        typeof user.orderAlerts === "boolean"
          ? user.orderAlerts
          : prev.orderAlerts,
      lowStockAlerts:
        typeof user.lowStockAlerts === "boolean"
          ? user.lowStockAlerts
          : prev.lowStockAlerts,
      emailAlerts:
        typeof user.emailAlerts === "boolean"
          ? user.emailAlerts
          : prev.emailAlerts,
      marketingEmails:
        typeof user.marketingEmails === "boolean"
          ? user.marketingEmails
          : prev.marketingEmails,
    }));
  }, [user]);

  const handleProfileChange = (field, value) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
  };

  const handlePasswordChange = (field, value) => {
    setPasswords((prev) => ({ ...prev, [field]: value }));
    setPasswordFieldErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const handleTogglePref = (field) => {
    setPreferences((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  /* ------------------------- API: profile update ------------------------- */
  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileError("");
    setProfileSuccess("");

    try {
      const payload = {
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
        location: profile.location,
        // include avatarUrl so backend persists selected / uploaded avatar
        avatarUrl: profile.avatarUrl,
      };

      const data = await updateAdminProfile(payload);

      setProfile((prev) => ({
        ...prev,
        name: data.name,
        email: data.email,
        phone: data.phone,
        location: data.location,
        avatarUrl:
          data.avatarUrl || data.imageUrl || data.profileImage || prev.avatarUrl,
      }));

      setUser((prev) => ({
        ...prev,
        ...data,
      }));

      setProfileSuccess("Profile updated successfully.");
    } catch (err) {
      console.error(err);
      const { message } = extractApiError(err);
      setProfileError(message);
    } finally {
      setSavingProfile(false);
    }
  };

  /* ------------------------- API: password update ------------------------ */
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();

    setPasswordError("");
    setPasswordSuccess("");
    setPasswordFieldErrors({});

    const fieldErrors = {};

    if (!passwords.currentPassword) {
      fieldErrors.currentPassword = "Please enter your current password.";
    }
    if (!passwords.newPassword) {
      fieldErrors.newPassword = "Please enter a new password.";
    }
    if (!passwords.confirmPassword) {
      fieldErrors.confirmPassword = "Please confirm your new password.";
    }

    if (Object.keys(fieldErrors).length > 0) {
      setPasswordError("Please fix the errors below and try again.");
      setPasswordFieldErrors(fieldErrors);
      return;
    }

    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordError("New password and confirm password do not match.");
      setPasswordFieldErrors((prev) => ({
        ...prev,
        confirmPassword: "Passwords do not match.",
      }));
      return;
    }

    setSavingPassword(true);
    try {
      await changeAdminPassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });

      setPasswordSuccess("Password changed successfully.");
      setPasswords({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setPasswordFieldErrors({});
    } catch (err) {
      console.error(err);
      const { message, details } = extractApiError(err);

      setPasswordError(message);

      const mappedFieldErrors = {
        currentPassword: details?.currentPassword || "",
        newPassword: details?.newPassword || "",
        confirmPassword: details?.confirmPassword || "",
      };

      Object.keys(mappedFieldErrors).forEach((k) => {
        if (!mappedFieldErrors[k]) delete mappedFieldErrors[k];
      });

      setPasswordFieldErrors(mappedFieldErrors);
    } finally {
      setSavingPassword(false);
    }
  };

  /* ---------------------- API: notification preferences ------------------ */
  const handlePreferencesSubmit = async (e) => {
    e.preventDefault();
    setSavingPrefs(true);
    setPrefsError("");
    setPrefsSuccess("");

    try {
      const payload = {
        orderAlerts: preferences.orderAlerts,
        lowStockAlerts: preferences.lowStockAlerts,
        emailAlerts: preferences.emailAlerts,
        marketingEmails: preferences.marketingEmails,
      };

      const data = await updateAdminPreferences(payload);

      setPreferences({
        orderAlerts: !!data.orderAlerts,
        lowStockAlerts: !!data.lowStockAlerts,
        emailAlerts: !!data.emailAlerts,
        marketingEmails: !!data.marketingEmails,
      });

      setUser((prev) => ({
        ...prev,
        orderAlerts: !!data.orderAlerts,
        lowStockAlerts: !!data.lowStockAlerts,
        emailAlerts: !!data.emailAlerts,
        marketingEmails: !!data.marketingEmails,
      }));

      setPrefsSuccess("Notification preferences updated.");
    } catch (err) {
      console.error(err);
      const { message } = extractApiError(err);
      setPrefsError(message);
    } finally {
      setSavingPrefs(false);
    }
  };

  /* --------------------------- Avatar upload ----------------------------- */

  const triggerAvatarFileDialog = () => {
    setAvatarError("");
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleAvatarFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setAvatarError("Please select a valid image file.");
      return;
    }

    setAvatarUploading(true);
    setAvatarError("");

    try {
      const data = await uploadAdminAvatar(file);

      const newAvatarUrl =
        data.avatarUrl || data.imageUrl || data.profileImage;

      if (!newAvatarUrl) {
        setAvatarError("Avatar updated, but no URL returned from server.");
      } else {
        setProfile((prev) => ({
          ...prev,
          avatarUrl: newAvatarUrl,
        }));

        setUser((prev) => ({
          ...prev,
          avatarUrl: newAvatarUrl,
        }));
      }
    } catch (err) {
      console.error(err);
      const { message } = extractApiError(err);
      setAvatarError(message);
    } finally {
      setAvatarUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  /* ----------------------- Suggested avatar choose ----------------------- */

  const handleSelectSuggestedAvatar = (url) => {
    setAvatarError("");
    setProfile((prev) => ({
      ...prev,
      avatarUrl: url,
    }));
    // Persisted when user clicks "Save Changes" (profile form)
  };

  const displayName = profile.name || "Admin";
  const avatarSrc = resolveAvatarUrl(profile.avatarUrl);

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      {/* Page Header */}
      <div className="mb-6 flex items-center justify_between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admin Profile</h1>
          <p className="text-gray-600 text-sm">
            Manage your personal information, security and notification
            preferences.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Summary card */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <div className="flex items-center gap-4">
              <div className="relative">
                {/* Hidden file input for avatar upload */}
                <input
                  type="file"
                  accept="image/*"
                  ref={fileInputRef}
                  className="hidden"
                  onChange={handleAvatarFileChange}
                />

                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt={displayName}
                    className="w-16 h-16 rounded-full object-cover border border-gray-200"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-emerald-600 text-white flex items-center justify-center text-2xl font-semibold">
                    {displayName[0]?.toUpperCase() || "A"}
                  </div>
                )}

                <button
                  type="button"
                  onClick={triggerAvatarFileDialog}
                  className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50 disabled:opacity-60"
                  disabled={avatarUploading}
                >
                  <Camera className="w-4 h-4" />
                </button>
              </div>
              <div>
                <div className="text-base font-semibold text-gray-900">
                  {displayName}
                </div>
                <div className="text-xs text-gray-500">{profile.email}</div>
                <span className="inline-flex items-center gap-1 mt-2 px-2 py-0.5 rounded-full text-xs bg-emerald-50 text-emerald-700 border border-emerald-100">
                  <Shield className="w-3 h-3" />
                  {profile.role}
                </span>
              </div>
            </div>

            {avatarUploading && (
              <p className="mt-3 text-xs text-gray-500">
                Uploading avatar, please wait…
              </p>
            )}
            {avatarError && (
              <p className="mt-3 text-xs text-red-600">{avatarError}</p>
            )}

            {/* Suggested avatars */}
            <div className="mt-4">
              <p className="text-xs font-medium text-gray-700 mb-1">
                Suggested avatars
              </p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_AVATARS.map((url, idx) => {
                  const isActive = profile.avatarUrl === url;
                  return (
                    <button
                      key={url}
                      type="button"
                      onClick={() => handleSelectSuggestedAvatar(url)}
                      className={`relative rounded-full p-[2px] border ${
                        isActive
                          ? "border-emerald-500 ring-2 ring-emerald-200"
                          : "border-transparent hover:border-gray-200"
                      }`}
                    >
                      <img
                        src={url}
                        alt={`Avatar ${idx + 1}`}
                        className="w-8 h-8 rounded-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] text-gray-400">
                Don&apos;t like these? Click the camera icon to upload from
                your device.
              </p>
            </div>

            <div className="mt-4 space-y-2 text-sm text-gray-600">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-gray-400" />
                <span>{profile.location}</span>
              </div>
              {profile.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-gray-400" />
                  <span>{profile.phone}</span>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-4 text-sm">
            <h3 className="font-semibold text-gray-900 mb-2">Admin access</h3>
            <ul className="space-y-1 text-gray-600">
              <li>• Full access to orders &amp; returns</li>
              <li>• Manage products &amp; inventory</li>
              <li>• Manage users &amp; roles</li>
              <li>• View analytics &amp; reports</li>
            </ul>
          </div>
        </div>

        {/* Right: Forms */}
        <div className="lg:col-span-2 space-y-6">
          {/* Profile info */}
          <form
            onSubmit={handleProfileSubmit}
            className="bg-white border border-gray-200 rounded-xl p-5"
          >
            <div className="flex items-center gap-2 mb-4">
              <User className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-semibold text-gray-900">
                Personal Information
              </h2>
            </div>

            {profileError && (
              <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {profileError}
              </div>
            )}
            {profileSuccess && (
              <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                {profileSuccess}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  value={profile.name}
                  onChange={(e) => handleProfileChange("name", e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-gray-400">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    type="email"
                    className="w-full rounded-lg border border-gray-200 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    value={profile.email}
                    onChange={(e) =>
                      handleProfileChange("email", e.target.value)
                    }
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Phone Number
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-gray-400">
                    <Phone className="w-4 h-4" />
                  </span>
                  <input
                    type="tel"
                    className="w-full rounded-lg border border-gray-200 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="+91 98765 43210"
                    value={profile.phone}
                    onChange={(e) =>
                      handleProfileChange("phone", e.target.value)
                    }
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Location
                </label>
                <input
                  type="text"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  value={profile.location}
                  onChange={(e) =>
                    handleProfileChange("location", e.target.value)
                  }
                />
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium disabled:opacity-70"
              >
                <Save className="w-4 h-4" />
                <span>{savingProfile ? "Saving..." : "Save Changes"}</span>
              </button>
            </div>
          </form>

          {/* Password / Security */}
          <form
            onSubmit={handlePasswordSubmit}
            className="bg-white border border-gray-200 rounded-xl p-5"
          >
            <div className="flex items-center gap-2 mb-4">
              <Lock className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-semibold text-gray-900">
                Security &amp; Password
              </h2>
            </div>

            {passwordError && (
              <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {passwordError}
              </div>
            )}
            {passwordSuccess && (
              <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                {passwordSuccess}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  value={passwords.currentPassword}
                  onChange={(e) =>
                    handlePasswordChange("currentPassword", e.target.value)
                  }
                />
                {passwordFieldErrors.currentPassword && (
                  <p className="mt-1 text-xs text-red-600">
                    {passwordFieldErrors.currentPassword}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  value={passwords.newPassword}
                  onChange={(e) =>
                    handlePasswordChange("newPassword", e.target.value)
                  }
                />
                {passwordFieldErrors.newPassword && (
                  <p className="mt-1 text-xs text-red-600">
                    {passwordFieldErrors.newPassword}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  value={passwords.confirmPassword}
                  onChange={(e) =>
                    handlePasswordChange("confirmPassword", e.target.value)
                  }
                />
                {passwordFieldErrors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-600">
                    {passwordFieldErrors.confirmPassword}
                  </p>
                )}
              </div>
            </div>

            <p className="mt-2 text-xs text-gray-500">
              Use at least 8 characters, with a mix of letters, numbers &amp;
              symbols.
            </p>

            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                disabled={savingPassword}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-900 hover:bg-black text-white text-sm font-medium disabled:opacity-70"
              >
                <Shield className="w-4 h-4" />
                <span>{savingPassword ? "Updating..." : "Update Password"}</span>
              </button>
            </div>
          </form>

          {/* Notification preferences */}
          <form
            onSubmit={handlePreferencesSubmit}
            className="bg-white border border-gray-200 rounded-xl p-5"
          >
            <div className="flex items-center gap-2 mb-4">
              <Bell className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-semibold text-gray-900">
                Notification Preferences
              </h2>
            </div>

            {prefsError && (
              <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {prefsError}
              </div>
            )}
            {prefsSuccess && (
              <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                {prefsSuccess}
              </div>
            )}

            <div className="space-y-3 text-sm">
              <ToggleRow
                label="Email alerts for new orders"
                description="Get notified when a new order is placed."
                checked={preferences.orderAlerts}
                onChange={() => handleTogglePref("orderAlerts")}
              />
              <ToggleRow
                label="Low stock alerts"
                description="Receive alerts when product stock goes below threshold."
                checked={preferences.lowStockAlerts}
                onChange={() => handleTogglePref("lowStockAlerts")}
              />
              <ToggleRow
                label="Important system emails"
                description="Security, billing and account-related emails."
                checked={preferences.emailAlerts}
                onChange={() => handleTogglePref("emailAlerts")}
              />
              <ToggleRow
                label="Product & marketing updates"
                description="News, feature announcements and tips."
                checked={preferences.marketingEmails}
                onChange={() => handleTogglePref("marketingEmails")}
              />
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                disabled={savingPrefs}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 text-sm font-medium disabled:opacity-70"
              >
                <Save className="w-4 h-4" />
                <span>{savingPrefs ? "Saving..." : "Save Preferences"}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

/* Simple toggle row component */
function ToggleRow({ label, description, checked, onChange }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <div className="font-medium text-gray-800">{label}</div>
        <div className="text-xs text-gray-500">{description}</div>
      </div>
      <button
        type="button"
        onClick={onChange}
        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
          checked ? "bg-emerald-500" : "bg-gray-300"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-4" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}
