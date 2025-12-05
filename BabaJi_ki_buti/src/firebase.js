// src/firebase.js
import { initializeApp } from "firebase/app";
import { getAuth, RecaptchaVerifier } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAxWQTJF2_RCK8ogwF18v_elrG9ppdfkX4",
  authDomain: "api-sms-aa036.firebaseapp.com",
  projectId: "api-sms-aa036",
  storageBucket: "api-sms-aa036.firebasestorage.app",
  messagingSenderId: "377384007018",
  appId: "1:377384007018:web:18586cd042b92c73ff6113",
  measurementId: "G-LRGGEMEG4G",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

const auth = getAuth(app);
auth.languageCode = "en";

// ❌ IMPORTANT: we REMOVE appVerificationDisabledForTesting – it breaks captcha here

// Helper to create invisible reCAPTCHA
export const getOrCreateRecaptcha = () => {
  if (!window.recaptchaVerifier) {
    window.recaptchaVerifier = new RecaptchaVerifier(
      auth,                 // 1) auth
      "recaptcha-container",// 2) container id (matches div in LoginPage)
      {
        size: "invisible",
        callback: () => {
          // Called when reCAPTCHA is solved
          console.log("reCAPTCHA solved");
        },
        "expired-callback": () => {
          console.warn("reCAPTCHA expired");
        },
      }
    );

    // Optional: render once for debug
    window.recaptchaVerifier
      .render()
      .then((widgetId) => {
        console.log("reCAPTCHA widget rendered:", widgetId);
      })
      .catch((err) => {
        console.error("reCAPTCHA render failed:", err);
      });
  }

  return window.recaptchaVerifier;
};

export { app, auth };
