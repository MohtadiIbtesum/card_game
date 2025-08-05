// Replace the below config with your actual Firebase project config
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyB0oMJ_1OPqoDJOMwYnbiAzKaoKPnEiPoo",
  authDomain: "card-game-28-a0.firebaseapp.com",
  projectId: "card-game-28-a0",
  storageBucket: "card-game-28-a0.firebasestorage.app",
  messagingSenderId: "322291397475",
  appId: "1:322291397475:web:4f8b32cbf27df7eb391956",
  measurementId: "G-HYG048K6YV"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db };
