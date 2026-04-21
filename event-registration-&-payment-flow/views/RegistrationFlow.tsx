
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import StepIndicator from '../components/StepIndicator';
import FileUpload from '../components/FileUpload';
import { PaymentMethod, RegistrationState, ContributionType } from '../types';

const RegistrationFlow: React.FC = () => {
  const navigate = useNavigate();
  const [state, setState] = useState<RegistrationState>({
    step: 2,
    country: '',
    travelDoc: null,
    conciergeService: false,
    paymentMethod: null,
    paymentProof: null,
    contributionType: ContributionType.INDIVIDUAL,
  });

  const nextStep = () => {
    if (state.step < 4) setState(prev => ({ ...prev, step: prev.step + 1 }));
  };

  const prevStep = () => {
    if (state.step > 2) setState(prev => ({ ...prev, step: prev.step - 1 }));
  };

  const getAmount = () => {
    return state.contributionType === ContributionType.INDIVIDUAL ? "100 USD" : "5 000 USD";
  };

  const renderStep2 = () => (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="space-y-2">
        <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest px-1">Pays de Résidence</label>
        <div className="relative group">
          <select 
            value={state.country}
            onChange={(e) => setState(prev => ({ ...prev, country: e.target.value }))}
            className="w-full bg-white dark:bg-card-dark border-2 border-transparent focus:border-primary dark:border-slate-800 rounded-2xl py-4 px-5 text-sm appearance-none outline-none transition-all shadow-sm"
          >
            <option value="">Sélectionnez votre pays...</option>
            <option value="CG">Congo (Brazzaville)</option>
            <option value="FR">France</option>
            <option value="BE">Belgique</option>
            <option value="CH">Suisse</option>
            <option value="CA">Canada</option>
          </select>
          <span className="material-symbols-rounded absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">expand_more</span>
        </div>
      </div>

      <FileUpload 
        label="Document de Voyage"
        description="Veuillez télécharger une copie de votre passeport (page photo) pour la pré-approbation CID."
        onFileSelect={(file) => setState(prev => ({ ...prev, travelDoc: file }))}
        selectedFile={state.travelDoc}
      />

      <label className="flex items-center gap-4 p-5 bg-white dark:bg-card-dark rounded-2xl border border-transparent dark:border-slate-800 cursor-pointer transition-all active:scale-[0.98] group">
        <input 
          type="checkbox" 
          checked={state.conciergeService}
          onChange={(e) => setState(prev => ({ ...prev, conciergeService: e.target.checked }))}
          className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 border-0 text-primary focus:ring-primary/20 transition-all cursor-pointer"
        />
        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
          Je demande le service de <span className="font-bold text-slate-900 dark:text-white">Conciergerie Aéroport</span> à l'arrivée (Navette VIP).
        </span>
      </label>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <section className="space-y-4">
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 px-1 uppercase tracking-wider">Type d'Inscription</p>
        
        <div className="grid grid-cols-1 gap-3">
          {/* Option Individuelle */}
          <button 
            onClick={() => setState(prev => ({ ...prev, contributionType: ContributionType.INDIVIDUAL }))}
            className={`w-full text-left bg-white dark:bg-card-dark border-2 rounded-2xl p-5 flex items-center gap-4 transition-all active:scale-[0.98] shadow-sm ${state.contributionType === ContributionType.INDIVIDUAL ? 'border-primary ring-4 ring-primary/5' : 'border-transparent'}`}
          >
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${state.contributionType === ContributionType.INDIVIDUAL ? 'bg-primary text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
              <span className="material-symbols-rounded text-2xl">person</span>
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-slate-900 dark:text-white">Individuelle</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">100 USD par participant</p>
            </div>
            {state.contributionType === ContributionType.INDIVIDUAL && <span className="material-symbols-rounded text-primary">check_circle</span>}
          </button>

          {/* Option Nationale */}
          <button 
            onClick={() => setState(prev => ({ ...prev, contributionType: ContributionType.NATIONAL }))}
            className={`w-full text-left bg-white dark:bg-card-dark border-2 rounded-2xl p-5 flex items-center gap-4 transition-all active:scale-[0.98] shadow-sm ${state.contributionType === ContributionType.NATIONAL ? 'border-primary ring-4 ring-primary/5' : 'border-transparent'}`}
          >
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${state.contributionType === ContributionType.NATIONAL ? 'bg-primary text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
              <span className="material-symbols-rounded text-2xl">public</span>
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-slate-900 dark:text-white">Contribution Nationale</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">5 000 USD par nation</p>
            </div>
            {state.contributionType === ContributionType.NATIONAL && <span className="material-symbols-rounded text-primary">check_circle</span>}
          </button>
        </div>
      </section>

      <div className="bg-primary/10 dark:bg-primary/5 border border-primary/20 rounded-2xl p-6 relative overflow-hidden">
        <div className="relative z-10 flex justify-between items-center">
          <div>
            <p className="text-xs font-medium text-primary/80 dark:text-primary/70 uppercase tracking-wide">Montant Total</p>
            <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white mt-1">{getAmount()}</h2>
          </div>
          <div className="bg-primary text-white p-3 rounded-xl shadow-lg shadow-primary/20">
            <span className="material-symbols-rounded text-3xl">payments</span>
          </div>
        </div>
        <div className="absolute -right-8 -bottom-8 w-24 h-24 bg-primary/10 rounded-full blur-2xl"></div>
      </div>

      <section className="space-y-4">
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 px-1 uppercase tracking-wider">Méthode de Paiement</p>
        
        <button 
          onClick={() => setState(prev => ({ ...prev, paymentMethod: PaymentMethod.TRANSFER }))}
          className={`w-full text-left bg-white dark:bg-card-dark border-2 rounded-2xl p-5 flex items-center gap-4 transition-all active:scale-[0.98] shadow-sm ${state.paymentMethod === PaymentMethod.TRANSFER ? 'border-primary' : 'border-transparent'}`}
        >
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${state.paymentMethod === PaymentMethod.TRANSFER ? 'bg-primary/10 text-primary' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
            <span className="material-symbols-rounded text-2xl">account_balance</span>
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-slate-900 dark:text-white">Virement Bancaire</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Coord. BOA Pointe-Noire</p>
          </div>
          {state.paymentMethod === PaymentMethod.TRANSFER && <span className="material-symbols-rounded text-primary">check_circle</span>}
        </button>
      </section>
    </div>
  );

  const renderStep4 = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-white dark:bg-card-dark rounded-2xl p-5 shadow-sm border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-blue-600/10 flex items-center justify-center overflow-hidden">
                <img src="https://www.bankofafrica.ma/sites/default/files/logo_boa_0.png" alt="BOA" className="w-8 object-contain" onError={(e) => (e.currentTarget.style.display = 'none')} />
                <span className="material-symbols-rounded text-blue-600 text-xl">account_balance</span>
            </div>
            <div>
              <h2 className="font-bold text-slate-900 dark:text-white leading-none">Bank of Africa</h2>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-1">BMCE GROUP</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold text-primary uppercase">Montant</p>
            <p className="text-lg font-bold">{getAmount()}</p>
          </div>
        </div>
        
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Titulaire du compte</label>
            <div className="relative group">
              <input 
                className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-xs font-semibold dark:text-slate-300 focus:outline-none" 
                readOnly 
                value="COMMUNAUTE INTERNATIONALE DES HOMMES D'AFFAIRES"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">IBAN (Numéro de compte international)</label>
            <div className="relative group">
              <input 
                className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3.5 text-sm font-mono tracking-tight dark:text-slate-300 focus:outline-none" 
                readOnly 
                value="CG39 3001 2001 2500 0105 3000 755"
              />
              <button 
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-primary hover:bg-primary/10 rounded-lg"
                onClick={() => navigator.clipboard.writeText("CG39 3001 2001 2500 0105 3000 755")}
              >
                <span className="material-symbols-rounded text-lg">content_copy</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">BIC / SWIFT</label>
              <div className="relative group">
                <input 
                  className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-xs font-mono dark:text-slate-300 focus:outline-none" 
                  readOnly 
                  value="CRAGCGXCGXXX"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Domiciliation</label>
              <input 
                className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-[10px] font-semibold dark:text-slate-300 focus:outline-none" 
                readOnly 
                value="PN 00125-CENTRE D AFFAIRE"
              />
            </div>
          </div>
        </div>
        
        <div className="mt-6 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-900/30">
          <p className="text-[10px] text-blue-700 dark:text-blue-300 leading-relaxed italic">
            <strong>Note :</strong> Veuillez mentionner votre NOM COMPLET comme motif du virement pour faciliter la validation CID.
          </p>
        </div>
      </div>

      <FileUpload 
        label="Preuve de Paiement"
        description="Veuillez télécharger un reçu PDF ou une capture d'écran claire de votre virement."
        onFileSelect={(file) => setState(prev => ({ ...prev, paymentProof: file }))}
        selectedFile={state.paymentProof}
      />
    </div>
  );

  return (
    <div className="max-w-md mx-auto min-h-screen bg-slate-50 dark:bg-background-dark flex flex-col relative overflow-hidden">
      {/* Dynamic Header */}
      <header className="sticky top-0 z-50 px-6 pt-4 pb-4 bg-slate-50/80 dark:bg-background-dark/80 backdrop-blur-md">
        <div className="flex items-center gap-2 mb-6">
          <button 
            onClick={prevStep}
            className="flex items-center justify-center w-10 h-10 rounded-full bg-slate-200/50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 hover:bg-slate-200 transition-colors"
          >
            <span className="material-symbols-rounded">arrow_back_ios_new</span>
          </button>
          <span className="text-sm font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">Retour</span>
        </div>
        
        <StepIndicator 
          currentStep={state.step === 4 ? 3 : state.step === 2 ? 2 : 3} 
          totalSteps={3} 
          title={state.step === 2 ? "Détails du Voyage" : state.step === 3 ? "Choix & Paiement" : "Finalisation du Paiement"}
          completionPercentage={state.step === 2 ? 66 : state.step === 3 ? 85 : 100}
        />
      </header>

      {/* Main Content */}
      <main className="flex-1 px-6 pb-40 overflow-y-auto">
        {state.step === 2 && renderStep2()}
        {state.step === 3 && renderStep3()}
        {state.step === 4 && renderStep4()}
      </main>

      {/* Persistent Footer */}
      <footer className="fixed bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-slate-50 via-slate-50 dark:from-background-dark dark:via-background-dark to-transparent pt-12 z-50">
        <div className="flex gap-4 max-w-md mx-auto">
          <button 
            onClick={prevStep}
            className="flex-[0.4] py-4 rounded-xl font-bold text-slate-600 dark:text-slate-400 bg-slate-200 dark:bg-slate-800 transition-all active:scale-95 disabled:opacity-50"
            disabled={state.step === 2}
          >
            Précédent
          </button>
          <button 
            onClick={() => {
              if (state.step === 4) {
                 if (!state.paymentProof) {
                   alert("Veuillez joindre votre preuve de paiement.");
                   return;
                 }
                 navigate('/admin');
              }
              else nextStep();
            }}
            className="flex-1 py-4 rounded-xl font-bold text-white bg-secondary shadow-lg shadow-secondary/20 hover:shadow-secondary/40 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
          >
            <span>{state.step === 4 ? 'TERMINER' : 'Continuer'}</span>
            <span className="material-symbols-rounded text-lg">arrow_forward</span>
          </button>
        </div>
      </footer>
    </div>
  );
};

export default RegistrationFlow;
