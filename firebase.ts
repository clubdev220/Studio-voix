
import { initializeApp } from 'firebase/app';
// Fix: Ensure correct named import of getAuth from the modular firebase/auth package
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// ------------------------------------------------------------------
// IMPORTANT : Remplacez cet objet par votre configuration Firebase
// Vous pouvez la trouver dans la Console Firebase > Paramètres du projet
// ------------------------------------------------------------------
const firebaseConfig = {
  apiKey: "AIzaSyDosxTcg9WXEU-PjGgEon1B-KKY93GxBt8",
  authDomain: "studio-voix-d-afrique.firebaseapp.com",
  projectId: "studio-voix-d-afrique",
  storageBucket: "studio-voix-d-afrique.firebasestorage.app",
  messagingSenderId: "695455306217",
  appId: "1:695455306217:web:2a4565fcc5dad4d5337b78"
};

// Initialisation de Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
