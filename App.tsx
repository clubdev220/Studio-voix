
import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import Landing from './pages/Landing';
import BookingWizard from './pages/BookingWizard';
import AdminDashboard from './pages/AdminDashboard';
import ClientDashboard from './pages/ClientDashboard';
import AuthPage from './pages/AuthPage';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Mic2 } from 'lucide-react';

const AppContent: React.FC = () => {
  // Récupérer la dernière page visitée ou 'home' par défaut
  const [currentPage, setCurrentPage] = useState(() => {
    return localStorage.getItem('studio_current_page') || 'home';
  });
  
  const { isAdmin, currentUser, loading } = useAuth();
  const [isInitialized, setIsInitialized] = useState(false);

  // Sauvegarder la page actuelle quand elle change
  useEffect(() => {
    localStorage.setItem('studio_current_page', currentPage);
  }, [currentPage]);

  // Gestion du routage automatique au démarrage
  useEffect(() => {
    if (!loading && !isInitialized) {
      // Si l'utilisateur est déjà connecté et arrive sur la home, on le redirige vers son dashboard
      if (currentUser && currentPage === 'home') {
        setCurrentPage(isAdmin ? 'admin' : 'my-bookings');
      }
      setIsInitialized(true);
    }
  }, [loading, currentUser, isAdmin, currentPage, isInitialized]);

  // Écran de Splash pendant que Firebase vérifie la session
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center transition-opacity duration-500">
        <div className="bg-amber-500 p-4 rounded-2xl mb-6 animate-bounce shadow-[0_0_30px_rgba(245,158,11,0.3)]">
          <Mic2 className="h-12 w-12 text-slate-900" />
        </div>
        <div className="text-center">
          <h1 className="text-white font-bold text-2xl tracking-tight leading-none">STUDIO</h1>
          <p className="text-amber-500 font-light text-sm tracking-widest uppercase mt-1">Voix d'Afrique</p>
        </div>
        <div className="mt-8 flex gap-1">
          <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse"></div>
          <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse delay-75"></div>
          <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse delay-150"></div>
        </div>
      </div>
    );
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <Landing onBookNow={() => {
          if (isAdmin) {
            setCurrentPage('admin');
          } else {
            setCurrentPage('booking');
          }
        }} />;
      case 'booking':
        if (isAdmin) {
          setCurrentPage('admin');
          return <AdminDashboard />;
        }
        return <BookingWizard />;
      case 'admin':
        return isAdmin ? <AdminDashboard /> : <Landing onBookNow={() => setCurrentPage('booking')} />;
      case 'my-bookings':
        return currentUser ? <ClientDashboard onBookNow={() => setCurrentPage('booking')} /> : <AuthPage onSuccess={() => setCurrentPage('my-bookings')} />;
      case 'login':
        return <AuthPage onSuccess={() => {
          setCurrentPage(isAdmin ? 'admin' : 'home');
        }} />;
      default:
        return <Landing onBookNow={() => setCurrentPage('booking')} />;
    }
  };

  return (
    <Layout currentPage={currentPage} onNavigate={setCurrentPage}>
      {renderPage()}
    </Layout>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
