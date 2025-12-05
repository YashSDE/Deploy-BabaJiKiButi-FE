// src/pages/LoginPage.jsx
import React, { useState, useRef, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../auth/AuthContext";

import { auth, getOrCreateRecaptcha } from "../firebase";
import { signInWithPhoneNumber } from "firebase/auth";

const statusToMessage = (status) => {
  switch (status) {
    case 401:
      return "Invalid email or password.";
    case 403:
      return "You don't have access to this account.";
    case 404:
      return "Account not found.";
    case 423:
      return "Your account is locked. Please contact support.";
    case 429:
      return "Too many attempts. Please wait and try again.";
    default:
      return "We couldn't sign you in. Please try again.";
  }
};

// Email validation function
const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Password validation function
const validatePassword = (password) => {
  return password.length >= 6 && password.length <= 8;
};

// Country-specific mobile number length validation
const getExpectedPhoneLength = (countryCode) => {
  const phoneLengths = {
    IN: 10, // India
    US: 10, // United States
    CA: 10, // Canada
    GB: 10, // United Kingdom
    AE: 9, // United Arab Emirates
    AU: 9, // Australia
    NZ: 9, // New Zealand
    SG: 8, // Singapore
    MY: 9, // Malaysia
    TH: 9, // Thailand
    ID: 10, // Indonesia
    PH: 10, // Philippines
    BD: 10, // Bangladesh
    PK: 10, // Pakistan
    LK: 9, // Sri Lanka
    NP: 10, // Nepal
    DE: 10, // Germany
    FR: 9, // France
    ES: 9, // Spain
    IT: 10, // Italy
    NL: 9, // Netherlands
    SE: 9, // Sweden
    CH: 9, // Switzerland
    BR: 11, // Brazil
    MX: 10, // Mexico
    ZA: 9, // South Africa
    NG: 10, // Nigeria
    KE: 9, // Kenya
    RU: 10, // Russia
    CN: 11, // China
    JP: 10, // Japan
    KR: 10, // South Korea
  };

  // Return the expected length or default to 10 if not found
  return phoneLengths[countryCode] || 10;
};

export default function LoginPage() {
  // -------- tabs --------
  // NEW: default to "mobile"
  const [activeTab, setActiveTab] = useState("mobile"); // "email" | "mobile"

  // -------- email login state --------
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe] = useState(false); // still passed to login, but no UI toggle
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  // New validation state
  const [validationErrors, setValidationErrors] = useState({
    email: "",
    password: "",
  });

  // -------- mobile login state --------
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpStep, setOtpStep] = useState("idle"); // "idle" | "code-sent"
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [otpError, setOtpError] = useState("");
  // New mobile validation state
  const [phoneValidationError, setPhoneValidationError] = useState("");

  const [firebaseConfirm, setFirebaseConfirm] = useState(null);
  const recaptchaContainerRef = useRef(null);

  const { isAuthenticated, loading, login, loginWithPhone, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/";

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

  const [countryDialCode, setCountryDialCode] = useState(
    COUNTRY_OPTIONS[0].dialCode
  );
  const [isCountryOpen, setIsCountryOpen] = useState(false);

  const selectedCountry =
    COUNTRY_OPTIONS.find((c) => c.dialCode === countryDialCode) ||
    COUNTRY_OPTIONS[0];

  // Get current selected country code
  const getCurrentCountryCode = () => {
    const country = COUNTRY_OPTIONS.find(
      (c) => c.dialCode === countryDialCode
    );
    return country ? country.code : "IN";
  };

  // Validate phone number based on selected country
  const validatePhoneNumber = (phoneNumber, countryCode) => {
    const digitsOnly = phoneNumber.replace(/\D/g, "");
    const expectedLength = getExpectedPhoneLength(countryCode);

    if (!digitsOnly) {
      return "Phone number is required";
    }

    // Check if contains only digits
    if (!/^\d+$/.test(digitsOnly)) {
      return "Phone number should contain only digits";
    }

    // Check length
    if (digitsOnly.length !== expectedLength) {
      const country = COUNTRY_OPTIONS.find((c) => c.code === countryCode);
      const countryName = country ? country.label : "selected country";
      return `Phone number should be ${expectedLength} digits for ${countryName}`;
    }

    return "";
  };

  /* ========================= EMAIL LOGIN SUBMIT ========================= */
  const handleSubmitEmail = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    setValidationErrors({ email: "", password: "" });

    // Client-side validation
    const newValidationErrors = {
      email: "",
      password: "",
    };

    let hasValidationError = false;

    if (!email.trim()) {
      newValidationErrors.email = "Email is required";
      hasValidationError = true;
    } else if (!validateEmail(email.trim())) {
      newValidationErrors.email = "Please enter a valid email address";
      hasValidationError = true;
    }

    if (!password) {
      newValidationErrors.password = "Password is required";
      hasValidationError = true;
    } else if (!validatePassword(password)) {
      newValidationErrors.password = "Password must be 6-8 characters";
      hasValidationError = true;
    }

    if (hasValidationError) {
      setValidationErrors(newValidationErrors);
      return;
    }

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

      const friendly =
        apiMsg || "Network error. Please check your connection.";
      setError(friendly);
      toast.error(friendly, { duration: 3500 });
    } finally {
      setIsLoading(false);
    }
  };

  /* ========================= FIREBASE HELPERS ========================= */

  const handleSendOtp = async () => {
    setOtpError("");
    setFirebaseConfirm(null);

    let raw = phone.trim().replace(/\D/g, "");

    if (!raw) {
      setOtpError("Please enter your mobile number.");
      return;
    }

    // Validate phone number before sending OTP
    const countryCode = getCurrentCountryCode();
    const phoneValidation = validatePhoneNumber(phone, countryCode);

    if (phoneValidation) {
      setPhoneValidationError(phoneValidation);
      toast.error(phoneValidation, { duration: 4000 });
      return;
    }

    const fullE164 = `${countryDialCode}${raw}`;

    setIsSendingOtp(true);
    try {
      const verifier = getOrCreateRecaptcha();
      const confirmation = await signInWithPhoneNumber(
        auth,
        fullE164,
        verifier
      );
      setFirebaseConfirm(confirmation);
      setOtpStep("code-sent");

      toast.success("We've sent an OTP to your mobile number.");
    } catch (err) {
      console.error("send otp error", err);

      let friendlyMessage =
        "We couldn't send the OTP. Please check your mobile number and try again.";

      if (err?.code === "auth/invalid-phone-number") {
        friendlyMessage =
          "This mobile number doesn't look right. Please remove the country code (we already add it) and enter only your local number without spaces.";
      }

      if (err?.code === "auth/too-many-requests") {
        friendlyMessage =
          "Too many OTP attempts. Please wait a while before trying again.";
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
      setOtpError("Please tap 'Send OTP' first.");
      return;
    }

    setIsVerifyingOtp(true);
    try {
      const result = await firebaseConfirm.confirm(otp.trim());
      const firebaseUser = result.user;
      const idToken = await firebaseUser.getIdToken();
      const res = await loginWithPhone(idToken, true);

      if (!res?.ok) {
        const friendly =
          res?.message ||
          (res?.status === 404
            ? "We couldn't find an account with this mobile number. Please sign up to continue."
            : "We couldn't verify your phone login. Please try again.");
        setOtpError(friendly);
        toast.error(friendly, { duration: 4000 });
        return;
      }

      const u = res.user || {};
      const name =
        u.name || u.phone || firebaseUser.phoneNumber || "User";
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
      toast.error("We couldn't verify your OTP. Please try again.");
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  // WebOTP
  useEffect(() => {
    if (otpStep !== "code-sent") return;
    if (
      typeof window === "undefined" ||
      !("OTPCredential" in window) ||
      !("credentials" in navigator)
    ) {
      return;
    }

    const abortController = new AbortController();

    const startOtpListener = async () => {
      try {
        const otpCredential = await navigator.credentials.get({
          otp: { transport: ["sms"] },
          signal: abortController.signal,
        });

        const code =
          otpCredential?.code ||
          otpCredential?.otp ||
          otpCredential?.oneTimeCode;

        if (code) {
          setOtp(code);
          if (code.replace(/\D/g, "").length === 6) {
            setTimeout(() => {
              handleVerifyOtp();
            }, 0);
          }
        }
      } catch (err) {
        console.debug(
          "WebOTP cancelled or failed:",
          err?.message || err
        );
      }
    };

    startOtpListener();
    return () => {
      abortController.abort();
    };
  }, [otpStep]);

  /* ========================= AUTH ALREADY LOGGED IN ========================= */
  if (!loading && isAuthenticated) {
    const name = user?.name || user?.email || "there";
    return (
      <div
        className="relative flex items-center justify-center px-4 sm:px-6 py-10"
        style={{ minHeight: "calc(100vh - 80px)", marginTop: "80px" }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#f6e6d8] via-[#faeade] to-[#f5dcd0]" />
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-16 -left-10 w-56 h-56 rounded-full bg-[#faeade]/60 blur-3xl" />
          <div className="absolute -bottom-10 -right-10 w-64 h-64 rounded-full bg-[#f5dcd0]/70 blur-3xl" />
        </div>

        <div className="relative w-full max-w-md floating-card">
          <div className="bg-white/90 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/40 p-6 sm:p-8">
            <h2 className="text-2xl sm:text-3xl font-bold mb-2 bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent">
              You're already signed in
            </h2>
            <p className="text-gray-600 mb-6 text-sm sm:text-base">
              Hi <span className="font-semibold">{name}</span>! You don't need
              to log in again.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                to="/"
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#faeade] hover:bg-[#f5dcd0] font-semibold text-sm sm:text-base text-gray-800 transition shadow-sm hover:shadow-md"
              >
                Go home
              </Link>
              <Link
                to="/account"
                className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 font-semibold text-sm sm:text-base text-gray-800 transition shadow-sm hover:shadow-md"
              >
                Account
              </Link>
            </div>
          </div>
        </div>

        <style>{floatingStyles}</style>
      </div>
    );
  }

  const FieldError = ({ msg }) =>
    msg ? <p className="mt-1 text-xs text-red-600">{msg}</p> : null;

  // Handle email input change with validation
  const handleEmailChange = (e) => {
    const value = e.target.value;
    setEmail(value);

    if (value.trim() && !validateEmail(value.trim())) {
      setValidationErrors((prev) => ({
        ...prev,
        email: "Please enter a valid email address",
      }));
    } else {
      setValidationErrors((prev) => ({
        ...prev,
        email: "",
      }));
    }
  };

  // Handle password input change with validation
  const handlePasswordChange = (e) => {
    const value = e.target.value;
    // Limit to 8 characters
    if (value.length <= 8) {
      setPassword(value);

      if (value && !validatePassword(value)) {
        setValidationErrors((prev) => ({
          ...prev,
          password: "Password must be 6-8 characters",
        }));
      } else {
        setValidationErrors((prev) => ({
          ...prev,
          password: "",
        }));
      }
    }
  };

  // Handle phone input change with validation
  const handlePhoneChange = (e) => {
    const value = e.target.value.replace(/\D/g, "");
    const countryCode = getCurrentCountryCode();
    const maxLength = getExpectedPhoneLength(countryCode);

    // Limit to country-specific max length
    if (value.length <= maxLength) {
      setPhone(value);

      // Validate phone number if there's input
      if (value) {
        const validationError = validatePhoneNumber(value, countryCode);
        setPhoneValidationError(validationError);
      } else {
        setPhoneValidationError("");
      }
    }
  };

  // Handle country change with phone validation
  const handleCountryChange = (dialCode) => {
    setCountryDialCode(dialCode);
    setIsCountryOpen(false);

    // Re-validate phone number when country changes
    if (phone) {
      const country = COUNTRY_OPTIONS.find((c) => c.dialCode === dialCode);
      if (country) {
        const validationError = validatePhoneNumber(phone, country.code);
        setPhoneValidationError(validationError);
      }
    }
  };

  return (
    <div
      className="relative flex items-center justify-center px-4 sm:px-6 py-10 md:py-12 overflow-hidden"
      style={{ minHeight: "calc(100vh - 80px)", marginTop: "80px" }}
    >
      {/* Warm gradient background (no blue) */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#faeade] via-[#faeade] to-[#faeade]" />
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-24 -left-8 w-64 h-64 rounded-full bg-[#faeade]/70 blur-3xl" />
        <div className="absolute -bottom-28 right-4 w-72 h-72 rounded-full bg-[#faeade]/80 blur-3xl" />
        <div className="absolute top-1/3 -right-10 w-40 h-40 rounded-full bg-[#faeade]/70 blur-2xl" />
      </div>

      {/* Single animated border card with hover effect */}
      <div className="relative w-full max-w-md sm:max-w-lg hover:scale-[1.02] hover:z-10 transition-all duration-300 ease-out">
        <div className="animated-border rounded-[32px] p-[2px] shadow-xl hover:shadow-3xl transition-shadow duration-300">
          <div className="bg-white/95 backdrop-blur-2xl rounded-[30px] px-5 sm:px-7 py-6 sm:py-8 space-y-6 md:space-y-7 floating-card hover:backdrop-blur-3xl transition-all duration-300">
            {/* Heading */}
            <div className="text-center">
              <h2 className="text-2xl sm:text-3xl font-extrabold bg-gradient-to-r from-gray-900 via-gray-700 to-gray-600 bg-clip-text text-transparent mb-2">
                Welcome Back
              </h2>
              <p className="text-gray-500 text-xs sm:text-sm">
                Sign in to continue to your account.
              </p>
            </div>

            {/* Tabs – SWAPPED ORDER, MOBILE FIRST */}
            <div className="bg-gray-100/90 rounded-2xl p-1 flex text-xs sm:text-sm shadow-inner">
              {/* Login with Mobile FIRST */}
              <button
                type="button"
                onClick={() => setActiveTab("mobile")}
                className={`flex-1 py-2 sm:py-2.5 font-semibold rounded-2xl transition-all
                  ${
                    activeTab === "mobile"
                      ? "bg-white shadow-md text-gray-900"
                      : "text-gray-500 hover:text-gray-800"
                  }`}
              >
                Login with Mobile
              </button>

              {/* Email & Password SECOND */}
              <button
                type="button"
                onClick={() => setActiveTab("email")}
                className={`flex-1 py-2 sm:py-2.5 font-semibold rounded-2xl transition-all
                  ${
                    activeTab === "email"
                      ? "bg-white shadow-md text-gray-900"
                      : "text-gray-500 hover:text-gray-800"
                  }`}
              >
                Email &amp; Password
              </button>
            </div>

            {/* Common error for email login */}
            {activeTab === "email" && error && (
              <div
                className="rounded-xl border border-red-200 bg-red-50/90 px-4 py-3 text-xs sm:text-sm text-red-700 shadow-sm"
                role="alert"
                aria-live="assertive"
              >
                {error}
              </div>
            )}

            {/* -------- EMAIL TAB CONTENT -------- */}
            {activeTab === "email" && (
              <form
                className="space-y-4 sm:space-y-5"
                onSubmit={handleSubmitEmail}
                noValidate
              >
                <div className="group">
                  <label
                    htmlFor="email"
                    className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5 sm:mb-2 transition-colors group-focus-within:text-orange-600"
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
                      onChange={handleEmailChange}
                      onBlur={() => {
                        if (
                          email.trim() &&
                          !validateEmail(email.trim())
                        ) {
                          setValidationErrors((prev) => ({
                            ...prev,
                            email:
                              "Please enter a valid email address",
                          }));
                        }
                      }}
                      className={`block w-full h-11 sm:h-12 rounded-xl border-2 px-3 sm:px-4 text-sm sm:text-base text-gray-800 bg-white/60 backdrop-blur-sm
                        placeholder:text-gray-400 transition-all duration-200
                        focus:outline-none focus:bg-white focus:shadow-lg focus:shadow-orange-200/60
                        hover:border-gray-300 hover:shadow-sm
                        ${
                          fieldErrors?.email || validationErrors.email
                            ? "border-red-400 focus:border-red-500"
                            : "border-gray-200 focus:border-orange-400"
                        }`}
                      placeholder="you@example.com"
                    />
                  </div>
                  <FieldError
                    msg={fieldErrors?.email || validationErrors.email}
                  />
                  {!fieldErrors?.email && !validationErrors.email && (
                    <p className="mt-1 text-xs text-gray-500">
                      Enter a valid email address
                    </p>
                  )}
                </div>

                <div className="group">
                  <label
                    htmlFor="password"
                    className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5 sm:mb-2 transition-colors group-focus-within:text-orange-600"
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
                      onChange={handlePasswordChange}
                      onBlur={() => {
                        if (
                          password &&
                          !validatePassword(password)
                        ) {
                          setValidationErrors((prev) => ({
                            ...prev,
                            password:
                              "Password must be 6-8 characters",
                          }));
                        }
                      }}
                      className={`block w-full h-11 sm:h-12 rounded-xl border-2 px-3 sm:px-4 pr-10 sm:pr-12 text-sm sm:text-base text-gray-800 bg-white/60 backdrop-blur-sm
        placeholder:text-gray-400 transition-all duration-200
        focus:outline-none focus:bg-white focus:shadow-lg focus:shadow-orange-200/60
        hover:border-gray-300 hover:shadow-sm
        ${
          fieldErrors?.password || validationErrors.password
            ? "border-red-400 focus:border-red-500"
            : "border-gray-200 focus:border-orange-400"
        }`}
                      placeholder="••••••••"
                      maxLength="8"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowPassword(!showPassword)
                      }
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600 transition-colors text-sm"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                  <FieldError
                    msg={
                      fieldErrors?.password || validationErrors.password
                    }
                  />
                  {!fieldErrors?.password &&
                    !validationErrors.password && (
                      <p className="mt-1 text-xs text-gray-500">
                        Password must be 6-8 characters
                      </p>
                    )}
                </div>

                {/* remember me removed; keep only forgot-password on the right */}
                <div className="flex justify-end">
                  <Link
                    to="/forgetpass"
                    className="text-xs sm:text-sm font-semibold text-red hover:text-orange-700 transition-colors hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>

                {/* NEW: always enabled except while loading */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-11 sm:h-12 rounded-xl font-semibold text-sm sm:text-base text-gray-900 transition-all duration-300 transform
                      bg-gradient-to-r from-[#faeade] via-[#f5dcd0] to-[#f2c7aa]
                      hover:brightness-105
                      md:hover:scale-[1.01] md:hover:shadow-lg md:hover:shadow-orange-200/80
                      focus:outline-none focus:ring-4 focus:ring-orange-300/50
                      disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none
                      active:scale-[0.98]"
                >
                  {isLoading ? (
                    <div className="flex items-center justify-center space-x-2">
                      <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-gray-600/30 border-t-gray-600 rounded-full animate-spin" />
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
              <div className="space-y-4 sm:space-y-5">
                <div className="rounded-2xl border border-gray-200/80 bg-white/95 backdrop-blur-sm px-3 sm:px-4 py-4 sm:py-5 shadow-md space-y-4">
                  <div className="flex items-center justify-between">
                    {otpStep === "code-sent" ? (
                      <span className="text-[11px] font-medium text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
                        OTP sent ✓
                      </span>
                    ) : (
                      <span className="text-[11px] text-gray-500 transition-colors group-focus-within:text-orange-600">
                        Step 1 · Enter your number
                      </span>
                    )}
                    <span className="hidden sm:inline-flex text-[11px] text-gray-400">
                      SMS verification
                    </span>
                  </div>

                  {/* Country select */}
                  <div className="space-y-1">
                    <label className="text-[11px] sm:text-xs font-medium text-gray-600">
                      Country / Region
                    </label>

                    <div className="relative">
                      <button
                        type="button"
                        onClick={() =>
                          setIsCountryOpen((o) => !o)
                        }
                        className="flex w-full items-center justify-between rounded-xl border border-gray-200 bg-white px-3 py-2.5
                         text-xs sm:text-sm text-gray-800 shadow-sm
                         hover:border-orange-300 hover:bg-[#fff6f0]
                         focus:outline-none focus:ring-2 focus:ring-orange-300/70 focus:border-orange-400"
                      >
                        <div className="flex flex-col items-start">
                          <span className="text-xs sm:text-sm font-semibold">
                            {selectedCountry.label}{" "}
                            <span className="text-gray-500">
                              ({selectedCountry.dialCode})
                            </span>
                          </span>
                        </div>
                        <span className="ml-3 text-[10px] text-gray-400">
                          {isCountryOpen ? "▲" : "▼"}
                        </span>
                      </button>

                      {isCountryOpen && (
                        <div
                          className="absolute z-30 mt-2 w-full max-h-56 overflow-y-auto rounded-2xl border border-gray-200 bg-white
                           shadow-xl shadow-orange-100/60 text-xs sm:text-sm"
                        >
                          {COUNTRY_OPTIONS.map((c) => {
                            const isActive =
                              c.dialCode === countryDialCode;
                            return (
                              <button
                                key={c.code}
                                type="button"
                                onClick={() =>
                                  handleCountryChange(c.dialCode)
                                }
                                className={`flex w-full items-center justify-between px-3 py-2 text-left
                                  hover:bg-[#fff6f0]
                                  ${
                                    isActive
                                      ? "bg-[#faeade]/70 font-semibold text-gray-900"
                                      : "text-gray-700"
                                  }`}
                              >
                                <div className="flex flex-col">
                                  <span className="text-[10px] sm:text-xs uppercase tracking-wide text-gray-500">
                                    {c.code}
                                  </span>
                                  <span>{c.label}</span>
                                </div>
                                <span className="text-[11px] sm:text-xs font-medium text-gray-500">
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
                      className="text-[11px] sm:text-xs font-medium text-gray-600"
                    >
                      Mobile number
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="shrink-0 rounded-xl bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-700 border border-gray-200">
                        {countryDialCode}
                      </div>
                      <input
                        id="phone"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel"
                        value={phone}
                        onChange={handlePhoneChange}
                        onBlur={() => {
                          if (phone) {
                            const countryCode =
                              getCurrentCountryCode();
                            const validationError =
                              validatePhoneNumber(
                                phone,
                                countryCode
                              );
                            setPhoneValidationError(
                              validationError
                            );
                          }
                        }}
                        className={`flex-1 h-10 rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800
                         placeholder:text-gray-400 transition-all
                         focus:outline-none focus:ring-2 focus:ring-orange-300/70 focus:border-orange-600
                         hover:border-gray-300
                         ${
                           phoneValidationError
                             ? "border-red-400 focus:border-red-500"
                             : ""
                         }`}
                        placeholder="e.g. 9876543210"
                        maxLength={getExpectedPhoneLength(
                          getCurrentCountryCode()
                        )}
                      />
                    </div>
                    {phoneValidationError && (
                      <p className="mt-1 text-xs text-red-600">
                        {phoneValidationError}
                      </p>
                    )}
                    {!phoneValidationError && phone && (
                      <p className="mt-1 text-xs text-gray-500">
                        Enter{" "}
                        {getExpectedPhoneLength(
                          getCurrentCountryCode()
                        )}
                        -digit mobile number for{" "}
                        {selectedCountry.label}
                      </p>
                    )}
                  </div>

                  {/* Send / Resend OTP button */}
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={
                      isSendingOtp || phoneValidationError
                    }
                    className="w-full h-10 rounded-xl font-semibold text-xs sm:text-sm text-gray-900 bg-gradient-to-r from-[#faeade] via-[#f5dcd0] to-[#f2c7aa]
                     hover:brightness-105 transition-all duration-200
                     disabled:opacity-60 disabled:cursor-not-allowed shadow-sm hover:shadow-md"
                  >
                    {isSendingOtp
                      ? "Sending OTP..."
                      : otpStep === "code-sent"
                      ? "Resend OTP"
                      : "Send OTP"}
                  </button>

                  {/* Step 2: OTP */}
                  {otpStep === "code-sent" && (
                    <div className="mt-3 sm:mt-4 border-t border-dashed border-gray-200 pt-3 sm:pt-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-[10px] sm:text-[11px] font-medium text-emerald-700">
                          Step 2 · Verify OTP
                        </span>
                        <span className="text-[10px] sm:text-[11px] text-gray-500 truncate">
                          Sent to {countryDialCode}{" "}
                          {phone || "your number"}
                        </span>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-3">
                        <input
                          id="otp"
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          autoComplete="one-time-code"
                          value={otp}
                          onChange={(e) =>
                            setOtp(e.target.value.replace(/\D/g, ""))
                          }
                          className="flex-1 h-11 rounded-xl border-2 px-3 sm:px-4 text-lg text-center tracking-[0.4em] text-gray-800 bg-white/60
                           placeholder:text-gray-400 transition-all
                           focus:outline-none focus:bg-white focus:shadow-lg focus:shadow-emerald-200/60
                           hover:border-gray-300 border-gray-200 focus:border-orange-400"
                          placeholder="••••••"
                        />

                        <button
                          type="button"
                          onClick={handleVerifyOtp}
                          disabled={isVerifyingOtp}
                          className="sm:w-40 w-full h-11 text-xs sm:text-sm rounded-xl font-semibold text-gray-900 bg-gradient-to-r from-[#faeade] to-[#f2c7aa]
                           hover:brightness-105 transition-all duration-200
                           disabled:opacity-60 disabled:cursor-not-allowed shadow-sm hover:shadow-md"
                        >
                          {isVerifyingOtp
                            ? "Verifying..."
                            : "Verify OTP"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {otpError && (
                  <p
                    className="text-xs text-red-600 mt-1"
                    aria-live="assertive"
                  >
                    {otpError}
                  </p>
                )}
              </div>
            )}

            {/* Hidden recaptcha */}
            <div
              id="recaptcha-container"
              ref={recaptchaContainerRef}
              className="hidden"
            />

            {/* footer */}
            <div className="pt-1 text-center">
              <p className="text-xs sm:text-sm text-gray-500">
                Don't have an account?{" "}
                <Link
                  to="/register"
                  className="font-semibold text-red hover:text-orange-700 transition-colors hover:underline"
                >
                  Sign up here
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>

      <style>{floatingStyles}</style>
    </div>
  );
}

// animations (updated to warm gradient)
const floatingStyles = `
  @keyframes float {
    0%, 100% { transform: translateY(0px); }
    50% { transform: translateY(-6px); }
  }
  .floating-card {
    animation: float 7s ease-in-out infinite;
  }

  @keyframes gradientShift {
    0% { background-position: 0% 50%; }
    50% { background-position: 100% 50%; }
    100% { background-position: 0% 50%; }
  }
  .animated-border {
    background-image: linear-gradient(120deg, #faeade, #f5dcd0, #f2c7aa);
    background-size: 200% 200%;
    animation: gradientShift 10s ease infinite;
  }

  @keyframes wave {
    0% { transform: rotate(0deg); }
    15% { transform: rotate(14deg); }
    30% { transform: rotate(-8deg); }
    40% { transform: rotate(14deg); }
    50% { transform: rotate(-4deg); }
    60% { transform: rotate(10deg); }
    70%, 100% { transform: rotate(0deg); }
  }
  .animate-wave {
    transform-origin: 70% 70%;
    display: inline-block;
    animation: wave 2.2s infinite;
  }
`;