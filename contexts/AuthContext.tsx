
import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db } from '../firebase';
// Ensure all necessary auth members are correctly imported from firebase/auth
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { UserProfile } from '../types';

interface AuthContextType {
  currentUser: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth doit être utilisé à l\'intérieur d\'un AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // La persistance est "local" par défaut dans Firebase Web, 
    // ce qui signifie que la session survit au rafraîchissement et à la fermeture du navigateur.
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      
      if (user) {
        // Écouter le document profil de l'utilisateur pour avoir le rôle (admin/client)
        const unsubProfile = onSnapshot(doc(db, "users", user.uid), (docSnap) => {
          if (docSnap.exists()) {
            setUserProfile(docSnap.data() as UserProfile);
          } else {
            // Cas où l'utilisateur existe en Auth mais pas encore en Firestore (pendant l'inscription)
            setUserProfile(null);
          }
          setLoading(false);
        }, (error) => {
          console.error("Erreur profil:", error);
          setLoading(false);
        });
        return () => unsubProfile();
      } else {
        setUserProfile(null);
        setLoading(false);
      }
    });

    return unsubscribeAuth;
  }, []);

  const logout = async () => {
    // Nettoyer le stockage local de navigation lors de la déconnexion
    localStorage.removeItem('studio_current_page');
    // Using standard signOut modular function
    return signOut(auth);
  };

  const value = {
    currentUser,
    userProfile,
    loading,
    isAdmin: userProfile?.role === 'admin',
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
