import React, { useState, useEffect } from 'react';
import { LanguageProvider } from './contexts/LanguageContext';
import { AdminProvider } from './contexts/AdminContext';
import Header from './components/Header';
import Hero from './components/Hero';
import Vision from './components/Vision';
import Program from './components/Program';
import LogisticsHub from './components/LogisticsHub';
import VisaPortal from './components/VisaPortal';
import RegistrationForm from './components/RegistrationForm';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard, { hideHeader } from './pages/AdminDashboard'; // ← Import avec hideHeader
import LogistiqueLogin from './pages/LogistiqueLogin';
import LogistiqueDashboard from './pages/LogistiqueDashboard';
import TransferDashboard, { hideHeader as hideHeaderTransfer } from './pages/TransferDashboard';
import Footer from './components/Footer';
import ErrorDisplay from './components/ErrorDisplay';
import WhatsAppContact from './components/WhatsAppContact';

const AppContent: React.FC = () => {
  const [currentView, setCurrentView] = useState<'home' | 'formulaire' | 'error' | 'admin-login' | 'admin-dashboard' | 'logistique-login' | 'logistique-dashboard' | 'transfer-dashboard'>('home');

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      console.log('Hash changed:', hash);
      
      if (hash === '#formulaire') {
        setCurrentView('formulaire');
      } else if (hash === '#admin') {
        setCurrentView('admin-login');
      } else if (hash === '#admin-dashboard') {
        setCurrentView('admin-dashboard');
      } else if (hash === '#logistique-admin') {
        setCurrentView('logistique-login');
      } else if (hash === '#logistique-dashboard') {
        setCurrentView('logistique-dashboard');
      } else if (hash === '#transfer-dashboard') {
        setCurrentView('transfer-dashboard');
      } else if (hash === '#error') {
        setCurrentView('error');
      } else if (['#vision', '#programme', '#logistique', '#visas', ''].includes(hash)) {
        setCurrentView('home');
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    
    // Auto-detect payment return or test mode
    const hash = window.location.hash;
    const urlParams = new URLSearchParams(window.location.search);
    const isTestMode = urlParams.get('test') === 'admin';
    const isPaymentReturn = urlParams.get('status') || urlParams.get('transid') || urlParams.get('transID');

    if (isPaymentReturn || isTestMode) {
      if (hash === '#formulaire' || isPaymentReturn) {
        setCurrentView('formulaire');
      } else {
        handleHashChange();
      }
    } else if (hash === '#formulaire') {
      // Bloquer l'accès au formulaire si pas en mode test
      setCurrentView('home');
      window.location.hash = '';
    } else {
      handleHashChange();
    }

    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateTo = (view: 'home' | 'formulaire' | 'error' | 'admin-login' | 'admin-dashboard' | 'logistique-login' | 'logistique-dashboard' | 'transfer-dashboard', hash?: string) => {
    console.log('Navigation vers:', view);
    
    if (hash !== undefined) {
      window.location.hash = hash;
    } else {
      switch (view) {
        case 'formulaire':
          window.location.hash = '#formulaire';
          break;
        case 'admin-login':
          window.location.hash = '#admin';
          break;
        case 'admin-dashboard':
          window.location.hash = '#admin-dashboard';
          break;
        case 'logistique-login':
          window.location.hash = '#logistique-admin';
          break;
        case 'logistique-dashboard':
          window.location.hash = '#logistique-dashboard';
          break;
        case 'transfer-dashboard':
          window.location.hash = '#transfer-dashboard';
          break;
        case 'error':
          window.location.hash = '#error';
          break;
        default:
          window.location.hash = '';
      }
    }
    
    if (view === 'admin-login') {
      setCurrentView('admin-login');
    } else if (view === 'admin-dashboard') {
      setCurrentView('admin-dashboard');
    } else if (view === 'logistique-login') {
      setCurrentView('logistique-login');
    } else if (view === 'logistique-dashboard') {
      setCurrentView('logistique-dashboard');
    } else if (view === 'transfer-dashboard') {
      setCurrentView('transfer-dashboard');
    } else {
      setCurrentView(view as any);
    }
  };

  // Déterminer si le header doit être affiché
  const shouldShowHeader = currentView !== 'admin-dashboard' && currentView !== 'logistique-dashboard' && currentView !== 'transfer-dashboard';

  return (
    <div className="min-h-screen flex flex-col bg-[#0A192F]">
      {/* Header conditionnel */}
      {shouldShowHeader && (
        <Header 
          onNavigate={(hash) => navigateTo('home', hash)} 
          onDashboard={() => navigateTo('formulaire')}
          onAdmin={() => navigateTo('admin-login')}
        />
      )}
      
      <main className="flex-grow">
        {currentView === 'home' && (
          <>
            <Hero onJoin={() => navigateTo('formulaire')} />
            <Vision />
            <Program />
            <LogisticsHub />
            <VisaPortal />
          </>
        )}

        {currentView === 'formulaire' && (
          <div className="pt-10 pb-20 bg-[#0A192F] min-h-screen">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <button 
                onClick={() => navigateTo('home')}
                className="mb-8 flex items-center gap-2 text-slate-400 hover:text-white transition-colors font-bold group"
              >
                <svg className="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path>
                </svg>
                RETOUR À L'ACCUEIL
              </button>
              <RegistrationForm />
            </div>
          </div>
        )}

        {currentView === 'admin-login' && (
          <div className="min-h-screen bg-[#0A192F]">
            <AdminLogin />
          </div>
        )}

        {currentView === 'admin-dashboard' && (
          <div className="min-h-screen bg-[#0A192F]">
            <AdminDashboard />
          </div>
        )}

        {currentView === 'logistique-login' && (
          <div className="min-h-screen bg-[#0A192F]">
            <LogistiqueLogin onNavigate={(hash) => navigateTo('home', hash)} />
          </div>
        )}

        {currentView === 'logistique-dashboard' && (
          <div className="min-h-screen bg-[#0A192F]">
            <LogistiqueDashboard onNavigate={(hash) => navigateTo('home', hash)} />
          </div>
        )}

        {currentView === 'transfer-dashboard' && (
          <TransferDashboard />
        )}

        {currentView === 'error' && (
          <div className="bg-[#0A192F] min-h-[80vh] flex items-center justify-center pt-20">
            <ErrorDisplay onBack={() => navigateTo('home')} />
          </div>
        )}
      </main>

      {/* Bouton WhatsApp flottant (visible partout sauf admin) */}
      {shouldShowHeader && <WhatsAppContact />}

      <Footer />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <LanguageProvider>
      <AdminProvider>
        <AppContent />
      </AdminProvider>
    </LanguageProvider>
  );
};

export default App;