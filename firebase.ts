// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp, type FirebaseOptions } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig: FirebaseOptions = {
  apiKey: "AIzaSyDRr7PuWTz2WzJhbBKV5BYXCJ4oS6zzfa0",
  authDomain: "taglio-corto-pfchj.firebaseapp.com",
  projectId: "taglio-corto-pfchj",
  storageBucket: "taglio-corto-pfchj.firebasestorage.app",
  messagingSenderId: "1042150530139",
  appId: "1:1042150530139:web:784d9893d00ea3122ab37e"
};

// Initialize Firebase for SSR
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };
