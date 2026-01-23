
import React, { useState, useEffect } from 'react';
import { Lock, AlertCircle, Mail, CheckCircle, MapPin, Phone, Building, ArrowRight, RefreshCw, LogIn } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
// Consolidate modular auth imports and ensure standard exported members are used
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  updateProfile, 
  GoogleAuthProvider, 
  signInWithPopup, 
  sendEmailVerification,
  signOut,
  User
} from 'firebase/auth';
import { auth, db } from '../firebase';
import { doc, setDoc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';

interface AuthPageProps {
  onSuccess?: () => void;
  isEmbedded?: boolean;
}

type AuthStep = 'auth' | 'verify_email' | 'complete_profile';

const AuthPage: React.FC<AuthPageProps> = ({ onSuccess, isEmbedded = false }) => {
  // Global State
  const [currentStep, setCurrentStep] = useState<AuthStep>('auth');
  const [currentUserObj, setCurrentUserObj] = useState<User | null>(null);
  const [pendingEmail, setPendingEmail] = useState('');
  
  // Auth Form State
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Profile Form State
  const [profileData, setProfileData] = useState({
    phone: '',
    company: '',
    address: '',
    city: 'Ouagadougou',
    country: 'Burkina Faso'
  });

  // Check for pending verification in session storage (handles re-mounts after sign out)
  useEffect(() => {
    const storedEmail = sessionStorage.getItem('pendingVerificationEmail');
    if (storedEmail) {
      setPendingEmail(storedEmail);
      setCurrentStep('verify_email');
      sessionStorage.removeItem('pendingVerificationEmail');
    }
  }, []);

  // Vérifie l'état de l'utilisateur après connexion
  const checkUserStatus = async (user: User) => {
    // 1. Vérification de l'email (Strict: Blocage si non vérifié pour email/password)
    if (!user.emailVerified && user.providerData[0]?.providerId === 'password') {
      const emailToVerify = user.email || '';
      sessionStorage.setItem('pendingVerificationEmail', emailToVerify);
      // Explicitly call signOut from firebase/auth
      await signOut(auth); // Déconnexion forcée
      
      setPendingEmail(emailToVerify);
      setCurrentStep('verify_email');
      return;
    }

    setCurrentUserObj(user);

    // 2. Vérification du profil dans Firestore
    try {
      const docRef = doc(db, "users", user.uid);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        // Si le téléphone manque, on force la complétion du profil
        if (!data.phone || !data.address || !data.city || !data.country) {
          // Pré-remplir avec les données existantes si y en a un peu
          setProfileData(prev => ({
            ...prev,
            phone: data.phone || '',
            company: data.company || '',
            address: data.address || '',
            city: data.city || prev.city,
            country: data.country || prev.country
          }));
          setCurrentStep('complete_profile');
        } else {
          // Tout est bon
          if (onSuccess) onSuccess();
        }
      } else {
        // Le document n'existe pas (cas rare), on le crée via le profil
        setCurrentStep('complete_profile');
      }
    } catch (err) {
      console.error("Erreur vérification profil:", err);
      setError("Impossible de vérifier votre profil.");
    }
  };

  const handleGoogleAuth = async () => {
    setError('');
    setIsLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      // Création initiale si nécessaire
      const userDocRef = doc(db, "users", user.uid);
      const userSnapshot = await getDoc(userDocRef);

      if (!userSnapshot.exists()) {
        await setDoc(userDocRef, {
          uid: user.uid,
          displayName: user.displayName,
          email: user.email,
          role: 'client',
          photoURL: user.photoURL,
          createdAt: serverTimestamp()
        });
      }

      await checkUserStatus(user);

    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/popup-closed-by-user') {
        setError("Connexion annulée.");
      } else {
        setError("Erreur lors de la connexion avec Google.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      if (authMode === 'login') {
        const result = await signInWithEmailAndPassword(auth, email, password);
        await checkUserStatus(result.user);
      } else {
        // INSCRIPTION
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        await updateProfile(user, { displayName: name });

        // Création doc initial
        await setDoc(doc(db, "users", user.uid), {
          uid: user.uid,
          displayName: name,
          email: email,
          role: 'client',
          createdAt: serverTimestamp()
        });

        // Envoi email vérification
        await sendEmailVerification(user);
        
        // Pas de connexion automatique : Déconnexion immédiate
        const emailToVerify = user.email || '';
        sessionStorage.setItem('pendingVerificationEmail', emailToVerify);
        // Explicitly call signOut from firebase/auth
        await signOut(auth);

        setPendingEmail(emailToVerify);
        setCurrentStep('verify_email');
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        setError("Email ou mot de passe incorrect.");
      } else if (err.code === 'auth/email-already-in-use') {
        setError("Cet email est déjà utilisé.");
      } else if (err.code === 'auth/weak-password') {
        setError("Le mot de passe doit contenir au moins 6 caractères.");
      } else {
        setError("Une erreur est survenue.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserObj) return;
    
    setIsLoading(true);
    try {
      const userRef = doc(db, "users", currentUserObj.uid);
      await updateDoc(userRef, {
        phone: profileData.phone,
        company: profileData.company,
        address: profileData.address,
        city: profileData.city,
        country: profileData.country,
        profileCompletedAt: serverTimestamp()
      });

      if (onSuccess) onSuccess();
    } catch (err) {
      console.error(err);
      setError("Erreur lors de la sauvegarde du profil.");
    } finally {
      setIsLoading(false);
    }
  };

  const resetToLogin = () => {
    setCurrentStep('auth');
    setAuthMode('login');
    setError('');
  };

  // --- RENDER: EMAIL VERIFICATION ---
  if (currentStep === 'verify_email') {
    return (
      <div className={`${isEmbedded ? 'w-full' : 'min-h-[80vh] flex items-center justify-center py-12 px-4'}`}>
        <div className={`w-full max-w-md bg-white p-8 rounded-xl border border-slate-200 shadow-lg text-center ${!isEmbedded ? 'mx-auto' : ''}`}>
          <div className="inline-flex bg-amber-100 p-4 rounded-full mb-4">
            <Mail className="w-8 h-8 text-amber-600" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">Vérifiez votre email</h3>
          <p className="text-slate-600 mb-6">
            Nous vous avons envoyé un e-mail de vérification à <strong>{pendingEmail}</strong>. <br/>
            Veuillez le vérifier et vous connecter.
          </p>

          <div className="space-y-3">
            <button 
              onClick={resetToLogin}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <LogIn className="w-4 h-4" />
              Se connecter
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- RENDER: COMPLETE PROFILE ---
  if (currentStep === 'complete_profile') {
    return (
      <div className={`${isEmbedded ? 'w-full' : 'min-h-[80vh] flex items-center justify-center py-12 px-4'}`}>
        <div className={`w-full max-w-md bg-white p-8 rounded-xl border border-slate-200 shadow-lg ${!isEmbedded ? 'mx-auto' : ''}`}>
          <div className="text-center mb-6">
            <h3 className="text-xl font-bold text-slate-900">Finalisez votre profil</h3>
            <p className="text-slate-500 text-sm">Ces informations sont nécessaires pour la facturation.</p>
          </div>

          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center">
                <Phone className="w-3 h-3 mr-1" /> Numéro de téléphone <span className="text-red-500 ml-1">*</span>
              </label>
              <input 
                type="tel" 
                required 
                value={profileData.phone}
                onChange={(e) => setProfileData({...profileData, phone: e.target.value})}
                className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
                placeholder="+226 XX XX XX XX"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center">
                <Building className="w-3 h-3 mr-1" /> Compagnie / Organisation
              </label>
              <input 
                type="text" 
                value={profileData.company}
                onChange={(e) => setProfileData({...profileData, company: e.target.value})}
                className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
                placeholder="Optionnel"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center">
                <MapPin className="w-3 h-3 mr-1" /> Adresse <span className="text-red-500 ml-1">*</span>
              </label>
              <input 
                type="text" 
                required 
                value={profileData.address}
                onChange={(e) => setProfileData({...profileData, address: e.target.value})}
                className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
                placeholder="Quartier, Rue, Porte"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Ville <span className="text-red-500 ml-1">*</span></label>
                    <input 
                        type="text" 
                        required 
                        value={profileData.city}
                        onChange={(e) => setProfileData({...profileData, city: e.target.value})}
                        className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Pays <span className="text-red-500 ml-1">*</span></label>
                    <input 
                        type="text" 
                        required 
                        value={profileData.country}
                        onChange={(e) => setProfileData({...profileData, country: e.target.value})}
                        className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
                    />
                </div>
            </div>

            {error && (
                <div className="text-red-600 text-sm text-center">{error}</div>
            )}

            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold py-3 rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center"
            >
              {isLoading ? 'Enregistrement...' : <>Continuer <ArrowRight className="w-4 h-4 ml-2" /></>}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // --- RENDER: LOGIN / REGISTER ---
  return (
    <div className={`${isEmbedded ? 'w-full' : 'min-h-[80vh] flex items-center justify-center py-12 px-4'}`}>
      <div className={`w-full max-w-md bg-white p-8 rounded-xl border border-slate-200 shadow-lg ${!isEmbedded ? 'mx-auto' : ''}`}>
        <div className="text-center mb-6">
          <div className="inline-flex bg-slate-100 p-3 rounded-full mb-3">
            <Lock className="w-6 h-6 text-slate-600" />
          </div>
          <h3 className="text-xl font-bold text-slate-900">
            {authMode === 'login' ? 'Connexion' : 'Créer un compte'}
          </h3>
          <p className="text-slate-500 text-sm">
            {isEmbedded 
              ? "Connectez-vous pour finaliser votre réservation" 
              : "Accédez à votre espace personnel"}
          </p>
        </div>

        {/* Google Auth Button */}
        <div className="mb-6">
          <button
            onClick={handleGoogleAuth}
            disabled={isLoading}
            className="w-full bg-white text-slate-700 border border-slate-300 font-bold py-3 rounded-lg hover:bg-slate-50 transition-colors flex items-center justify-center gap-2 shadow-sm"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.84z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Continuer avec Google
          </button>
        </div>

        <div className="flex items-center justify-between mb-6">
          <div className="h-px bg-slate-200 w-full"></div>
          <span className="px-3 text-sm text-slate-400">OU</span>
          <div className="h-px bg-slate-200 w-full"></div>
        </div>

        <div className="flex border-b border-slate-200 mb-6">
          <button 
            className={`flex-1 pb-3 text-sm font-medium border-b-2 transition-colors ${authMode === 'login' ? 'border-amber-500 text-amber-600' : 'border-transparent text-slate-400'}`}
            onClick={() => { setAuthMode('login'); setError(''); }}
          >
            Email
          </button>
          <button 
            className={`flex-1 pb-3 text-sm font-medium border-b-2 transition-colors ${authMode === 'register' ? 'border-amber-500 text-amber-600' : 'border-transparent text-slate-400'}`}
            onClick={() => { setAuthMode('register'); setError(''); }}
          >
            Nouveau compte
          </button>
        </div>

        {error && (
          <div className="mb-4 bg-red-50 text-red-600 p-3 rounded-lg text-sm flex items-center">
            <AlertCircle className="w-4 h-4 mr-2" />
            {error}
          </div>
        )}

        <form onSubmit={handleEmailAuth} className="space-y-4">
          {authMode === 'register' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nom complet</label>
              <input 
                type="text" 
                required 
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
                placeholder="Jean Ouédraogo"
              />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input 
              type="email" 
              required 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
              placeholder="jean@example.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Mot de passe</label>
            <input 
              type="password" 
              required 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
              placeholder="••••••••"
            />
          </div>

          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold py-3 rounded-lg transition-colors disabled:opacity-50"
          >
            {isLoading ? 'Chargement...' : (authMode === 'login' ? 'Se connecter' : "S'inscrire")}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AuthPage;
