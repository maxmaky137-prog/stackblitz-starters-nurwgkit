// lib/firebase.js
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyAu3LKV5V9btbLDne7arZn5K-8-sGUc9pM", // 🔴 คุณต้องใส่ค่าจาก Firebase Console
  authDomain: "physio-evaluation-kkh.firebaseapp.com",
  projectId: "physio-evaluation-kkhh",
  storageBucket: "physio-evaluation-kkh.firebasestorage.app",
  messagingSenderId: "268765254782",
  appId: "1:123456789:web:abcdef1:268765254782:web:104585bbf4be4a754a742f"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);