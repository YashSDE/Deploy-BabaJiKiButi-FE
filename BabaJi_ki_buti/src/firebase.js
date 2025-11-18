// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth, RecaptchaVerifier } from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDDEDxDSeRnwE6-fnNvgwIRal-2JLQrNY0",
  authDomain: "babajikibuti-3f824.firebaseapp.com",
  projectId: "babajikibuti-3f824",
  storageBucket: "babajikibuti-3f824.firebasestorage.app",
  messagingSenderId: "466342353558",
  appId: "1:466342353558:web:0ce36a7c9b782918fc80b7",
  measurementId: "G-STWJ7ZZV58"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

const auth = getAuth(app);
auth.languageCode = "en"; // or "hi" etc.

export { app, auth, RecaptchaVerifier };