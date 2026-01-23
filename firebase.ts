import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// On récupère les variables depuis l'objet global window.process.env défini dans index.html
const env = (window as any).process.env;

const firebaseConfig = {
  apiKey: env.FIREBASE_API_KEY,
  authDomain: env.FIREBASE_AUTH_DOMAIN,
  projectId: env.FIREBASE_PROJECT_ID,
  storageBucket: env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.FIREBASE_MESSAGING_SENDER_ID,
  appId: env.FIREBASE_APP_ID
};

// Initialisation sécurisée
let app;
try {
    // Fix: Using the correct modular named export 'initializeApp' from 'firebase/app'
    app = initializeApp(firebaseConfig);
} catch (e) {
    console.error("Erreur critique d'initialisation Firebase. Vérifiez vos clés dans index.html", e);
    // On initialise avec un objet vide pour éviter de faire crasher les imports suivants
    app = initializeApp({apiKey: "error"}); 
}

export const auth = getAuth(app);
export const db = getFirestore(app);
