// src/pages/LoginPage.jsx
import React, { useState, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../auth/AuthContext";

// Firebase auth utils
import { auth, RecaptchaVerifier } from "../firebase";
import { signInWithPhoneNumber } from "firebase/auth";

const statusToMessage = (status) => {
  switch (status) {
    case 401: return "Invalid email or password.";
    case 403: return "You don't have access to this account.";
    case 404: return "Account not found.";
    case 423: return "Your account is locked. Please contact support.";
    case 429: return "Too many attempts. Please wait and try again.";
    default: return "We couldn’t sign you in. Please try again.";
  }
};

export default function LoginPage() {
  // -------- tabs --------
  const [activeTab, setActiveTab] = useState("email"); // "email" | "mobile"

  // -------- email login state --------
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  // -------- mobile login state --------
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpStep, setOtpStep] = useState("idle"); // "idle" | "code-sent"
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [otpError, setOtpError] = useState("");

  // Firebase confirmation result
  const [firebaseConfirm, setFirebaseConfirm] = useState(null);

  // ref for recaptcha container div
  const recaptchaContainerRef = useRef(null);

  const { isAuthenticated, loading, login, loginWithPhone, user } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/";

  // 🔹 Country list (India default)
  const COUNTRY_OPTIONS = [
    { code: "IN", dialCode: "+91", label: "India" },
    { code: "US", dialCode: "+1", label: "United States" },
    { code: "CA", dialCode: "+1", label: "Canada" },
    { code: "GB", dialCode: "+44", label: "United Kingdom" },
    { code: "AE", dialCode: "+971", label: "United Arab Emirates" },
    { code: "AU", dialCode: "+61", label: "Australia" },
    { code: "NZ", dialCode: "+64", label: "New Zealand" },
    { code: "SG", dialCode: "+65", label: "Singapore" },
    { code: "MY", dialCode: "+60", label: "Malaysia" },
    { code: "TH", dialCode: "+66", label: "Thailand" },
    { code: "ID", dialCode: "+62", label: "Indonesia" },
    { code: "PH", dialCode: "+63", label: "Philippines" },
    { code: "BD", dialCode: "+880", label: "Bangladesh" },
    { code: "PK", dialCode: "+92", label: "Pakistan" },
    { code: "LK", dialCode: "+94", label: "Sri Lanka" },
    { code: "NP", dialCode: "+977", label: "Nepal" },
    { code: "DE", dialCode: "+49", label: "Germany" },
    { code: "FR", dialCode: "+33", label: "France" },
    { code: "ES", dialCode: "+34", label: "Spain" },
    { code: "IT", dialCode: "+39", label: "Italy" },
    { code: "NL", dialCode: "+31", label: "Netherlands" },
    { code: "SE", dialCode: "+46", label: "Sweden" },
    { code: "CH", dialCode: "+41", label: "Switzerland" },
    { code: "BR", dialCode: "+55", label: "Brazil" },
    { code: "MX", dialCode: "+52", label: "Mexico" },
    { code: "ZA", dialCode: "+27", label: "South Africa" },
    { code: "NG", dialCode: "+234", label: "Nigeria" },
    { code: "KE", dialCode: "+254", label: "Kenya" },
    { code: "RU", dialCode: "+7", label: "Russia" },
    { code: "CN", dialCode: "+86", label: "China" },
    { code: "JP", dialCode: "+81", label: "Japan" },
    { code: "KR", dialCode: "+82", label: "South Korea" },
  ];

  const [countryDialCode, setCountryDialCode] = useState(COUNTRY_OPTIONS[0].dialCode); // default +91

  const [isCountryOpen, setIsCountryOpen] = useState(false);

  const selectedCountry =
    COUNTRY_OPTIONS.find((c) => c.dialCode === countryDialCode) || COUNTRY_OPTIONS[0];



  /* ========================= EMAIL LOGIN SUBMIT ========================= */
  const handleSubmitEmail = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    setIsLoading(true);

    try {
      const res = await login(email.trim(), password, rememberMe);

      if (res?.ok) {
        const u = res.user || {};
        const name = u.name || u.email || "User";

        const role = (u.role || "").toString().toUpperCase();
        const isAdmin = role === "ADMIN";

        toast.success(`Welcome, ${name}!`, { duration: 4000 });
        navigate(isAdmin ? "/admin" : from, { replace: true });
      } else {
        if (res?.fieldErrors) setFieldErrors(res.fieldErrors);
        const friendly =
          (typeof res?.message === "string" && res.message.trim()) ||
          statusToMessage(res?.status);
        setError(friendly);
        toast.error(friendly, { duration: 3500 });
      }
    } catch (err) {
      const apiStatus = err?.status || err?.response?.status;
      const apiMsg =
        (typeof err?.message === "string" && err.message) ||
        (typeof err?.response?.data?.message === "string" &&
          err.response.data.message) ||
        statusToMessage(apiStatus);

      const friendly = apiMsg || "Network error. Please check your connection.";
      setError(friendly);
      toast.error(friendly, { duration: 3500 });
    } finally {
      setIsLoading(false);
    }
  };

  /* ========================= FIREBASE HELPERS ========================= */

  // Create / reuse reCAPTCHA verifier
  const getOrCreateRecaptcha = () => {
    if (!window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(
        auth,
        "recaptcha-container",
        {
          size: "invisible",
          callback: () => {
            // reCAPTCHA solved
          },
          "expired-callback": () => {
            toast.error("reCAPTCHA expired. Please try again.");
          },
        }
      );
    }
    return window.recaptchaVerifier;
  };

  const handleSendOtp = async () => {
    setOtpError("");
    setFirebaseConfirm(null);

    let raw = phone.trim().replace(/\D/g, ""); // keep only digits

    if (!raw) {
      setOtpError("Please enter your mobile number.");
      return;
    }

    // Basic validation – stricter for India
    if (countryDialCode === "+91" && raw.length !== 10) {
      setOtpError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    const fullE164 = `${countryDialCode}${raw}`; // e.g. +919876543210

    setIsSendingOtp(true);
    try {
      const verifier = getOrCreateRecaptcha();
      const confirmation = await signInWithPhoneNumber(auth, fullE164, verifier);
      setFirebaseConfirm(confirmation);
      setOtpStep("code-sent");

      toast.success("We’ve sent an OTP to your mobile number.");
    } catch (err) {
      console.error("send otp error", err);

      let friendlyMessage =
        "We couldn’t send the OTP. Please check your mobile number and try again.";

      // 🔹 More human-friendly message for invalid phone format / TOO_LONG
      if (err?.code === "auth/invalid-phone-number") {
        friendlyMessage =
          "This mobile number doesn’t look right. Please remove the country code (we already add it) and enter only your local number without spaces.";
      }

      setOtpError(friendlyMessage);
      toast.error(friendlyMessage, { duration: 4000 });

      if (window.recaptchaVerifier) {
        window.recaptchaVerifier.clear();
        window.recaptchaVerifier = null;
      }
    } finally {
      setIsSendingOtp(false);
    }
  };




  const handleVerifyOtp = async () => {
    setOtpError("");

    if (!phone.trim()) {
      setOtpError("Please enter your mobile number.");
      return;
    }
    if (!otp.trim()) {
      setOtpError("Please enter the OTP sent to your mobile.");
      return;
    }
    if (!firebaseConfirm) {
      setOtpError("Please tap “Send OTP” first.");
      return;
    }

    setIsVerifyingOtp(true);
    try {
      // 1) Confirm OTP with Firebase
      const result = await firebaseConfirm.confirm(otp.trim());
      const firebaseUser = result.user;

      // 2) Get Firebase ID token
      const idToken = await firebaseUser.getIdToken();

      // 3) Call our AuthContext helper -> backend /auth/firebase/phone-login
      const res = await loginWithPhone(idToken, true); // `true` = remember (localStorage)

      if (!res?.ok) {
        const friendly =
          res?.message ||
          (res?.status === 404
            ? "We couldn’t find an account with this mobile number. Please sign up to continue."
            : "We couldn’t verify your phone login. Please try again.");
        setOtpError(friendly);
        toast.error(friendly, { duration: 4000 });
        return;
      }

      // 4) On success, res.user is your backend UserDto
      const u = res.user || {};
      const name = u.name || u.phone || firebaseUser.phoneNumber || "User";
      const role = (u.role || "").toString().toUpperCase();
      const isAdmin = role === "ADMIN";

      toast.success(`Welcome, ${name}!`, { duration: 4000 });
      navigate(isAdmin ? "/admin" : from, { replace: true });
    } catch (err) {
      console.error("verify otp error", err);
      setOtpError(
        err?.message ||
        "The OTP is incorrect or has expired. Please request a new one and try again."
      );
      toast.error("We couldn’t verify your OTP. Please try again.");
    } finally {
      setIsVerifyingOtp(false);
    }
  };






  /* ========================= AUTH ALREADY LOGGED IN ========================= */
  if (!loading && isAuthenticated) {
    const name = user?.name || user?.email || "there";
    return (
      <div
        className="bg-[#f6e6d8] flex items-center justify-center px-6 py-8"
        style={{ minHeight: "calc(100vh - 80px)", marginTop: "80px" }}
      >
        <div className="w-full max-w-md">
          <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/30 p-8">
            <h2 className="text-2xl font-bold mb-2">You’re already signed in</h2>
            <p className="text-gray-600 mb-6">Hi {name}! You don’t need to log in again.</p>
            <div className="flex gap-3">
              <Link
                to="/"
                className="px-4 py-2 rounded-xl bg-[#faeade] hover:bg-[#f5dcd0] font-semibold transition"
              >
                Go home
              </Link>
              <Link
                to="/account"
                className="px-4 py-2 rounded-xl border border-gray-300 hover:bg:white font-semibold transition"
              >
                Account
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const canSubmitEmail = email.trim() && password && !isLoading;
  const FieldError = ({ msg }) =>
    msg ? <p className="mt-1 text-xs text-red-600">{msg}</p> : null;

  return (
    <div
      className="bg-[#f6e6d8] flex items-center justify-center px-6 relative overflow-hidden"
      style={{ minHeight: "calc(100vh - 80px)", marginTop: "80px" }}
    >
      <div className="w-full max-w-md relative">
        <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/30 p-8 transform hover:scale-[1.02] transition-all duration-300">
          {/* Heading */}
          <div className="text-center mb-6">
            <h2 className="text-3xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent mb-2">
              Welcome Back
            </h2>
            <p className="text-gray-500 text-sm">Sign in to continue to your account</p>
          </div>

          {/* Tabs */}
          <div className="mb-6 bg-gray-100 rounded-2xl p-1 flex">
            <button
              type="button"
              onClick={() => setActiveTab("email")}
              className={`flex-1 py-2.5 text-sm font-semibold rounded-2xl transition-all
                ${activeTab === "email"
                  ? "bg-white shadow text-gray-900"
                  : "text-gray-500 hover:text-gray-800"
                }`}
            >
              Email & Password
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("mobile")}
              className={`flex-1 py-2.5 text-sm font-semibold rounded-2xl transition-all
                ${activeTab === "mobile"
                  ? "bg-white shadow text-gray-900"
                  : "text-gray-500 hover:text-gray-800"
                }`}
            >
              Login with Mobile
            </button>
          </div>

          {/* Common error for email login */}
          {activeTab === "email" && error && (
            <div
              className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              role="alert"
              aria-live="assertive"
            >
              {error}
            </div>
          )}

          {/* -------- EMAIL TAB CONTENT -------- */}
          {activeTab === "email" && (
            <form className="space-y-6" onSubmit={handleSubmitEmail} noValidate>
              <div className="group">
                <label
                  htmlFor="email"
                  className="block text-sm font-semibold text-gray-700 mb-2 transition-colors group-focus-within:text-blue-600"
                >
                  Email Address
                </label>
                <div className="relative">
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`block w-full h-12 rounded-xl border-2 px-4 text-gray-800 bg:white/50 backdrop-blur-sm
                      placeholder:text-gray-400 transition-all duration-200
                      focus:outline-none focus:bg-white focus:shadow-lg focus:shadow-blue-500/20
                      hover:border-gray-300 hover:shadow-md
                      ${fieldErrors?.email
                        ? "border-red-400 focus:border-red-500"
                        : "border-gray-200 focus:border-blue-500"
                      }`}
                    placeholder="Enter your email"
                  />
                </div>
                <FieldError msg={fieldErrors?.email} />
              </div>

              <div className="group">
                <label
                  htmlFor="password"
                  className="block text-sm font-semibold text-gray-700 mb-2 transition-colors group-focus-within:text-blue-600"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`block w-full h-12 rounded-xl border-2 px-4 pr-12 text-gray-800 bg:white/50 backdrop-blur-sm
                      placeholder:text-gray-400 transition-all duration-200
                      focus:outline-none focus:bg-white focus:shadow-lg focus:shadow-blue-500/20
                      hover:border-gray-300 hover:shadow-md
                      ${fieldErrors?.password
                        ? "border-red-400 focus:border-red-500"
                        : "border-gray-200 focus:border-blue-500"
                      }`}
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600 transition-colors"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? "🙈" : "👁️"}
                  </button>
                </div>
                <FieldError msg={fieldErrors?.password} />
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center space-x-3 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-600 group-hover:text-gray-800 transition-colors">
                    Remember me
                  </span>
                </label>

                <Link
                  to="/forgot-password"
                  className="text-sm font-semibold text-red hover:text-blue-700 transition-colors hover:underline"
                >
                  Forgot password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={!canSubmitEmail}
                className="w-full h-12 rounded-xl font-semibold text-gray-800 transition-all duration-300 transform
                         bg-[#faeade] hover:bg-[#f5dcd0]
                         hover:scale-[1.02] hover:shadow-lg hover:shadow-orange-200/50
                         focus:outline-none focus:ring-4 focus:ring-orange-300/40
                         disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none
                         active:scale-[0.98]"
              >
                {isLoading ? (
                  <div className="flex items-center justify-center space-x-2">
                    <div className="w-5 h-5 border-2 border-gray-600/30 border-t-gray-600 rounded-full animate-spin" />
                    <span>Signing in...</span>
                  </div>
                ) : (
                  "Sign In"
                )}
              </button>
            </form>
          )}

          {/* -------- MOBILE TAB CONTENT -------- */}
          {activeTab === "mobile" && (
            <div className="space-y-6">


              {/* Card for country + phone + OTP */}
              <div className="rounded-2xl border border-gray-200 bg-white/80 backdrop-blur-sm px-4 py-5 shadow-sm space-y-4">
                {/* Step badge */}
                <div className="flex items-center justify-between">

                  {otpStep === "code-sent" && (
                    <span className="text-[11px] font-medium text-emerald-600">
                      OTP sent ✓
                    </span>
                  )}
                </div>

                {/* Country select (custom dropdown) */}
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600">
                    Country / Region
                  </label>

                  <div className="relative">
                    {/* Trigger button */}
                    <button
                      type="button"
                      onClick={() => setIsCountryOpen((o) => !o)}
                      className="flex w-full items-center justify-between rounded-xl border border-gray-200 bg-white px-3 py-2.5
                       text-sm text-gray-800 shadow-sm
                       hover:border-orange-300 hover:bg-[#fff6f0]
                       focus:outline-none focus:ring-2 focus:ring-orange-300/70 focus:border-orange-300"
                    >
                      <div className="flex flex-col items-start">
                        <span className="text-sm font-semibold">
                          {selectedCountry.label}{" "}
                          <span className="text-gray-500">({selectedCountry.dialCode})</span>
                        </span>
                      </div>
                      <span className="ml-3 text-[10px] text-gray-400">
                        {isCountryOpen ? "▲" : "▼"}
                      </span>
                    </button>

                    {/* Option list */}
                    {isCountryOpen && (
                      <div
                        className="absolute z-30 mt-2 w-full max-h-60 overflow-y-auto rounded-2xl border border-gray-200 bg-white
                         shadow-xl shadow-orange-100/60 text-sm"
                      >
                        {COUNTRY_OPTIONS.map((c) => {
                          const isActive = c.dialCode === countryDialCode;
                          return (
                            <button
                              key={c.code}
                              type="button"
                              onClick={() => {
                                setCountryDialCode(c.dialCode);
                                setIsCountryOpen(false);
                              }}
                              className={`flex w-full items-center justify-between px-3 py-2.5 text-left
                                hover:bg-[#fff6f0]
                                ${isActive
                                  ? "bg-[#faeade]/60 font-semibold text-gray-900"
                                  : "text-gray-700"
                                }`}
                            >
                              <div className="flex flex-col">
                                <span className="text-xs uppercase tracking-wide text-gray-500">
                                  {c.code}
                                </span>
                                <span>{c.label}</span>
                              </div>
                              <span className="text-xs font-medium text-gray-500">
                                {c.dialCode}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Phone number field */}
                <div className="space-y-1">
                  <label
                    htmlFor="phone"
                    className="text-xs font-medium text-gray-600"
                  >
                    Mobile number
                  </label>
                  <div className="flex items-center gap-2">
                    {/* Dial code pill */}
                    <div className="shrink-0 rounded-xl bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-700 border border-gray-200">
                      {countryDialCode}
                    </div>

                    {/* Number input */}
                    <input
                      id="phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                      className="flex-1 h-10 rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800
                       placeholder:text-gray-400 transition-all
                       focus:outline-none focus:ring-2 focus:ring-orange-300/70 focus:border-orange-300"
                      placeholder="e.g. 9876543210"
                    />
                  </div>
                </div>

                {/* Send / Resend OTP button */}
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={isSendingOtp}
                  className="w-full h-10 rounded-xl font-semibold text-gray-900 bg-[#faeade]
                   hover:bg-[#f5dcd0] transition-all duration-200
                   disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSendingOtp ? "Sending OTP..." : otpStep === "code-sent" ? "Resend OTP" : "Send OTP"}
                </button>

                {/* ---------- STEP 2: OTP INSIDE SAME CARD ---------- */}
                {otpStep === "code-sent" && (
                  <div className="mt-4 border-t border-dashed border-gray-200 pt-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-700">
                        Step 2 of 2 · Verify OTP
                      </span>
                      <span className="text-[11px] text-gray-500">
                        Sent to {countryDialCode} {phone || "your number"}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        id="otp"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                        className="flex-1 h-11 rounded-xl border-2 px-4 text-center text-lg tracking-[0.4em] text-gray-800 bg-white/60
                         placeholder:text-gray-400 transition-all
                         focus:outline-none focus:bg-white focus:shadow-lg focus:shadow-emerald-200/60
                         hover:border-gray-300 border-gray-200 focus:border-emerald-300"
                        placeholder="••••••"
                      />
                      <button
                        type="button"
                        onClick={handleVerifyOtp}
                        disabled={isVerifyingOtp}
                        className="sm:w-40 w-full h-11 text-sm rounded-xl font-semibold text-gray-900 bg-[#faeade]
                         hover:bg-[#f5dcd0] transition-all duration-200
                         disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {isVerifyingOtp ? "Verifying..." : "Verify OTP"}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {otpError && (
                <p className="text-xs text-red-600 mt-1" aria-live="assertive">
                  {otpError}
                </p>
              )}
            </div>
          )}







          {/* Hidden div for Firebase reCAPTCHA */}
          <div id="recaptcha-container" ref={recaptchaContainerRef} className="hidden" />

          {/* footer */}
          <div className="mt-8 text-center">
            <p className="text-sm text-gray-500">
              Don&apos;t have an account?{" "}
              <Link
                to="/register"
                className="font-semibold text-red hover:text-blue-700 transition-colors hover:underline"
              >
                Sign up here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}