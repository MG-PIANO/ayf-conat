import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';

const VisaPortal: React.FC = () => {
  const { t } = useLanguage();

  return (
    <section id="visas" className="py-24 bg-slate-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-black mb-4">{t('visas.title')}</h2>
          <p className="text-slate-400 text-lg">{t('visas.description')}</p>
        </div>

        <div className="grid lg:grid-cols-4 gap-6">
          {/* Exemptés */}
          <div className="bg-white/5 border border-white/10 p-6 rounded-[2rem] hover:bg-white/10 transition-colors">
            <div className="w-10 h-10 bg-[#007D3E]/20 text-[#007D3E] rounded-xl flex items-center justify-center mb-6">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
            </div>
            <h3 className="text-lg font-black mb-3">{t('visas.exempted.title')}</h3>
            <p 
              className="text-slate-400 text-xs leading-relaxed mb-6"
              dangerouslySetInnerHTML={{ __html: t('visas.exempted.description') }}
            />
            <div className="text-[10px] font-bold text-[#007D3E] bg-[#007D3E]/10 p-2 rounded-lg border border-[#007D3E]/20 text-center uppercase">
              {t('visas.exempted.tag')}
            </div>
          </div>

          {/* Avec Ambassade */}
          <div className="bg-white/5 border border-white/10 p-6 rounded-[2rem] hover:bg-white/10 transition-colors">
            <div className="w-10 h-10 bg-blue-500/20 text-blue-400 rounded-xl flex items-center justify-center mb-6">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9"></path>
              </svg>
            </div>
            <h3 className="text-lg font-black mb-3">{t('visas.withEmbassy.title')}</h3>
            <p 
              className="text-slate-400 text-xs leading-relaxed mb-6"
              dangerouslySetInnerHTML={{ __html: t('visas.withEmbassy.description') }}
            />
            <div className="text-[10px] font-bold text-blue-400 bg-blue-400/10 p-2 rounded-lg border border-blue-400/20 text-center uppercase">
              {t('visas.withEmbassy.tag')}
            </div>
          </div>

          {/* Sans Ambassade */}
          <div className="bg-white/5 border border-white/10 p-6 rounded-[2rem] hover:bg-white/10 transition-colors">
            <div className="w-10 h-10 bg-[#FFD200]/20 text-[#FFD200] rounded-xl flex items-center justify-center mb-6">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A10.003 10.003 0 0012 3c1.708 0 3.3.423 4.694 1.171l.3.16a10 10 0 014.212 7.962v1c0 .24-.019.475-.055.704"></path>
              </svg>
            </div>
            <h3 className="text-lg font-black mb-3">{t('visas.withoutEmbassy.title')}</h3>
            <p 
              className="text-slate-400 text-xs leading-relaxed mb-6"
              dangerouslySetInnerHTML={{ __html: t('visas.withoutEmbassy.description') }}
            />
            <div className="text-[10px] font-bold text-[#FFD200] bg-[#FFD200]/10 p-2 rounded-lg border border-[#FFD200]/20 text-center uppercase">
              {t('visas.withoutEmbassy.tag')}
            </div>
          </div>

          {/* Santé */}
          <div className="bg-white/5 border border-white/10 p-6 rounded-[2rem] hover:bg-white/10 transition-colors">
            <div className="w-10 h-10 bg-slate-400/20 text-slate-300 rounded-xl flex items-center justify-center mb-6">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a2 2 0 00-1.96 1.414l-.723 2.17a2 2 0 01-2.665 1.244l-2.17-.723a2 2 0 01-1.244-2.665l.723-2.17a2 2 0 00-1.414-1.96l-2.387-.477a2 2 0 00-1.022-.547M15 15l-1.5-1.5M10 10L8.5 8.5M5 5l-1.5-1.5"></path>
              </svg>
            </div>
            <h3 className="text-lg font-black mb-3">{t('visas.health.title')}</h3>
            <p 
              className="text-slate-400 text-xs leading-relaxed mb-6"
              dangerouslySetInnerHTML={{ __html: t('visas.health.description') }}
            />
            <div className="text-[10px] font-bold text-slate-300 bg-white/5 p-2 rounded-lg border border-white/10 text-center uppercase">
              {t('visas.health.tag')}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default VisaPortal;