import React, { useState, useEffect } from 'react';
import { NAV_ITEMS } from '../constants';
import { useLanguage } from '../contexts/LanguageContext';
import { Menu, X } from 'lucide-react';

interface HeaderProps {
  onNavigate: (hash: string) => void;
  onDashboard: () => void;
  onAdmin: () => void;
}

const Header: React.FC<HeaderProps> = ({ onNavigate, onDashboard, onAdmin }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { toggleLanguage, t } = useLanguage();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Empêcher le scroll quand le menu mobile est ouvert
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMobileMenuOpen]);

  const getNavLabel = (href: string) => {
    const mapping: { [key: string]: string } = {
      '#vision': t('header.vision'),
      '#programme': t('header.program'),
      '#logistique': t('header.logistics'),
      '#visas': t('header.visas')
    };
    return mapping[href] || 'Link';
  };

  const handleNavClick = (href: string) => {
    onNavigate(href);
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
    setIsMobileMenuOpen(false);
  };

  return (
    <nav className={`fixed top-0 w-full z-50 transition-all duration-500 ${isScrolled ? 'bg-white shadow-2xl py-2' : 'bg-transparent py-5'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center">
          {/* Logo section - toujours visible */}
          <div className="flex items-center gap-2 sm:gap-4 cursor-pointer group" onClick={() => handleNavClick('')}>
            <img 
              src="/components/image/Logo.png" 
              alt="FGBMFI Logo" 
              className="h-8 sm:h-10 lg:h-14 object-contain transition-transform group-hover:scale-105" 
            />
            <div className={`h-6 sm:h-8 lg:h-10 w-px ${isScrolled ? 'bg-slate-200' : 'bg-white/20'}`}></div>
            <img 
              src="/components/image/AYF Logo.jpeg"  
              alt="AYF CONAT 2026 Logo" 
              className="h-8 sm:h-10 lg:h-14 object-contain transition-transform group-hover:scale-105" 
            />
            <div className={`h-6 sm:h-8 lg:h-10 w-px ${isScrolled ? 'bg-slate-200' : 'bg-white/20'}`}></div>
            <img 
              src="/components/image/CONAT Logo.jpeg"  
              alt="AYF CONAT 2026 Logo" 
              className="h-8 sm:h-10 lg:h-14 object-contain transition-transform group-hover:scale-105" 
            />
          </div>

          {/* Menu desktop - caché sur mobile/tablette */}
          <div className="hidden lg:flex items-center gap-6">
            {NAV_ITEMS.map((item) => (
              <a 
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(item.href);
                }}
                className={`text-[13px] font-black uppercase tracking-[0.15em] transition-all hover:-translate-y-0.5 ${
                  isScrolled ? 'text-[#007D3E] hover:text-[#E20613]' : 'text-white hover:text-[#FFD200]'
                }`}
              >
                {getNavLabel(item.href)}
              </a>
            ))}
            
            <button 
              onClick={() => window.dispatchEvent(new Event('open-whatsapp-contact'))}
              className={`text-[13px] font-black uppercase tracking-[0.15em] transition-all hover:-translate-y-0.5 ${
                isScrolled ? 'text-[#007D3E] hover:text-[#E20613]' : 'text-white hover:text-[#FFD200]'
              }`}
            >
              Contact
            </button>

            <button 
              onClick={toggleLanguage}
              className={`text-[11px] font-black px-4 py-2 rounded-full border transition-all ${
                isScrolled ? 'border-slate-200 text-slate-600 hover:bg-slate-50' : 'border-white/30 text-white hover:bg-white/10'
              }`}
            >
              {t('header.language')}
            </button>

            <button 
              onClick={onDashboard}
              className="bg-[#E20613] hover:bg-red-700 text-white px-8 py-3 rounded-full font-black text-sm transition-all transform hover:scale-105 shadow-lg shadow-red-600/20"
            >
              {t('header.register')}
            </button>
          </div>

          {/* Bouton hamburger pour mobile/tablette */}
          <div className="flex lg:hidden items-center gap-2">
            <button 
              onClick={onDashboard}
              className="bg-[#E20613] text-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-full font-black text-xs sm:text-sm transition-all hover:bg-red-700 shadow-lg shadow-red-600/20"
            >
              {t('header.register')}
            </button>
            
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className={`p-2 rounded-lg transition-all ${
                isScrolled 
                  ? 'text-[#007D3E] hover:bg-gray-100' 
                  : 'text-white hover:bg-white/10'
              }`}
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? (
                <X className="w-6 h-6 sm:w-7 sm:h-7" />
              ) : (
                <Menu className="w-6 h-6 sm:w-7 sm:h-7" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Menu mobile overlay */}
      <div
        className={`fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${
          isMobileMenuOpen ? 'opacity-100 visible' : 'opacity-0 invisible'
        }`}
        onClick={() => setIsMobileMenuOpen(false)}
      />

      {/* Panneau du menu mobile */}
      <div
        className={`fixed top-0 right-0 h-full w-full sm:w-96 bg-white shadow-2xl transform transition-transform duration-300 ease-in-out lg:hidden ${
          isMobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* En-tête du menu mobile */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <span className="font-black text-[#007D3E] text-lg">Menu</span>
            <button
              onClick={() => setIsMobileMenuOpen(false)}
              className="p-2 text-gray-600 hover:text-[#E20613] transition-colors"
              aria-label="Close menu"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Liens de navigation mobile */}
          <div className="flex-1 overflow-y-auto py-4">
            <div className="flex flex-col space-y-2 px-4">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(item.href);
                  }}
                  className="text-[#007D3E] hover:text-[#E20613] hover:bg-gray-50 px-4 py-3 rounded-lg font-black text-sm uppercase tracking-[0.1em] transition-all"
                >
                  {getNavLabel(item.href)}
                </a>
              ))}
              <button
                onClick={() => {
                  window.dispatchEvent(new Event('open-whatsapp-contact'));
                  setIsMobileMenuOpen(false);
                }}
                className="text-left text-[#007D3E] hover:text-[#E20613] hover:bg-gray-50 px-4 py-3 rounded-lg font-black text-sm uppercase tracking-[0.1em] transition-all"
              >
                Contact
              </button>
            </div>
          </div>

          {/* Footer du menu mobile - seulement le bouton langue */}
          <div className="border-t border-gray-200 p-4">
            <button
              onClick={() => {
                toggleLanguage();
                setIsMobileMenuOpen(false);
              }}
              className="w-full text-left px-4 py-3 text-gray-700 hover:text-[#007D3E] hover:bg-gray-50 rounded-lg font-medium transition-colors"
            >
              {t('header.language')}
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Header;