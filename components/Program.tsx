import React from 'react';
import { PILLARS } from '../constants';
import { useLanguage } from '../contexts/LanguageContext';

const Program: React.FC = () => {
  const { t } = useLanguage();

  return (
    <section id="programme" className="py-24 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <span className="text-red-600 font-black tracking-[0.3em] uppercase text-xs mb-4 block">
          {t('program.tagline')}
        </span>
        <h2 className="text-4xl md:text-6xl font-black mb-6 text-slate-900">
          {t('program.title')}
        </h2>
        <p className="text-slate-500 text-lg mb-20 max-w-2xl mx-auto">
          {t('program.description')}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {PILLARS.map((pillar) => (
            <div 
              key={pillar.id}
              className="group bg-white p-10 rounded-[3rem] shadow-sm hover:shadow-2xl hover:-translate-y-3 transition-all duration-500 border border-slate-100"
            >
              <div className={`w-20 h-20 ${pillar.color} rounded-3xl flex items-center justify-center mb-8 mx-auto text-white shadow-xl rotate-3 group-hover:rotate-0 transition-transform`}>
                <span className="font-black text-3xl">{t(`pillars.${pillar.id}.title`)[0]}</span>
              </div>
              <h3 className="text-xl font-black text-slate-900 mb-4 tracking-tight uppercase">
                {t(`pillars.${pillar.id}.title`)}
              </h3>
              <p className="text-slate-500 leading-relaxed text-sm font-medium">
                {t(`pillars.${pillar.id}.description`)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Program;