import React, { useState, useEffect } from 'react';
import { API_URL } from '../constants';
import { useLanguage } from '../contexts/LanguageContext';

const LogisticsHub: React.FC = () => {
  const { t, language } = useLanguage();
  const [showMoreHotels, setShowMoreHotels] = useState(false);
  const [hotels, setHotels] = useState<any[]>([]);

  useEffect(() => {
    fetch(`${API_URL}/logistique/hotels.php`)
      .then(res => res.json())
      .then(data => {
        if (data.success) setHotels(data.data);
      })
      .catch(err => console.error("Erreur de chargement des hôtels", err));
  }, []);

  // Catégoriser les hôtels de manière dynamique
  const categoryAHotels = hotels.filter(hotel => hotel.category === 'A');
  const categoryBHotels = hotels.filter(hotel => hotel.category === 'B');
  const categoryCHotels = hotels.filter(hotel => hotel.category === 'C');
  const categoryDHotels = hotels.filter(hotel => hotel.category === 'D');

  return (
    <section id="logistique" className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-end mb-20 gap-6">
          <div className="max-w-2xl">
            <span className="text-[#007D3E] font-black tracking-[0.3em] uppercase text-xs mb-4 block">
              {t('logistics.tagline')}
            </span>
            <h2 className="text-4xl md:text-6xl font-black text-slate-900 leading-tight">
              {t('logistics.title')}
            </h2>
            <p className="mt-6 text-slate-500 text-lg">
              {t('logistics.description')}
            </p>
          </div>
          <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100 flex items-center gap-6 shadow-sm">
            <div className="w-14 h-14 bg-[#007D3E] rounded-2xl flex items-center justify-center text-white shadow-lg">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path>
              </svg>
            </div>
            <div>
              <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
                {t('logistics.shuttleNote')}
              </p>
              <p className="text-base font-black text-slate-900 leading-tight">
                {t('logistics.shuttleRoute')}
              </p>
            </div>
          </div>
        </div>

        {/* Section Catégorie A */}
        <div className="mb-16">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 bg-[#007D3E] text-white rounded-2xl flex items-center justify-center font-black text-lg">
              A
            </div>
            <div>
              <p className="text-xl font-black text-slate-900 leading-tight" dangerouslySetInnerHTML={{ __html: t('logistics.categories.a.subtitle') }} />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
            {categoryAHotels.map((hotel) => (
              <HotelCard key={hotel.id} hotel={hotel} t={t} language={language} />
            ))}
          </div>
        </div>

        {/* Section Catégorie B */}
        <div className="mb-16">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center font-black text-lg">
              B
            </div>
            <div>
              <p className="text-xl font-black text-slate-900 leading-tight" dangerouslySetInnerHTML={{ __html: t('logistics.categories.b.subtitle') }} />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
            {categoryBHotels.map((hotel) => (
              <HotelCard key={hotel.id} hotel={hotel} t={t} language={language} />
            ))}
          </div>
        </div>

        {/* Bouton Voir plus */}
        {!showMoreHotels && (
          <div className="flex justify-center mb-16">
            <button
              onClick={() => setShowMoreHotels(true)}
              className="bg-slate-900 hover:bg-[#007D3E] text-white px-10 py-4 rounded-2xl font-black text-lg transition-all shadow-xl hover:scale-105 flex items-center gap-3"
            >
              <span>{t('logistics.seeMoreHotels')}</span>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7"></path>
              </svg>
            </button>
          </div>
        )}

        {/* Section Catégories C et D (conditionnelle) */}
        {showMoreHotels && (
          <>
            {/* Section Catégorie C */}
            <div className="mb-16">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-12 bg-amber-600 text-white rounded-2xl flex items-center justify-center font-black text-lg">
                  C
                </div>
                <div>
                  <p className="text-xl font-black text-slate-900 leading-tight" dangerouslySetInnerHTML={{ __html: t('logistics.categories.c.subtitle') }} />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                {categoryCHotels.map((hotel) => (
                  <HotelCard key={hotel.id} hotel={hotel} t={t} language={language} />
                ))}
              </div>
            </div>

            {/* Section Catégorie D */}
            <div className="mb-16">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-12 bg-emerald-600 text-white rounded-2xl flex items-center justify-center font-black text-lg">
                  D
                </div>
                <div>
                  <p className="text-xl font-black text-slate-900 leading-tight" dangerouslySetInnerHTML={{ __html: t('logistics.categories.d.subtitle') }} />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                {categoryDHotels.map((hotel) => (
                  <HotelCard key={hotel.id} hotel={hotel} t={t} language={language} />
                ))}
              </div>
            </div>

            {/* Bouton Voir moins */}
            <div className="flex justify-center mb-16">
              <button
                onClick={() => setShowMoreHotels(false)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-900 px-10 py-4 rounded-2xl font-black text-lg transition-all shadow-lg hover:scale-105 flex items-center gap-3"
              >
                <svg className="w-5 h-5 rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7"></path>
                </svg>
                <span>{t('logistics.seeLessHotels')}</span>
              </button>
            </div>
          </>
        )}

        <div className="mb-16 p-8 bg-amber-50 rounded-3xl border border-amber-200 text-slate-700 italic text-sm">
          <p className="font-bold mb-2">{t('logistics.importantNote')}</p>
          <p dangerouslySetInnerHTML={{ __html: t('logistics.noteContent') }} />
        </div>

        <div className="mt-20 p-12 bg-slate-900 rounded-[3rem] text-white relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#007D3E]/20 blur-[100px] rounded-full translate-x-32 -translate-y-32"></div>
          <div className="relative z-10 flex flex-col lg:flex-row items-center gap-12 text-center lg:text-left">
            <div className="w-24 h-24 bg-white/10 rounded-3xl flex items-center justify-center shrink-0">
              <svg className="w-12 h-12 text-[#FFD200]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path>
              </svg>
            </div>
            <div className="flex-grow">
              <h4 className="text-3xl font-black mb-3">{t('logistics.helpTitle')}</h4>
              <p className="text-slate-400 text-lg">{t('logistics.helpDescription')}</p>
            </div>
            <a 
              href="https://wa.me/242050317145?text=Bonjour%20je%20souhaite%20avoir%20des%20informations%20sur%20la%20logistique%20du%20CONAT%202026" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-block bg-[#007D3E] hover:bg-emerald-500 text-white px-10 py-5 rounded-2xl font-black text-lg transition-all shadow-2xl shadow-emerald-600/20 hover:scale-105"
            >
              {t('logistics.contactCommittee')}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

// Composant HotelCard avec affichage corrigé du montant en dollars
const HotelCard: React.FC<{ hotel: any; t: any; language: string }> = ({ hotel, t, language }) => {
  return (
    <div className="group flex flex-col h-full bg-white rounded-[2.5rem] overflow-hidden border border-slate-100 transition-all hover:shadow-2xl hover:-translate-y-2">
      <div className="relative h-72 overflow-hidden">
        <img 
          src={hotel.image.startsWith('http') ? hotel.image : `/${hotel.image}`} 
          alt={hotel.name} 
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent"></div>
        {hotel.recommended && (
          <div className="absolute top-6 right-6 bg-[#FFD200] text-blue-950 text-[10px] font-black uppercase px-4 py-1.5 rounded-full shadow-xl">
            {t('logistics.committeeChoice')}
          </div>
        )}
        <div className="absolute bottom-6 left-6 flex gap-1">
          {[...Array(hotel.stars)].map((_, i) => (
            <svg key={i} className="w-4 h-4 text-[#FFD200] fill-current" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path>
            </svg>
          ))}
        </div>
      </div>
      <div className="p-10 flex flex-col flex-grow">
        <h3 className="text-2xl font-black text-slate-900 mb-4 group-hover:text-[#007D3E] transition-colors">
          {hotel.name}
        </h3>
        <p className="text-slate-500 text-sm leading-relaxed mb-8 flex-grow">
          {t(`hotelDescriptions.${hotel.id}`)}
        </p>
        
        <div className="flex items-center justify-between pt-8 border-t border-slate-100">
          <div>
            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">
              {t('logistics.nightFrom')}
            </p>
            <p className="text-2xl font-black text-slate-900 scale-110 origin-left">{hotel.priceFCFA.toLocaleString()} FCFA</p>
            <p className="text-base font-black text-[#007D3E] mt-1">
              {language === 'fr' ? 'environ' : 'about'} {hotel.priceUSD}$ US
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            {hotel.website && (
              <button 
                className="bg-slate-900 hover:bg-[#007D3E] text-white p-4 rounded-2xl transition-all group/book"
                onClick={() => window.open(hotel.website, '_blank')}
                title={t('logistics.bookNow')}
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
                <span className="sr-only">{t('logistics.bookNow')}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LogisticsHub;