import React, { useState } from 'react';
import Layout from './components/Layout';
import Landing from './pages/Landing';
import BookingWizard from './pages/BookingWizard';
import AdminDashboard from './pages/AdminDashboard';
import ClientDashboard from './pages/ClientDashboard';
import AuthPage from './pages/AuthPage';
import { AuthProvider, useAuth } from './contexts/AuthContext';

const AppContent: React.FC = () => {
  const [currentPage, setCurrentPage] = useState('home');
  const { isAdmin, currentUser } = useAuth();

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
        // Sécurité : Un admin ne peut PAS effectuer de réservation
        if (isAdmin) {
          setCurrentPage('admin');
          return <AdminDashboard />;
        }
        return <BookingWizard />;
      case 'admin':
        // Sécurité : Seul l'admin accède à cette page
        return isAdmin ? <AdminDashboard /> : <Landing onBookNow={() => setCurrentPage('booking')} />;
      case 'my-bookings':
        // Sécurité : Seul un utilisateur connecté accède à ses réservations
        return currentUser ? <ClientDashboard /> : <AuthPage onSuccess={() => setCurrentPage('my-bookings')} />;
      case 'login':
        return <AuthPage onSuccess={() => {
          // Rediriger vers l'admin si admin, sinon accueil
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