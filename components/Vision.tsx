import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';

const Vision: React.FC = () => {
  const { t } = useLanguage();

  return (
    <section id="vision" className="py-12 sm:py-16 md:py-20 lg:py-24 bg-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:grid lg:grid-cols-2 gap-8 md:gap-12 lg:gap-16 items-center">
          {/* Colonne image */}
          <div className="order-2 lg:order-1 w-full">
            <div className="relative rounded-3xl sm:rounded-4xl md:rounded-5xl overflow-hidden shadow-xl md:shadow-2xl">
              <img 
                src="/components/image/PN.jpeg" 
                alt="Leadership" 
                className="w-full h-auto max-h-[500px] sm:max-h-[600px] md:max-h-[700px] lg:max-h-[800px] object-contain bg-slate-50"
              />
            </div>
          </div>

          {/* Colonne texte */}
          <div className="order-1 lg:order-2">
            <span className="text-xs sm:text-sm md:text-base text-[#E20613] font-black tracking-widest uppercase mb-2 sm:mb-3 md:mb-4 block">
              {t('vision.tagline')}
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-slate-900 mb-4 sm:mb-6 md:mb-8 leading-tight">
              {t('vision.title')}<br className="hidden sm:block"/>
              <span className="text-[#E20613]">{t('vision.titleSynergy')}</span>
              {t('vision.titleAnd')}
              <span className="text-[#007D3E]">{t('vision.titleTransmission')}</span>
            </h2>
            
            <div className="space-y-4 sm:space-y-5 md:space-y-6 text-sm sm:text-base md:text-lg text-slate-600 leading-relaxed">
              {/* Cartes des organisations */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 md:gap-5 lg:gap-6 mt-4 sm:mt-6 md:mt-8">
                <div className="p-4 sm:p-5 md:p-6 rounded-xl sm:rounded-2xl bg-slate-50 border-l-4 border-[#E20613]">
                  <h4 className="font-black text-slate-900 uppercase text-xs sm:text-sm mb-1 sm:mb-2">
                    {t('vision.ayf.title')}
                  </h4>
                  <p className="text-xs sm:text-sm">{t('vision.ayf.description')}</p>
                </div>
                
                <div className="p-4 sm:p-5 md:p-6 rounded-xl sm:rounded-2xl bg-slate-50 border-l-4 border-[#007D3E]">
                  <h4 className="font-black text-slate-900 uppercase text-xs sm:text-sm mb-1 sm:mb-2">
                    {t('vision.conat.title')}
                  </h4>
                  <p className="text-xs sm:text-sm">{t('vision.conat.description')}</p>
                </div>
              </div>

              {/* Statistiques */}
              <div className="pt-4 sm:pt-6 md:pt-8 flex flex-wrap gap-4 sm:gap-6 md:gap-8">
                <div className="flex flex-col min-w-[80px] sm:min-w-[100px]">
                  <span className="text-2xl sm:text-3xl md:text-4xl font-black text-blue-900">2026</span>
                  <span className="text-[10px] sm:text-xs text-slate-500 font-bold uppercase tracking-wider">
                    {t('vision.year')}
                  </span>
                </div>
                <div className="flex flex-col min-w-[80px] sm:min-w-[100px]">
                  <span className="text-2xl sm:text-3xl md:text-4xl font-black text-[#FFD200]">2000+</span>
                  <span className="text-[10px] sm:text-xs text-slate-500 font-bold uppercase tracking-wider">
                    {t('vision.delegates')}
                  </span>
                </div>
                <div className="flex flex-col min-w-[80px] sm:min-w-[100px]">
                  <span className="text-2xl sm:text-3xl md:text-4xl font-black text-[#007D3E]">10+</span>
                  <span className="text-[10px] sm:text-xs text-slate-500 font-bold uppercase tracking-wider">
                    {t('vision.nations')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Vision;