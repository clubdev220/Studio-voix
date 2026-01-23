import React, { useEffect, useState, useRef } from 'react';
import { SERVICES, CURRENCY } from '../constants';
import { Calendar, CheckCircle, Clock, XCircle, DollarSign, User, TrendingUp, Check, X, Loader2, Bell, Trash2, Sparkles, RefreshCw } from 'lucide-react';
import { db } from '../firebase';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, addDoc, serverTimestamp, deleteDoc } from 'firebase/firestore';
import { Booking, Notification } from '../types';
import { GoogleGenAI } from "@google/genai";

const AdminDashboard: React.FC = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  // AI Insights State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);

  // Notifications State
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);

  // Close notifications on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Fetch real-time data from Firestore (Bookings)
  useEffect(() => {
    const q = query(collection(db, "bookings"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const bookingsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Booking[];
      setBookings(bookingsData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching bookings:", error);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Fetch real-time data from Firestore (Notifications)
  useEffect(() => {
    const q = query(collection(db, "notifications"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
        const notifData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        })) as Notification[];
        setNotifications(notifData);
    });
    return () => unsubscribe();
  }, []);

  // Notification Actions
  const markAsRead = async (id: string) => {
      try {
          await updateDoc(doc(db, "notifications", id), { isRead: true });
      } catch(e) { console.error("Error marking read", e); }
  };

  const deleteNotification = async (id: string, e: React.MouseEvent) => {
      e.stopPropagation(); // Prevent marking as read when deleting
      try {
          await deleteDoc(doc(db, "notifications", id));
      } catch(e) { console.error("Error deleting", e); }
  };

  // AI Strategic Analysis using Gemini
  const generateAIAnalysis = async () => {
    setIsAnalyzing(true);
    setAiAnalysis(null);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const stats = `Revenu: ${totalRevenue} CFA, Acomptes: ${totalDeposit} CFA, En attente: ${pendingCount}, Confirmées: ${confirmedCount}, Clients uniques: ${uniqueCustomers}.`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Analyse ces statistiques de performance pour le studio "Voix d'Afrique" à Ouagadougou et fournis un résumé stratégique de 2 courtes phrases (conseils pro) : ${stats}`,
      });
      
      if (response.text) {
        setAiAnalysis(response.text.trim());
      }
    } catch (err) {
      console.error("AI Analysis Error:", err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Update booking status
  const handleUpdateStatus = async (id: string, newStatus: 'confirmed' | 'cancelled') => {
    if (newStatus === 'cancelled') {
        if(!window.confirm("Êtes-vous sûr de vouloir rejeter ou annuler cette réservation ?")) return;
    }
    
    setProcessingId(id);

    try {
      const bookingRef = doc(db, "bookings", id);
      const booking = bookings.find(b => b.id === id);
      
      await updateDoc(bookingRef, {
        status: newStatus
      });

      await addDoc(collection(db, "notifications"), {
        message: `Statut modifié : La réservation de ${booking?.customerName} est maintenant ${newStatus === 'confirmed' ? 'CONFIRMÉE' : 'ANNULÉE'}.`,
        type: 'status_change',
        isRead: false,
        createdAt: serverTimestamp(),
        bookingId: id
      });
      
    } catch (error) {
      console.error("Error updating status:", error);
      alert("Une erreur est survenue lors de la mise à jour.");
    } finally {
      setProcessingId(null);
    }
  };

  const totalRevenue = bookings.reduce((acc, b) => b.status !== 'cancelled' ? acc + b.totalPrice : acc, 0);
  const totalDeposit = bookings.reduce((acc, b) => b.status !== 'cancelled' ? acc + b.depositAmount : acc, 0);
  const pendingCount = bookings.filter(b => b.status === 'pending').length;
  const confirmedCount = bookings.filter(b => b.status === 'confirmed').length;
  const uniqueCustomers = new Set(bookings.map(b => b.customerEmail)).size;
  
  const unreadNotifications = notifications.filter(n => !n.isRead).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-amber-500"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Tableau de Bord Admin</h1>
          <p className="text-slate-500">Gestion centralisée des activités du studio</p>
        </div>
        
        <div className="flex items-center gap-4">
            <button 
                onClick={generateAIAnalysis}
                disabled={isAnalyzing}
                className="flex items-center gap-2 px-4 py-2 bg-amber-500 text-slate-900 rounded-lg font-bold hover:bg-amber-600 transition-colors shadow-sm disabled:opacity-50"
            >
                {isAnalyzing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {isAnalyzing ? 'Analyse...' : 'Analyse Stratégique IA'}
            </button>

            <div className="relative" ref={notificationRef}>
                <button 
                    onClick={() => setShowNotifications(!showNotifications)}
                    className="relative p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors shadow-sm"
                >
                    <Bell className={`w-5 h-5 ${unreadNotifications > 0 ? 'text-amber-600' : 'text-slate-500'}`} />
                    {unreadNotifications > 0 && (
                        <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-sm ring-2 ring-white">
                            {unreadNotifications}
                        </span>
                    )}
                </button>

                {showNotifications && (
                    <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-xl border border-slate-200 z-50 overflow-hidden">
                        <div className="px-4 py-3 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                            <h3 className="font-bold text-slate-800 text-sm">Notifications</h3>
                            <span className="text-xs text-slate-500">{unreadNotifications} non lues</span>
                        </div>
                        <div className="max-h-80 overflow-y-auto">
                            {notifications.length === 0 ? (
                                <div className="p-8 text-center text-slate-400 text-sm">
                                    Aucune notification.
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-100">
                                    {notifications.map(notif => (
                                        <div 
                                            key={notif.id} 
                                            onClick={() => markAsRead(notif.id)}
                                            className={`p-4 hover:bg-slate-50 transition-colors cursor-pointer flex gap-3 ${!notif.isRead ? 'bg-amber-50/50' : ''}`}
                                        >
                                            <div className={`mt-1 h-2 w-2 rounded-full flex-shrink-0 ${!notif.isRead ? 'bg-amber-500' : 'bg-transparent'}`}></div>
                                            <div className="flex-1">
                                                <p className={`text-sm ${!notif.isRead ? 'font-semibold text-slate-800' : 'text-slate-600'}`}>
                                                    {notif.message}
                                                </p>
                                                <p className="text-xs text-slate-400 mt-1">
                                                    {notif.createdAt?.seconds ? new Date(notif.createdAt.seconds * 1000).toLocaleString() : 'À l\'instant'}
                                                </p>
                                            </div>
                                            <button 
                                                onClick={(e) => deleteNotification(notif.id, e)}
                                                className="text-slate-300 hover:text-red-500 transition-colors p-1"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            <div className="hidden lg:flex items-center space-x-2 text-sm text-slate-500 bg-white p-2 rounded-lg border border-slate-200 shadow-sm">
                <Calendar className="w-4 h-4 text-amber-500" />
                <span className="font-medium">{new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
            </div>
        </div>
      </div>

      {/* AI Analysis View */}
      {aiAnalysis && (
        <div className="mb-8 bg-amber-50 border border-amber-200 p-6 rounded-xl animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="flex items-center gap-2 mb-2 text-amber-700">
                <Sparkles className="w-4 h-4" />
                <span className="text-sm font-bold uppercase tracking-wider">Insight Stratégique (Gemini AI)</span>
            </div>
            <p className="text-slate-800 font-medium leading-relaxed italic text-lg">"{aiAnalysis}"</p>
            <button onClick={() => setAiAnalysis(null)} className="mt-4 text-xs text-amber-600 hover:underline">Masquer l'analyse</button>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
           <div className="flex items-center justify-between mb-4">
             <div className="bg-green-100 p-2 rounded-lg text-green-600">
               <DollarSign className="w-6 h-6" />
             </div>
             <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded-full flex items-center">
               <TrendingUp className="w-3 h-3 mr-1" /> Est.
             </span>
           </div>
           <p className="text-slate-500 text-sm font-medium">Chiffre d'Affaires</p>
           <h3 className="text-2xl font-bold text-slate-900">{totalRevenue.toLocaleString()} {CURRENCY}</h3>
           <p className="text-xs text-slate-400 mt-1">Dont {totalDeposit.toLocaleString()} en acomptes</p>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
           <div className="flex items-center justify-between mb-4">
             <div className="bg-blue-100 p-2 rounded-lg text-blue-600">
               <CheckCircle className="w-6 h-6" />
             </div>
           </div>
           <p className="text-slate-500 text-sm font-medium">Sessions Confirmées</p>
           <h3 className="text-2xl font-bold text-slate-900">{confirmedCount}</h3>
           <p className="text-xs text-slate-400 mt-1">Créneaux verrouillés</p>
        </div>

        <div className={`bg-white p-6 rounded-xl border shadow-sm hover:shadow-md transition-shadow ${pendingCount > 0 ? 'border-amber-300 ring-2 ring-amber-100' : 'border-slate-200'}`}>
           <div className="flex items-center justify-between mb-4">
             <div className="bg-amber-100 p-2 rounded-lg text-amber-600">
               <Clock className="w-6 h-6" />
             </div>
             {pendingCount > 0 && <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded-full">Action requise</span>}
           </div>
           <p className="text-slate-500 text-sm font-medium">En attente de validation</p>
           <h3 className="text-2xl font-bold text-slate-900">{pendingCount}</h3>
           <p className="text-xs text-slate-400 mt-1">À traiter rapidement</p>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
           <div className="flex items-center justify-between mb-4">
             <div className="bg-purple-100 p-2 rounded-lg text-purple-600">
               <User className="w-6 h-6" />
             </div>
           </div>
           <p className="text-slate-500 text-sm font-medium">Clients Uniques</p>
           <h3 className="text-2xl font-bold text-slate-900">{uniqueCustomers}</h3>
           <p className="text-xs text-slate-400 mt-1">Total base de données</p>
        </div>
      </div>

      {/* Bookings Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <h3 className="font-bold text-slate-800">Dernières Réservations</h3>
          <div className="flex gap-2">
            <span className="text-xs text-slate-500 self-center hidden sm:block">Synchronisé en temps réel</span>
          </div>
        </div>
        <div className="overflow-x-auto">
          {bookings.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              Aucune réservation trouvée.
            </div>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 uppercase font-medium">
                <tr>
                  <th className="px-6 py-3">Client</th>
                  <th className="px-6 py-3">Service</th>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Statut</th>
                  <th className="px-6 py-3">Paiement</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((booking) => {
                  const service = SERVICES.find(s => s.id === booking.serviceId);
                  const isProcessing = processingId === booking.id;

                  return (
                    <tr key={booking.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className="h-8 w-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600 mr-3 uppercase">
                            {booking.customerName ? booking.customerName.charAt(0) : '?'}
                          </div>
                          <div>
                            <div className="font-medium text-slate-900">{booking.customerName}</div>
                            <div className="text-slate-400 text-xs">{booking.customerEmail}</div>
                            <div className="text-slate-400 text-xs">{booking.customerPhone}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-slate-700">{booking.serviceName || service?.title}</div>
                        <div className="text-slate-400 text-xs">{booking.duration}h • {booking.totalPrice.toLocaleString()} {CURRENCY}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-slate-700 font-medium">{booking.date}</div>
                        <div className="text-slate-400 text-xs">{booking.time}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-bold inline-flex items-center
                          ${booking.status === 'confirmed' ? 'bg-green-100 text-green-700' : 
                            booking.status === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}
                        `}>
                          {booking.status === 'confirmed' && <CheckCircle className="w-3 h-3 mr-1" />}
                          {booking.status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                          {booking.status === 'cancelled' && <XCircle className="w-3 h-3 mr-1" />}
                          
                          {booking.status === 'confirmed' ? 'Confirmé' : 
                           booking.status === 'pending' ? 'En attente' : 'Annulé'}
                        </span>
                      </td>
                       <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-bold border inline-flex items-center
                          ${booking.paymentStatus === 'paid_deposit' ? 'bg-blue-50 text-blue-700 border-blue-200' : 
                            booking.paymentStatus === 'paid_full' ? 'bg-green-50 text-green-700 border-green-200' :
                            'bg-slate-50 text-slate-600 border-slate-200'}
                        `}>
                          {booking.paymentStatus === 'paid_deposit' ? `Acompte` : 
                           booking.paymentStatus === 'paid_full' ? 'Réglé' : 'Non payé'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                         <div className="flex justify-end gap-2 items-center h-8">
                           {isProcessing ? (
                             <div className="flex items-center text-amber-500 px-2">
                               <Loader2 className="w-4 h-4 animate-spin" />
                             </div>
                           ) : booking.status === 'pending' ? (
                             <>
                               <button 
                                 onClick={() => handleUpdateStatus(booking.id, 'confirmed')}
                                 disabled={isProcessing}
                                 title="Valider la réservation"
                                 className="p-1.5 bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors disabled:opacity-50"
                               >
                                 <Check size={16} />
                               </button>
                               <button 
                                 onClick={() => handleUpdateStatus(booking.id, 'cancelled')}
                                 disabled={isProcessing}
                                 title="Rejeter la réservation"
                                 className="p-1.5 bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors disabled:opacity-50"
                               >
                                 <X size={16} />
                               </button>
                             </>
                           ) : booking.status === 'confirmed' ? (
                              <button 
                                onClick={() => handleUpdateStatus(booking.id, 'cancelled')}
                                disabled={isProcessing}
                                className="text-xs text-red-600 hover:underline disabled:opacity-50"
                              >
                                Annuler
                              </button>
                           ) : (
                             <span className="text-xs text-slate-400">-</span>
                           )}
                         </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;