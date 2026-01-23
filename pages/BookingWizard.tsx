import React, { useState, useEffect } from 'react';
import { SERVICES, CURRENCY, DEPOSIT_PERCENTAGE, EMAILJS_CONFIG } from '../constants';
import { Service, Booking } from '../types';
import StepIndicator from '../components/StepIndicator';
import { Calendar, Clock, CreditCard, ChevronLeft, ChevronRight, CheckCircle, ShieldCheck, LogOut, AlertTriangle, Info, Sparkles, RefreshCw } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp, query, where, getDocs } from 'firebase/firestore';
import AuthPage from './AuthPage';
import emailjs from '@emailjs/browser';
// Import Google GenAI SDK
import { GoogleGenAI } from "@google/genai";

const timeToDecimal = (time: string): number => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours + (minutes / 60);
};

const BookingWizard: React.FC = () => {
  const { currentUser, logout } = useAuth();
  const [step, setStep] = useState(1);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [duration, setDuration] = useState<number>(1);
  
  const [busySlots, setBusySlots] = useState<{start: number, end: number}[]>([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [isWeekend, setIsWeekend] = useState(false);
  
  // AI State
  const [isGeneratingNotes, setIsGeneratingNotes] = useState(false);

  const [formData, setFormData] = useState({
    phone: '',
    notes: '',
    company: '',
    address: '',
    projectType: 'commercial'
  });

  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [bookingConfirmed, setBookingConfirmed] = useState(false);

  const timeSlots = [
    '07:30', '08:00', '09:00', '10:00', '11:00', '12:00', 
    '13:00', '14:00', '15:00', '16:00', '17:00'
  ];

  const totalAmount = selectedService ? selectedService.pricePerHour * duration : 0;
  const depositAmount = totalAmount * DEPOSIT_PERCENTAGE;
  const remainingAmount = totalAmount - depositAmount;

  // AI Assistance logic using Gemini
  const generateAIAssistance = async () => {
    if (!selectedService) return;
    setIsGeneratingNotes(true);
    try {
      // Initialize Gemini with the provided API key from environment
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `En tant que client réservant une séance de "${selectedService.title}" (Type: ${formData.projectType}) au studio "Voix d'Afrique" à Ouagadougou, rédige une courte note technique professionnelle (20-30 mots max) pour l'ingénieur du son décrivant mes besoins potentiels. Reste direct et professionnel.`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt
      });
      
      const text = response.text;
      if (text) {
        setFormData(prev => ({ ...prev, notes: text.trim() }));
      }
    } catch (err) {
      console.error("Gemini Error:", err);
    } finally {
      setIsGeneratingNotes(false);
    }
  };

  useEffect(() => {
    if (!selectedDate) {
      setBusySlots([]);
      return;
    }

    const dateObj = new Date(selectedDate);
    const day = dateObj.getDay();

    if (day === 0 || day === 6) {
      setIsWeekend(true);
      setBusySlots([]);
      setSelectedTime('');
      return;
    } else {
      setIsWeekend(false);
    }

    const fetchBookings = async () => {
      setIsLoadingSlots(true);
      setBusySlots([]);
      setSelectedTime('');

      try {
        const q = query(
          collection(db, "bookings"), 
          where("date", "==", selectedDate)
        );
        
        const querySnapshot = await getDocs(q);
        const slots: {start: number, end: number}[] = [];

        querySnapshot.forEach((doc) => {
          const data = doc.data() as Booking;
          if (data.status !== 'cancelled') {
            const start = timeToDecimal(data.time);
            const end = start + data.duration;
            slots.push({ start, end });
          }
        });

        setBusySlots(slots);
      } catch (error) {
        console.error("Erreur lors du chargement des disponibilités", error);
      } finally {
        setIsLoadingSlots(false);
      }
    };

    fetchBookings();
  }, [selectedDate]);

  const isSlotAvailable = (timeStr: string): { available: boolean, reason?: string } => {
    const start = timeToDecimal(timeStr);
    const end = start + duration;

    if (end > 18) {
      return { available: false, reason: "Dépasse l'heure de fermeture" };
    }

    const hasConflict = busySlots.some(slot => {
      return (start < slot.end) && (end > slot.start);
    });

    if (hasConflict) {
      return { available: false, reason: "Déjà réservé" };
    }

    return { available: true };
  };

  const handleNext = () => setStep(prev => prev + 1);
  const handleBack = () => setStep(prev => prev - 1);

  const sendConfirmationEmail = async (bookingDetails: any) => {
    if (EMAILJS_CONFIG.SERVICE_ID.includes('placeholder')) return;

    try {
      await emailjs.send(
        EMAILJS_CONFIG.SERVICE_ID,
        EMAILJS_CONFIG.TEMPLATE_ID,
        {
          customer_name: bookingDetails.customerName,
          customer_email: bookingDetails.customerEmail,
          service_name: bookingDetails.serviceName,
          date: bookingDetails.date,
          time: bookingDetails.time,
          duration: bookingDetails.duration,
          amount_paid: bookingDetails.depositAmount,
          amount_remaining: bookingDetails.totalPrice - bookingDetails.depositAmount,
          company: bookingDetails.company || 'Particulier',
        },
        EMAILJS_CONFIG.PUBLIC_KEY
      );
    } catch (error) {
      console.error("Erreur email:", error);
    }
  };

  const handlePayment = async () => {
    if (!currentUser || !selectedService) return;
    setIsProcessingPayment(true);
    
    try {
        const bookingData = {
            serviceId: selectedService.id,
            serviceName: selectedService.title,
            date: selectedDate,
            time: selectedTime,
            duration: duration,
            totalPrice: totalAmount,
            depositAmount: depositAmount,
            userId: currentUser.uid,
            customerName: currentUser.displayName || currentUser.email,
            customerEmail: currentUser.email,
            customerPhone: formData.phone,
            company: formData.company,
            projectType: formData.projectType,
            notes: formData.notes,
            address: formData.address,
            status: 'pending', 
            paymentStatus: 'paid_deposit',
            createdAt: serverTimestamp()
        };

        const docRef = await addDoc(collection(db, "bookings"), bookingData);

        await addDoc(collection(db, "notifications"), {
            message: `Nouvelle réservation : ${bookingData.customerName} - ${selectedService.title} (${selectedDate} à ${selectedTime})`,
            type: 'new_booking',
            isRead: false,
            createdAt: serverTimestamp(),
            bookingId: docRef.id
        });

        await sendConfirmationEmail(bookingData);

        setTimeout(() => {
            setIsProcessingPayment(false);
            setBookingConfirmed(true);
            window.scrollTo(0, 0);
        }, 1500);

    } catch (error) {
        console.error("Error saving booking: ", error);
        alert("Une erreur est survenue.");
        setIsProcessingPayment(false);
    }
  };

  const renderStep1 = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {SERVICES.map((service) => (
        <div 
          key={service.id}
          onClick={() => { setSelectedService(service); setDuration(service.minDuration); }}
          className={`p-6 rounded-xl border-2 cursor-pointer transition-all hover:shadow-lg
            ${selectedService?.id === service.id ? 'border-amber-500 bg-amber-50' : 'border-slate-200 bg-white hover:border-amber-200'}
          `}
        >
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-bold text-lg text-slate-800">{service.title}</h3>
              <p className="text-slate-500 text-sm mt-1">{service.description}</p>
            </div>
            {selectedService?.id === service.id && <CheckCircle className="text-amber-500 h-6 w-6" />}
          </div>
          <div className="mt-4 flex items-center justify-between text-sm font-medium">
            <span className="text-slate-600 bg-slate-100 px-3 py-1 rounded-full">Min: {service.minDuration}h</span>
            <span className="text-slate-900">{service.pricePerHour.toLocaleString()} {CURRENCY}/h</span>
          </div>
        </div>
      ))}
    </div>
  );

  const renderStep2 = () => (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center">
            <Calendar className="w-4 h-4 mr-2" /> Choisir une date
          </label>
          <input 
            type="date" 
            className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
            min={new Date().toISOString().split('T')[0]}
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
          <div className="mt-6">
             <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center">
                <Clock className="w-4 h-4 mr-2" /> Durée souhaitée
             </label>
             <select 
               value={duration}
               onChange={(e) => {
                 setDuration(Number(e.target.value));
                 setSelectedTime('');
               }}
               className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
             >
               {[1,2,3,4,5,6,7,8].map(h => (
                 <option key={h} value={h} disabled={h < (selectedService?.minDuration || 1)}>
                   {h} heure{h > 1 ? 's' : ''}
                 </option>
               ))}
             </select>
          </div>
        </div>

        <div>
           <label className="block text-sm font-medium text-slate-700 mb-2">Créneaux disponibles</label>
           {!selectedDate ? (
             <div className="h-40 flex items-center justify-center bg-slate-50 rounded-lg text-slate-400 text-sm italic border border-dashed border-slate-300">Veuillez sélectionner une date</div>
           ) : isWeekend ? (
             <div className="h-40 flex flex-col items-center justify-center bg-red-50 rounded-lg text-red-500 text-sm border border-red-100 p-4 text-center">
               <AlertTriangle className="w-8 h-8 mb-2 opacity-50" />
               <span className="font-bold">Studio Fermé</span>
             </div>
           ) : isLoadingSlots ? (
             <div className="h-40 flex items-center justify-center bg-slate-50 rounded-lg">
               <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-amber-500"></div>
             </div>
           ) : (
             <div className="grid grid-cols-3 gap-3">
               {timeSlots.map(time => {
                 const status = isSlotAvailable(time);
                 const isSelected = selectedTime === time;
                 return (
                   <button
                     key={time}
                     onClick={() => status.available && setSelectedTime(time)}
                     disabled={!status.available}
                     className={`py-2 px-1 rounded-lg text-sm font-medium border transition-all
                      ${isSelected ? 'bg-amber-500 text-white border-amber-500 shadow-md transform scale-105' : 
                        status.available ? 'bg-white text-slate-700 border-slate-200 hover:border-amber-300 hover:bg-amber-50' : 
                        'bg-slate-100 text-slate-400 border-slate-100 cursor-not-allowed opacity-60'}
                     `}
                   >
                     {time}
                   </button>
                 );
               })}
             </div>
           )}
        </div>
      </div>
    </div>
  );

  const renderStep3 = () => {
    if (!currentUser) return <AuthPage isEmbedded={true} />;
    return (
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <h3 className="text-lg font-bold text-slate-800">Détails de la réservation</h3>
          <div className="text-sm text-slate-600 bg-slate-50 px-3 py-1 rounded-full">{currentUser.email}</div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Téléphone (WhatsApp) *</label>
            <input 
              type="tel" required
              className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
              value={formData.phone}
              onChange={(e) => setFormData({...formData, phone: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Société / Organisation</label>
            <input 
              type="text"
              className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
              value={formData.company}
              onChange={(e) => setFormData({...formData, company: e.target.value})}
            />
          </div>
          <div className="md:col-span-2">
            <div className="flex justify-between items-center mb-1">
                <label className="block text-sm font-medium text-slate-700">Notes & Attentes</label>
                <button 
                    type="button"
                    onClick={generateAIAssistance}
                    disabled={isGeneratingNotes || !selectedService}
                    className="text-[10px] flex items-center gap-1.5 px-2 py-1 bg-amber-50 text-amber-600 hover:bg-amber-100 rounded-full font-bold transition-all disabled:opacity-50"
                >
                    {isGeneratingNotes ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                    {isGeneratingNotes ? 'Génération...' : 'Suggérer des notes par IA'}
                </button>
            </div>
            <textarea 
              className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
              rows={3}
              placeholder="Décrivez votre projet (ex: voix off dynamique, mixage podcast...)"
              value={formData.notes}
              onChange={(e) => setFormData({...formData, notes: e.target.value})}
            ></textarea>
          </div>
        </div>
      </div>
    );
  };

  const renderStep4 = () => (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <h3 className="text-lg font-bold text-slate-800 mb-4 border-b border-slate-100 pb-2">Récapitulatif</h3>
        <div className="space-y-3 text-sm">
          <div className="flex justify-between"><span className="text-slate-500">Service</span><span className="font-medium">{selectedService?.title}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Date</span><span className="font-medium">{selectedDate} à {selectedTime}</span></div>
          <div className="flex justify-between items-center pt-2 border-t border-slate-100"><span className="text-slate-500">Total</span><span className="font-bold text-lg text-slate-900">{totalAmount.toLocaleString()} {CURRENCY}</span></div>
        </div>
      </div>
      <div className="bg-slate-50 p-6 rounded-xl border border-amber-200">
        <div className="flex items-center gap-3 mb-4"><div className="bg-amber-100 p-2 rounded-full text-amber-600"><ShieldCheck className="w-6 h-6" /></div><h3 className="font-bold text-slate-900">Acompte obligatoire (40%)</h3></div>
        <div className="bg-white p-4 rounded-lg border border-slate-200 mb-6 text-center">
            <span className="block text-slate-600 font-medium">À payer maintenant</span>
            <span className="text-3xl font-bold text-amber-600">{depositAmount.toLocaleString()} {CURRENCY}</span>
        </div>
        <button onClick={handlePayment} disabled={isProcessingPayment} className="w-full bg-slate-900 text-white py-4 rounded-xl font-bold text-lg hover:bg-slate-800 transition-colors shadow-lg disabled:opacity-70">
          {isProcessingPayment ? "Traitement..." : `Payer l'acompte`}
        </button>
      </div>
    </div>
  );

  if (bookingConfirmed) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4 text-center">
        <div className="bg-green-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"><CheckCircle className="w-10 h-10 text-green-600" /></div>
        <h2 className="text-3xl font-bold text-slate-900 mb-4">Demande Envoyée !</h2>
        <p className="text-slate-600 mb-8">Votre acompte de {depositAmount.toLocaleString()} {CURRENCY} a été noté. Notre équipe revient vers vous très vite.</p>
        <button onClick={() => window.location.reload()} className="bg-amber-500 text-slate-900 px-8 py-3 rounded-full font-bold">Retour à l'accueil</button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <StepIndicator currentStep={step} totalSteps={4} labels={['Service', 'Date', 'Infos', 'Paiement']} />
      <div className="mt-8">{step === 1 && renderStep1()}{step === 2 && renderStep2()}{step === 3 && renderStep3()}{step === 4 && renderStep4()}</div>
      <div className="mt-8 flex justify-between">
        {step > 1 ? <button onClick={handleBack} className="text-slate-600 font-medium px-4 py-2">Retour</button> : <div></div>}
        {step < 4 && <button onClick={handleNext} disabled={(step === 1 && !selectedService) || (step === 2 && (!selectedDate || !selectedTime)) || (step === 3 && (!currentUser || !formData.phone))} className="bg-amber-500 text-slate-900 px-6 py-3 rounded-lg font-bold disabled:opacity-50">Continuer</button>}
      </div>
    </div>
  );
};

export default BookingWizard;