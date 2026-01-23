import React from 'react';
import { SERVICES, CURRENCY } from '../constants';
import { Mic, ArrowRight, Play } from 'lucide-react';

interface LandingProps {
  onBookNow: () => void;
}

const Landing: React.FC<LandingProps> = ({ onBookNow }) => {
  return (
    <div>
      {/* Hero Section */}
      <section className="bg-slate-900 text-white py-20 lg:py-32 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-1/2 h-full opacity-10 bg-gradient-to-l from-amber-500 to-transparent"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-3xl">
            <h1 className="text-4xl md:text-6xl font-bold leading-tight mb-6">
              Votre voix mérite <br/>
              <span className="text-amber-500">l'excellence professionnelle.</span>
            </h1>
            <p className="text-lg md:text-xl text-slate-300 mb-8 max-w-2xl">
              Le premier studio de doublage, podcast et post-production au Burkina Faso. 
              Équipement haut de gamme, acoustique traitée, et ingénieurs passionnés.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <button 
                onClick={onBookNow}
                className="bg-amber-500 hover:bg-amber-600 text-slate-900 px-8 py-4 rounded-full font-bold text-lg flex items-center justify-center transition-transform transform hover:scale-105"
              >
                Réserver une session <ArrowRight className="ml-2 w-5 h-5" />
              </button>
              <button className="border border-slate-600 hover:border-white hover:text-white text-slate-300 px-8 py-4 rounded-full font-medium flex items-center justify-center transition-colors">
                <Play className="mr-2 w-4 h-4 fill-current" /> Découvrir le studio
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-slate-900">Nos Services Audio</h2>
            <p className="mt-4 text-slate-600">Des solutions complètes pour créateurs et professionnels</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {SERVICES.map((service) => (
              <div key={service.id} className="bg-white p-8 rounded-2xl shadow-sm hover:shadow-xl transition-shadow border border-slate-100">
                <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center mb-6 text-amber-600">
                  <Mic /> {/* Placeholder icon */}
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">{service.title}</h3>
                <p className="text-slate-500 mb-6 leading-relaxed">{service.description}</p>
                <div className="flex items-end justify-between border-t border-slate-100 pt-6">
                  <div>
                    <span className="text-xs text-slate-400 uppercase tracking-wide">À partir de</span>
                    <p className="font-bold text-lg text-slate-900">{service.pricePerHour.toLocaleString()} {CURRENCY}/h</p>
                  </div>
                  <button 
                    onClick={onBookNow}
                    className="text-amber-600 font-semibold hover:text-amber-700 text-sm"
                  >
                    Réserver &rarr;
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust Factors */}
      <section className="py-16 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
           <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center opacity-70">
              {/* Fake Logos for trust */}
              <div className="font-bold text-xl text-slate-400">CANAL+</div>
              <div className="font-bold text-xl text-slate-400">RFI</div>
              <div className="font-bold text-xl text-slate-400">ORANGE</div>
              <div className="font-bold text-xl text-slate-400">UNICEF</div>
           </div>
        </div>
      </section>
    </div>
  );
};

export default Landing;