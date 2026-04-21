
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PaymentRecord, PaymentStatus, PaymentMethod } from '../types';

const MOCK_PAYMENTS: PaymentRecord[] = [
  { id: '1', name: 'Jean Dupont', email: 'jean.dupont@email.com', amount: 149.00, date: '12 Oct 2023', method: PaymentMethod.TRANSFER, status: PaymentStatus.PENDING },
  { id: '2', name: 'Marie Lefebvre', email: 'marie.l@email.com', amount: 299.00, date: '11 Oct 2023', method: PaymentMethod.TRANSFER, status: PaymentStatus.VALIDATED, avatar: 'https://picsum.photos/id/101/100/100' },
  { id: '3', name: 'Thomas Martin', email: 't.martin@email.com', amount: 45.00, date: '10 Oct 2023', method: PaymentMethod.TRANSFER, status: PaymentStatus.PENDING },
  { id: '4', name: 'Sophie Robert', email: 's.robert@email.com', amount: 199.00, date: '09 Oct 2023', method: PaymentMethod.PAYPAL, status: PaymentStatus.VALIDATED },
];

const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('Tous');

  const filteredPayments = MOCK_PAYMENTS.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = activeFilter === 'Tous' || 
                        (activeFilter === 'En attente' && p.status === PaymentStatus.PENDING) ||
                        (activeFilter === 'Validés' && p.status === PaymentStatus.VALIDATED);
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="max-w-md mx-auto min-h-screen bg-slate-50 dark:bg-background-dark pb-24">
      <header className="px-5 pt-8 pb-4 sticky top-0 bg-slate-50/90 dark:bg-background-dark/90 backdrop-blur-md z-40">
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => navigate('/register')} className="p-2 -ml-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors">
            <span className="material-symbols-rounded">arrow_back_ios_new</span>
          </button>
          <h1 className="text-lg font-bold tracking-tight">Gestion des Paiements</h1>
          <button className="p-2 -mr-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors">
            <span className="material-symbols-rounded">notifications</span>
          </button>
        </div>

        <div className="relative group">
          <span className="material-symbols-rounded absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors">search</span>
          <input 
            type="text" 
            placeholder="Rechercher un participant..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white dark:bg-card-dark border-0 rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-primary text-sm transition-all outline-none shadow-sm"
          />
        </div>

        <div className="flex gap-2 mt-5 overflow-x-auto hide-scrollbar -mx-5 px-5 pb-2">
          {['Tous', 'En attente', 'Validés', 'Échoués'].map(f => (
            <button 
              key={f}
              onClick={() => setActiveFilter(f)}
              className={`whitespace-nowrap px-6 py-2.5 rounded-full text-sm font-semibold transition-all ${
                activeFilter === f 
                  ? 'bg-secondary text-white shadow-lg shadow-secondary/20' 
                  : 'bg-white dark:bg-card-dark text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </header>

      <main className="px-5 space-y-4">
        {filteredPayments.map(payment => (
          <div key={payment.id} className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-100 dark:border-slate-800/50 shadow-sm animate-in fade-in slide-in-from-bottom-2">
            <div className="flex items-start justify-between mb-4">
              <div className="flex gap-3">
                {payment.avatar ? (
                  <img src={payment.avatar} alt={payment.name} className="w-10 h-10 rounded-full object-cover" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                    {payment.name.split(' ').map(n => n[0]).join('')}
                  </div>
                )}
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white">{payment.name}</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{payment.method} • {payment.date}</p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-secondary font-bold">{payment.amount.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</div>
                <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider mt-1 ${
                  payment.status === PaymentStatus.VALIDATED ? 'bg-emerald-500/10 text-emerald-500' : 'bg-yellow-500/10 text-yellow-500'
                }`}>
                  {payment.status}
                </span>
              </div>
            </div>
            
            <div className={`grid gap-3 mt-4 ${payment.status === PaymentStatus.PENDING ? 'grid-cols-2' : 'grid-cols-1'}`}>
              <button 
                onClick={() => navigate(`/admin/review/${payment.id}`)}
                className="flex items-center justify-center gap-2 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm font-semibold hover:opacity-80 transition-opacity"
              >
                <span className="material-symbols-rounded text-lg">visibility</span>
                {payment.status === PaymentStatus.PENDING ? 'Voir' : 'Voir Détails'}
              </button>
              {payment.status === PaymentStatus.PENDING && (
                <button className="flex items-center justify-center gap-2 py-3 rounded-xl bg-secondary/10 text-secondary text-sm font-bold hover:bg-secondary/20 transition-all">
                  <span className="material-symbols-rounded text-lg">check_circle</span>
                  Valider
                </button>
              )}
            </div>
          </div>
        ))}
      </main>

      <button className="fixed bottom-24 right-6 w-14 h-14 bg-secondary text-white rounded-full shadow-2xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all z-40">
        <span className="material-symbols-rounded text-2xl">add</span>
      </button>

      <nav className="fixed bottom-0 left-0 right-0 h-20 bg-white/95 dark:bg-card-dark/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-8 flex items-center justify-between z-50">
        <button className="flex flex-col items-center gap-1 text-slate-400">
          <span className="material-symbols-rounded">dashboard</span>
          <span className="text-[10px] font-medium">Dashboard</span>
        </button>
        <button className="flex flex-col items-center gap-1 text-secondary">
          <span className="material-symbols-rounded">payments</span>
          <span className="text-[10px] font-bold">Paiements</span>
        </button>
        <button className="flex flex-col items-center gap-1 text-slate-400">
          <span className="material-symbols-rounded">group</span>
          <span className="text-[10px] font-medium">Membres</span>
        </button>
        <button className="flex flex-col items-center gap-1 text-slate-400">
          <span className="material-symbols-rounded">settings</span>
          <span className="text-[10px] font-medium">Config</span>
        </button>
      </nav>
    </div>
  );
};

export default AdminDashboard;
