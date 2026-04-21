import React from 'react';
import { LOGOS } from '../constants';
import { useLanguage } from '../contexts/LanguageContext';

const Footer: React.FC = () => {
  const { t } = useLanguage();

  return (
    <footer className="bg-slate-950 text-white pt-20 pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-12 mb-20">
          <div className="col-span-1 lg:col-span-1">
            <div className="flex items-center gap-4 mb-8">
              <img src="/components/image/Logo.png" alt="FGBMFI" className="h-10 brightness-0 invert" />
            </div>
            <p className="text-white text-sm leading-relaxed mb-8">
              {t('footer.description')}
            </p>
            <div className="flex gap-4">
              {['facebook', 'twitter', 'instagram', 'linkedin'].map((social) => (
                <div key={social} className="w-10 h-10 bg-white/5 rounded-lg flex items-center justify-center hover:bg-blue-600 transition-colors cursor-pointer">
                  <span className="text-xs uppercase font-bold">{social[0]}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-lg font-black mb-8">{t('footer.navigation')}</h4>
            <ul className="space-y-4 text-white text-sm">
              <li><a href="#vision" className="hover:text-blue-400 transition-colors">{t('footer.visionLink')}</a></li>
              <li><a href="#programme" className="hover:text-blue-400 transition-colors">{t('footer.programLink')}</a></li>
              <li><a href="#logistique" className="hover:text-blue-400 transition-colors">{t('footer.logisticsLink')}</a></li>
              <li><a href="#visas" className="hover:text-blue-400 transition-colors">{t('footer.visasLink')}</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-lg font-black mb-8">{t('footer.contact')}</h4>
            <ul className="space-y-4 text-white text-sm">
              <li className="flex gap-3">
                <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path>
                </svg>
                contact@conat2026.cg
              </li>
              <li className="flex gap-3">
                <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path>
                </svg>
                +242 06 604 09 00
              </li>
              <li className="flex gap-3">
                <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path>
                </svg>
                Palais des Congrès, Brazzaville
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-lg font-black mb-8">{t('footer.newsletter')}</h4>
            <p className="text-white text-sm mb-6">{t('footer.newsletterText')}</p>
            <div className="relative">
              <input type="email" placeholder="Votre email..." className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-sm text-white focus:ring-2 focus:ring-blue-600 outline-none" />
              <button className="absolute right-2 top-2 bottom-2 bg-blue-600 px-4 rounded-lg">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path>
                </svg>
              </button>
            </div>
          </div>
        </div>

        <div className="pt-10 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-4">
            <img src="/components/image/AYF Logo.jpeg" alt="AYF" className="h-8 grayscale opacity-50" />
            <p className="text-xs font-bold text-white uppercase tracking-widest">
              {t('footer.copyright')}
            </p>
          </div>
          <div className="flex gap-8 text-xs font-bold text-white uppercase tracking-widest">
            <a href="#" className="hover:text-white transition-colors">{t('footer.privacy')}</a>
            <a href="#" className="hover:text-white transition-colors">{t('footer.legal')}</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;