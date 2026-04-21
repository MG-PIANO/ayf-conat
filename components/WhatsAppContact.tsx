import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';

const WhatsAppContact: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { language } = useLanguage();

  useEffect(() => {
    const handleOpenContact = () => setIsOpen(true);
    window.addEventListener('open-whatsapp-contact', handleOpenContact);
    return () => window.removeEventListener('open-whatsapp-contact', handleOpenContact);
  }, []);

  // Numéros WhatsApp selon le service
  const contacts = {
    info: {
      fr: '242064456063',
      en: '242066886579',
    },
    logistics: '242050317145',
    registration: '242066040900',
  };

  const getWhatsAppUrl = (number: string, message: string) => {
    return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  };

  const options = [
    {
      id: 'info',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      label: language === 'fr' ? 'Informations Générales' : 'General Information',
      description: language === 'fr' ? 'Appuyez ici pour toute autre question' : 'Tap here for general questions',
      number: language === 'fr' ? contacts.info.fr : contacts.info.en,
      message: language === 'fr'
        ? 'Bonjour, j\'aimerais avoir des informations sur le AYF & CONAT  2026.'
        : 'Hello, I would like to get information about  AYF & CONAT 2026.',
      color: 'from-blue-500 to-indigo-600',
      borderColor: 'border-blue-500/30',
      bgColor: 'bg-blue-500/10',
      textColor: 'text-blue-400',
    },
    {
      id: 'logistics',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      ),
      label: language === 'fr' ? 'Réservation Hôtels' : 'Hotel Booking',
      description: language === 'fr' ? 'Appuyez ici pour les hôtels ou le transport' : 'Tap here for hotels or transport',
      number: contacts.logistics,
      message: language === 'fr'
        ? 'Bonjour, j\'ai besoin d\'informations sur la logistique (hôtel, transport) pour l\' AYF & CONAT 2026.'
        : 'Hello, I need information about logistics (hotel, transport) for  AYF & CONAT 2026.',
      color: 'from-amber-500 to-orange-600',
      borderColor: 'border-amber-500/30',
      bgColor: 'bg-amber-500/10',
      textColor: 'text-amber-400',
    },
    {
      id: 'registration',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      label: language === 'fr' ? 'Aide Technique' : 'Technical Support',
      description: language === 'fr' ? 'Appuyez ici si vous avez un problème pour payer' : 'Tap here if you have payment issues',
      number: contacts.registration,
      message: language === 'fr'
        ? 'Bonjour, j\'ai besoin d\'assistance pour mon inscription au  AYF & CONAT 2026.'
        : 'Hello, I need help with my registration for  AYF & CONAT 2026.',
      color: 'from-emerald-500 to-teal-600',
      borderColor: 'border-emerald-500/30',
      bgColor: 'bg-emerald-500/10',
      textColor: 'text-emerald-400',
    },
  ];

  return (
    <>
      {/* Overlay sombre quand le menu est ouvert */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-sm z-[998] transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Panneau des options */}
      <div
        className={`fixed bottom-24 right-4 sm:right-6 z-[999] transition-all duration-300 ease-out ${isOpen
          ? 'opacity-100 translate-y-0 scale-100'
          : 'opacity-0 translate-y-4 scale-95 pointer-events-none'
          }`}
      >
        <div className="bg-slate-900/95 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl shadow-black/40 p-4 w-[320px] sm:w-[360px]">
          {/* En-tête */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/30">
                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 448 512">
                  <path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.7 17.7 69.3 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.1 0-65.6-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-5.5-2.8-23.2-8.5-44.2-27.1-16.4-14.6-27.4-32.6-30.6-38.2-3.2-5.6-.3-8.6 2.5-11.3 2.5-2.5 5.6-6.5 8.3-9.7 2.8-3.2 3.7-5.5 5.5-9.3 1.9-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 13.2 5.8 23.5 9.2 31.6 11.8 13.3 4.2 25.4 3.6 35 2.2 10.7-1.5 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z" />
                </svg>
              </div>
              <div>
                <h3 className="text-white font-black text-sm">
                  {language === 'fr' ? 'Nous Contacter' : 'Contact Us'}
                </h3>
                <p className="text-slate-400 text-[11px] mt-0.5">
                  {language === 'fr' ? '👇 Appuyez sur un service ci-dessous' : '👇 Tap a service below'}
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-all"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Options */}
          <div className="space-y-2">
            {options.map((option, index) => (
              <a
                key={option.id}
                href={getWhatsAppUrl(option.number, option.message)}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center gap-3 p-3 rounded-xl ${option.bgColor} border ${option.borderColor} hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 group`}
                style={{ animationDelay: `${index * 80}ms` }}
                onClick={() => setIsOpen(false)}
              >
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${option.color} flex items-center justify-center text-white shrink-0 shadow-lg group-hover:shadow-xl transition-shadow`}>
                  {option.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white font-bold text-sm leading-tight">{option.label}</p>
                  <p className="text-slate-400 text-[11px] mt-0.5">{option.description}</p>
                </div>
                <svg className={`w-4 h-4 ${option.textColor} shrink-0 group-hover:translate-x-0.5 transition-transform`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                </svg>
              </a>
            ))}
          </div>

          {/* Info sur le numéro Info/langue */}
          <p className="text-slate-500 text-[10px] text-center mt-3 px-2">
            {language === 'fr'
              ? '💡 Le service Informations vous redirige vers un agent francophone'
              : '💡 The Information service redirects you to an English-speaking agent'}
          </p>
        </div>
      </div>

      {/* Bouton WhatsApp flottant */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-6 right-4 sm:right-6 z-[999] w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 ${isOpen
          ? 'bg-slate-700 rotate-90 shadow-slate-700/40'
          : 'bg-emerald-500 shadow-emerald-500/40 animate-bounce'
          }`}
        style={{ animationDuration: '3s' }}
        aria-label="Contact WhatsApp"
      >
        {isOpen ? (
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 448 512">
            <path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.7 17.7 69.3 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.1 0-65.6-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-5.5-2.8-23.2-8.5-44.2-27.1-16.4-14.6-27.4-32.6-30.6-38.2-3.2-5.6-.3-8.6 2.5-11.3 2.5-2.5 5.6-6.5 8.3-9.7 2.8-3.2 3.7-5.5 5.5-9.3 1.9-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 13.2 5.8 23.5 9.2 31.6 11.8 13.3 4.2 25.4 3.6 35 2.2 10.7-1.5 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z" />
          </svg>
        )}
      </button>

      {/* Badge de notification */}
      {!isOpen && (
        <span className="fixed bottom-[72px] right-4 sm:right-6 z-[999] bg-red-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full animate-pulse pointer-events-none">
          3
        </span>
      )}
    </>
  );
};

export default WhatsAppContact;
