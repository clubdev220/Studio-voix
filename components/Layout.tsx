import React from 'react';
import { Mic2, User, Menu, X, LogIn, LayoutDashboard, ShoppingBag, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface LayoutProps {
  children: React.ReactNode;
  currentPage: string;
  onNavigate: (page: string) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, currentPage, onNavigate }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const { currentUser, userProfile, isAdmin, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    onNavigate('home');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      {/* Navigation */}
      <nav className="bg-slate-900 text-white sticky top-0 z-50 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center cursor-pointer" onClick={() => onNavigate('home')}>
              <div className="bg-amber-500 p-2 rounded-lg mr-3">
                <Mic2 className="h-6 w-6 text-slate-900" />
              </div>
              <div>
                <span className="font-bold text-lg tracking-tight block leading-none">STUDIO</span>
                <span className="font-light text-sm tracking-widest text-amber-500 block leading-none">VOIX D'AFRIQUE</span>
              </div>
            </div>

            {/* Desktop Menu */}
            <div className="hidden md:flex items-center space-x-6">
              <button 
                onClick={() => onNavigate('home')}
                className={`${currentPage === 'home' ? 'text-amber-500' : 'text-slate-300'} hover:text-white transition-colors font-medium`}
              >
                Accueil
              </button>
              
              {/* Masquer le bouton Réserver pour les admins */}
              {!isAdmin && (
                <button 
                  onClick={() => onNavigate('booking')}
                  className="bg-amber-500 hover:bg-amber-600 text-slate-900 px-5 py-2 rounded-full font-bold transition-transform transform hover:scale-105 shadow-md"
                >
                  Réserver
                </button>
              )}
              
              {currentUser ? (
                <div className="flex items-center border-l border-slate-700 pl-6 space-x-6">
                  {isAdmin ? (
                    <button 
                      onClick={() => onNavigate('admin')}
                      className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg transition-colors ${currentPage === 'admin' ? 'bg-amber-500/10 text-amber-500' : 'text-slate-300 hover:text-white hover:bg-slate-800'}`}
                    >
                      <LayoutDashboard size={18} />
                      <span className="text-sm font-bold">Admin</span>
                    </button>
                  ) : (
                    <button 
                      onClick={() => onNavigate('my-bookings')}
                      className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg transition-colors ${currentPage === 'my-bookings' ? 'bg-amber-500/10 text-amber-500' : 'text-slate-300 hover:text-white hover:bg-slate-800'}`}
                    >
                      <ShoppingBag size={18} />
                      <span className="text-sm font-bold">Mes Séances</span>
                    </button>
                  )}
                  
                  <div className="flex items-center gap-3">
                    <div className="text-right hidden sm:block">
                      <p className="text-xs font-bold text-white leading-none capitalize">{userProfile?.displayName || 'Utilisateur'}</p>
                      <p className="text-[10px] text-slate-400 leading-none mt-1 uppercase tracking-tighter">
                        {isAdmin ? 'Administrateur' : 'Client Premium'}
                      </p>
                    </div>
                    <button 
                      onClick={handleLogout}
                      className="p-2 bg-slate-800 text-slate-400 hover:text-red-500 hover:bg-red-500/10 rounded-full transition-all"
                      title="Se déconnecter"
                    >
                      <LogOut size={16} />
                    </button>
                  </div>
                </div>
              ) : (
                <button 
                  onClick={() => onNavigate('login')}
                  className="flex items-center space-x-2 text-slate-300 hover:text-white border border-slate-700 px-4 py-1.5 rounded-lg hover:bg-slate-800 transition-all"
                >
                  <LogIn size={18} />
                  <span className="text-sm font-medium">Connexion</span>
                </button>
              )}
            </div>

            {/* Mobile menu button */}
            <div className="md:hidden flex items-center">
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="text-slate-300 hover:text-white p-2"
              >
                {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden bg-slate-800 border-t border-slate-700 animate-in slide-in-from-top duration-300">
            <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
              <button 
                onClick={() => { onNavigate('home'); setIsMobileMenuOpen(false); }}
                className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-slate-300 hover:text-white"
              >
                Accueil
              </button>
              
              {!isAdmin && (
                <button 
                  onClick={() => { onNavigate('booking'); setIsMobileMenuOpen(false); }}
                  className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-amber-500"
                >
                  Réserver une séance
                </button>
              )}
              
              {currentUser ? (
                <>
                  {isAdmin ? (
                    <button 
                      onClick={() => { onNavigate('admin'); setIsMobileMenuOpen(false); }}
                      className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-slate-300"
                    >
                      Tableau de Bord Admin
                    </button>
                  ) : (
                    <button 
                      onClick={() => { onNavigate('my-bookings'); setIsMobileMenuOpen(false); }}
                      className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-slate-300"
                    >
                      Mes Réservations
                    </button>
                  )}
                  <button 
                    onClick={handleLogout}
                    className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-red-400"
                  >
                    Déconnexion
                  </button>
                </>
              ) : (
                <button 
                  onClick={() => { onNavigate('login'); setIsMobileMenuOpen(false); }}
                  className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-slate-300"
                >
                  Se connecter
                </button>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* Main Content */}
      <main className="flex-grow">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-10 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h3 className="text-white font-bold mb-4">Studio Voix d'Afrique</h3>
            <p className="text-sm">
              La référence audio au Burkina Faso. Doublage, Podcast, Post-production.
              Qualité professionnelle pour l'Afrique et sa diaspora.
            </p>
          </div>
          <div>
            <h3 className="text-white font-bold mb-4">Contact</h3>
            <p className="text-sm">Ouagadougou, Burkina Faso</p>
            <p className="text-sm">+226 00 00 00 00</p>
            <p className="text-sm">contact@studiovoixdafrique.bf</p>
          </div>
          <div>
            <h3 className="text-white font-bold mb-4">Légal</h3>
            <ul className="space-y-2 text-sm">
              <li className="hover:text-amber-500 cursor-pointer transition-colors">Conditions Générales</li>
              <li className="hover:text-amber-500 cursor-pointer transition-colors">Politique de Confidentialité</li>
              <li className="hover:text-amber-500 cursor-pointer transition-colors">Mentions Légales</li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;