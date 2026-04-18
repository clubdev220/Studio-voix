import React, { useEffect, useState } from 'react';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, doc, updateDoc, serverTimestamp, addDoc } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { Booking } from '../types';
import { CURRENCY } from '../constants';
import { Calendar, Clock, CreditCard, CheckCircle, Info, Music } from 'lucide-react';

interface ClientDashboardProps {
  onBookNow?: () => void;
}

const ClientDashboard: React.FC<ClientDashboardProps> = ({ onBookNow }) => {
  const { currentUser, userProfile } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser) return;

    // Simplification : On retire le orderBy pour éviter de nécessiter un index composite
    const q = query(
      collection(db, "bookings"),
      where("userId", "==", currentUser.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Booking[];
      
      // Tri côté client par date de création (décroissant)
      const sortedData = data.sort((a, b) => {
        const dateA = a.createdAt?.seconds || 0;
        const dateB = b.createdAt?.seconds || 0;
        return dateB - dateA;
      });

      setBookings(sortedData);
      setLoading(false);
    }, (err) => {
      console.error("Error fetching client bookings:", err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser]);

  const handleCompletePayment = async (booking: Booking) => {
    const remaining = booking.totalPrice - booking.depositAmount;
    if (!window.confirm(`Voulez-vous simuler le paiement du solde de ${remaining.toLocaleString()} ${CURRENCY} ?`)) return;

    setProcessingId(booking.id);
    try {
      await updateDoc(doc(db, "bookings", booking.id), {
        paymentStatus: 'paid_full'
      });

      await addDoc(collection(db, "notifications"), {
        message: `Paiement complet reçu de ${booking.customerName} pour la séance du ${booking.date}.`,
        type: 'status_change',
        isRead: false,
        createdAt: serverTimestamp(),
        bookingId: booking.id
      });
    } catch (err) {
      console.error(err);
      alert("Erreur lors du paiement.");
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-amber-500"></div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <div className="mb-10">
        <h1 className="text-3xl font-bold text-slate-900">Bienvenue, {userProfile?.displayName || 'Client'}</h1>
        <p className="text-slate-500 mt-2">Gérez vos sessions et finalisez vos paiements en toute sécurité.</p>
      </div>

      {bookings.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-dashed border-slate-300">
          <div className="bg-slate-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <Music className="text-slate-300 w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-800">Aucune réservation</h3>
          <p className="text-slate-500 max-w-xs mx-auto mt-2">Vous n'avez pas encore de séance prévue au studio.</p>
          <button onClick={onBookNow} className="mt-6 bg-amber-500 text-slate-900 px-6 py-2 rounded-lg font-bold">Réserver maintenant</button>
        </div>
      ) : (
        <div className="grid gap-6">
          {bookings.map((booking) => {
            const remaining = booking.totalPrice - booking.depositAmount;
            const isPaidFull = booking.paymentStatus === 'paid_full';

            return (
              <div key={booking.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                <div className="p-6 md:p-8">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                    <div>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold mb-2 inline-block
                        ${booking.status === 'confirmed' ? 'bg-green-100 text-green-700' : 
                          booking.status === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}
                      `}>
                        {booking.status === 'confirmed' ? 'Séance Confirmée' : 
                         booking.status === 'pending' ? 'En attente de validation' : 'Annulée'}
                      </span>
                      <h3 className="text-xl font-bold text-slate-900">{booking.serviceName}</h3>
                    </div>
                    <div className="text-left md:text-right">
                      <div className="flex items-center text-slate-500 text-sm mb-1">
                        <Calendar className="w-4 h-4 mr-2" /> {booking.date}
                      </div>
                      <div className="flex items-center text-slate-500 text-sm">
                        <Clock className="w-4 h-4 mr-2" /> {booking.time} ({booking.duration}h)
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-slate-100">
                    <div className="bg-slate-50 p-4 rounded-xl">
                      <p className="text-xs text-slate-400 uppercase font-bold tracking-wider mb-1">Coût Total</p>
                      <p className="text-lg font-bold text-slate-900">{booking.totalPrice.toLocaleString()} {CURRENCY}</p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-xl">
                      <p className="text-xs text-slate-400 uppercase font-bold tracking-wider mb-1">Acompte Versé</p>
                      <p className="text-lg font-bold text-green-600">{booking.depositAmount.toLocaleString()} {CURRENCY}</p>
                    </div>
                    <div className={`p-4 rounded-xl border ${isPaidFull ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'}`}>
                      <p className="text-xs text-slate-400 uppercase font-bold tracking-wider mb-1">Reste à payer</p>
                      <p className={`text-lg font-bold ${isPaidFull ? 'text-green-700' : 'text-amber-700'}`}>
                        {isPaidFull ? 'RÉGLÉ' : `${remaining.toLocaleString()} ${CURRENCY}`}
                      </p>
                    </div>
                  </div>

                  <div className="mt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
                    <div className="flex items-center text-xs text-slate-400">
                      <Info className="w-4 h-4 mr-2" />
                      ID: {booking.id.slice(0, 8)}...
                    </div>
                    
                    {!isPaidFull && booking.status !== 'cancelled' && (
                      <button 
                        onClick={() => handleCompletePayment(booking)}
                        disabled={processingId === booking.id}
                        className="w-full sm:w-auto bg-slate-900 text-white px-8 py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-colors disabled:opacity-50"
                      >
                        {processingId === booking.id ? 'Traitement...' : (
                          <>
                            <CreditCard className="w-5 h-5" />
                            Payer le solde ({remaining.toLocaleString()} {CURRENCY})
                          </>
                        )}
                      </button>
                    )}

                    {isPaidFull && (
                      <div className="flex items-center text-green-600 font-bold bg-green-50 px-4 py-2 rounded-lg border border-green-200">
                        <CheckCircle className="w-5 h-5 mr-2" />
                        Paiement Terminé
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ClientDashboard;