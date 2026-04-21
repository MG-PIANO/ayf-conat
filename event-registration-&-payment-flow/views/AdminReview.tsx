
import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PaymentStatus, PaymentMethod } from '../types';

const AdminReview: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  // Mock data for the review page
  const payment = {
    id: '#REG-88291',
    name: 'John Doe',
    email: 'john.doe@example.com',
    amount: 500.00,
    date: '24 Oct 2023',
    method: PaymentMethod.TRANSFER,
    status: PaymentStatus.UNDER_REVIEW,
    reference: 'TXN-4920492',
    note: "Paiement effectué ce matin pour l'inscription Early Bird. Merci de confirmer la réception."
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-slate-50 dark:bg-background-dark flex flex-col">
      <nav className="sticky top-0 z-50 bg-white/80 dark:bg-background-dark/80 backdrop-blur-md border-b border-slate-100 dark:border-slate-800 px-4 py-3 flex items-center justify-between">
        <button onClick={() => navigate('/admin')} className="p-2 -ml-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full">
          <span className="material-symbols-rounded">arrow_back_ios</span>
        </button>
        <h1 className="text-lg font-semibold tracking-tight">Vérification Paiement</h1>
        <button className="p-2 -mr-2 text-slate-600 dark:text-slate-400">
          <span className="material-symbols-rounded">more_horiz</span>
        </button>
      </nav>

      <main className="flex-1 px-4 py-6 space-y-6 overflow-y-auto pb-48">
        <div className="flex justify-center">
          <span className="px-4 py-1.5 bg-yellow-500/10 text-yellow-500 text-xs font-bold uppercase tracking-wider rounded-full border border-yellow-500/20">
            {payment.status}
          </span>
        </div>

        <section className="space-y-4">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center text-2xl font-bold text-white shadow-lg">
              {payment.name.split(' ').map(n => n[0]).join('')}
            </div>
            <div>
              <h2 className="text-xl font-bold">{payment.name}</h2>
              <p className="text-slate-500 dark:text-slate-400 text-sm">{payment.email}</p>
              <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">ID: {payment.id}</p>
            </div>
          </div>
        </section>

        <section className="bg-white dark:bg-card-dark rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-800/50">
          <div className="grid grid-cols-2 gap-y-6 gap-x-4">
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Montant</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">
                {payment.amount.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}
              </p>
            </div>
            <div className="space-y-1 text-right">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Méthode</p>
              <div className="flex items-center justify-end space-x-1">
                <span className="material-symbols-rounded text-sm text-primary">account_balance</span>
                <p className="text-lg font-semibold">{payment.method}</p>
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Date Envoi</p>
              <p className="text-sm font-medium">{payment.date}</p>
            </div>
            <div className="space-y-1 text-right">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Référence</p>
              <p className="text-sm font-medium">{payment.reference}</p>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest px-1">Preuve de paiement</h3>
            <button className="flex items-center space-x-1 text-primary text-sm font-semibold">
              <span className="material-symbols-rounded text-lg">download</span>
              <span>Télécharger</span>
            </button>
          </div>
          <div className="relative group">
            <div className="w-full aspect-[3/4] rounded-3xl overflow-hidden border-2 border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 flex items-center justify-center">
              <img 
                alt="Preuve de paiement" 
                className="w-full h-full object-cover opacity-90 hover:opacity-100 transition-opacity"
                src="https://picsum.photos/id/20/600/800"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none"></div>
              <div className="absolute bottom-4 left-4 right-4 flex justify-between items-center text-white">
                <p className="text-xs font-medium">recu_paiement_john_doe.jpg</p>
                <span className="material-symbols-rounded">fullscreen</span>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-slate-100 dark:bg-slate-900/40 rounded-2xl p-4">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Note du participant</p>
          <p className="text-sm italic text-slate-600 dark:text-slate-300 leading-relaxed">
            "{payment.note}"
          </p>
        </section>
      </main>

      <footer className="fixed bottom-0 left-0 right-0 p-4 bg-white/90 dark:bg-background-dark/90 backdrop-blur-xl border-t border-slate-100 dark:border-slate-800 flex flex-col gap-3 max-w-md mx-auto z-50">
        <button className="w-full bg-secondary hover:bg-emerald-600 text-white font-bold py-4 rounded-2xl shadow-lg shadow-secondary/20 transition-all active:scale-[0.98] flex items-center justify-center space-x-2">
          <span className="material-symbols-rounded">check_circle</span>
          <span>Valider le Paiement</span>
        </button>
        <button className="w-full bg-transparent hover:bg-red-500/5 text-red-500 font-bold py-3 rounded-2xl border border-red-500/30 transition-all active:scale-[0.98] flex items-center justify-center space-x-2">
          <span className="material-symbols-rounded text-[20px]">block</span>
          <span>Rejeter le Paiement</span>
        </button>
        <div className="h-4"></div>
      </footer>
    </div>
  );
};

export default AdminReview;
