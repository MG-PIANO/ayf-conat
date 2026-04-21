import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';

interface HeroProps {
  onJoin: () => void;
}

const Hero: React.FC<HeroProps> = ({ onJoin }) => {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, mins: 0, secs: 0 });
  const [imageLoaded, setImageLoaded] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    const target = new Date("October 28, 2026 09:00:00").getTime();
    const interval = setInterval(() => {
      const now = new Date().getTime();
      const distance = target - now;
      if (distance < 0) return;
      setTimeLeft({
        days: Math.floor(distance / (1000 * 60 * 60 * 24)),
        hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        mins: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
        secs: Math.floor((distance % (1000 * 60)) / 1000),
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const timeLabels = [
    { label: t('hero.days'), val: timeLeft.days },
    { label: t('hero.hours'), val: timeLeft.hours },
    { label: t('hero.mins'), val: timeLeft.mins },
    { label: t('hero.secs'), val: timeLeft.secs },
  ];

  const formatNumber = (num: number) => num.toString().padStart(2, '0');

  return (
    <section className="relative min-h-screen w-full flex items-center justify-center overflow-hidden">
      {/* Image de fond intelligente */}
      <div className="absolute inset-0 z-0">
  {/* Overlay */}
  <div className="absolute inset-0 bg-gradient-to-b from-[#0A192F]/80 via-[#0A192F]/60 to-[#0A192F] z-10"></div>
  
  {/* Image Desktop (paysage) */}
  <img 
    src="/components/image/accueil.jpeg"
    alt="Brazzaville Leadership"
    className="hidden md:block w-full h-full object-cover"
  />
  
  {/* Image Mobile (portrait) - version recadrée spécialement */}
  <img 
    src="/components/image/accueil.jpeg" 
    alt="Brazzaville Leadership"
    className="block md:hidden w-full h-full object-cover object-center"
  />
</div>

      {/* Reste du code identique... */}
      <div className="relative z-20 w-full px-4 sm:px-6 lg:px-8 py-12 md:py-16 lg:py-20">
        <div className="max-w-7xl mx-auto flex flex-col items-center text-center">
          
          {/* Badge événement */}
          <div className="inline-flex items-center gap-2 sm:gap-3 px-4 sm:px-6 py-1.5 sm:py-2 mb-4 sm:mb-6 rounded-full bg-white/5 border border-white/10 backdrop-blur-sm">
            <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-[#E20613] rounded-full animate-pulse"></span>
            <span className="text-[#FFD200] text-[10px] sm:text-[12px] font-black tracking-[0.2em] sm:tracking-[0.3em] uppercase">
              {t('hero.eventTag')}
            </span>
          </div>
          
          {/* Titre principal - Style "en étage" et centré */}
          <div className="flex flex-col items-center mb-8 sm:mb-10">
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-black text-white leading-tight px-2">
              <span className="block text-[#FFD200] mb-1">{t('hero.titleLine1')}</span>
              <span className="block mb-1">{t('hero.titleLine2')}</span>
              <span className="block text-[#007D3E] mb-4">{t('hero.titleLine3')}</span>
            </h1>
            
            <div className="w-24 h-1 bg-gradient-to-r from-[#E20613] via-[#FFD200] to-[#007D3E] mb-6"></div>
            
            <p className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold text-white mb-2">
              {t('hero.titleLine4')}
            </p>
            
            <p className="text-base sm:text-lg md:text-xl lg:text-2xl font-black text-[#FFD200] uppercase tracking-wider">
              {t('hero.titleHighlight')}
            </p>
          </div>
          
          {/* Cartes AYF et CONAT */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 md:gap-6 w-full max-w-4xl mb-8 sm:mb-10 md:mb-12 px-4">
            <div className="bg-white/5 backdrop-blur-md border border-white/10 p-4 sm:p-5 md:p-6 rounded-2xl sm:rounded-3xl text-left hover:bg-white/10 transition-all group">
              <div className="flex items-center gap-3 sm:gap-4 mb-2 sm:mb-3">
                <img 
                  src="/components/image/AYF Logo.jpeg" 
                  alt="AYF" 
                  className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl object-contain bg-white p-1"
                />
                <h3 className="text-base sm:text-lg md:text-xl font-black text-white uppercase tracking-tight">{t('hero.ayf.title')}</h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">{t('hero.ayf.description')}</p>
            </div>
            
            <div className="bg-white/5 backdrop-blur-md border border-white/10 p-4 sm:p-5 md:p-6 rounded-2xl sm:rounded-3xl text-left hover:bg-white/10 transition-all group">
              <div className="flex items-center gap-3 sm:gap-4 mb-2 sm:mb-3">
                <img 
                  src="/components/image/CONAT Logo.jpeg" 
                  alt="CONAT" 
                  className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl object-contain bg-white p-1"
                />
                <h3 className="text-base sm:text-lg md:text-xl font-black text-white uppercase tracking-tight">{t('hero.conat.title')}</h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">{t('hero.conat.description')}</p>
            </div>
          </div>

          {/* Boutons */}
          <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4 md:gap-6 mb-8 sm:mb-10 md:mb-12 w-full px-4">
            <button 
              onClick={onJoin}
              className="w-full sm:w-auto bg-[#007D3E] hover:bg-[#005a2d] text-white px-6 sm:px-8 md:px-10 py-3 sm:py-4 md:py-5 rounded-xl sm:rounded-2xl font-black text-sm sm:text-base md:text-lg transition-all transform hover:scale-105 shadow-2xl flex items-center justify-center gap-2 sm:gap-3"
            >
              {t('hero.registerButton')}
            </button>
            <button className="w-full sm:w-auto bg-white/5 hover:bg-white/10 backdrop-blur-xl text-white border border-white/20 px-6 sm:px-8 md:px-10 py-3 sm:py-4 md:py-5 rounded-xl sm:rounded-2xl font-black text-sm sm:text-base md:text-lg transition-all">
              {t('hero.agendaButton')}
            </button>
          </div>

          {/* Compteur */}
          <div className="flex flex-wrap justify-center items-center gap-4 sm:gap-6 md:gap-8 lg:gap-12 bg-black/30 backdrop-blur-sm p-4 sm:p-5 md:p-6 px-6 sm:px-8 md:px-10 rounded-2xl sm:rounded-3xl border border-white/10 mx-4">
            {timeLabels.map((item, i) => (
              <div key={i} className="flex flex-col items-center min-w-[50px] sm:min-w-[60px] md:min-w-[70px]">
                <span className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-white mb-1 tabular-nums">
                  {formatNumber(item.val)}
                </span>
                <span className="text-[8px] sm:text-[9px] md:text-[10px] uppercase font-black text-[#FFD200] tracking-[0.1em] sm:tracking-[0.15em] md:tracking-[0.2em]">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;