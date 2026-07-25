import React, { useState, useEffect, useCallback } from 'react';
import { LayoutDashboard, ArrowRightLeft, BarChart3, Search, RefreshCw, ChevronLeft, Download, CheckCircle, XCircle, AlertCircle, Wifi, Database, Clock } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export const hideHeader = true;

const TransferDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('analytiques');
  const [admin, setAdmin] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterReseau, setFilterReseau] = useState<'TOUT' | 'MTN' | 'AIRTEL' | 'CB' | 'INCONNU'>('TOUT');
  const [apiStatus, setApiStatus] = useState<'checking' | 'ok' | 'error'>('checking');
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  useEffect(() => {
    const adminData = localStorage.getItem('admin');
    if (!adminData) {
      window.location.hash = '#admin';
      window.location.reload();
    } else {
      setAdmin(JSON.parse(adminData));
    }
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const url = window.location.hostname === 'localhost'
        ? 'http://localhost/conat_ayf/api/admin/transfers.php'
        : '/api/admin/transfers.php';
      const response = await fetch(url);
      const data = await response.json();
      if (data.success) {
        setStats(data.stats);
        setTransactions(data.transactions || []);
        setApiStatus('ok');
        setLastRefresh(new Date());
      } else {
        console.error('API error:', data.error);
        setApiStatus('error');
      }
    } catch (error) {
      console.error('Erreur chargement stats:', error);
      setApiStatus('error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStats(); }, []);

  const formatAmount = (amount: number, isEur = false) => new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: isEur ? 2 : 0,
    maximumFractionDigits: isEur ? 2 : 0
  }).format(amount);

  const donutData = stats ? [
    { name: 'Réussi', value: Number(stats.reussies), color: '#10b981' },
    { name: 'Échoué', value: Number(stats.echouees), color: '#ef4444' },
    { name: 'En attente', value: Number(stats.attente), color: '#f59e0b' },
  ] : [];

  const barData = stats ? [
    { name: 'MTN', Transactions: stats.reseaux?.MTN?.transactions || 0 },
    { name: 'AIRTEL', Transactions: stats.reseaux?.AIRTEL?.transactions || 0 },
    { name: 'CB', Transactions: stats.reseaux?.CB?.transactions || 0 },
  ] : [];

  const successRate = stats?.taux_reussite ?? 0;
  const averageAmount = stats?.montant_moyen ?? 0;

  const getStatutBadge = (statut: string) => {
    switch (statut) {
      case 'reussi':
      case 'paye':
      case 'valide':
        return <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 rounded-full text-xs font-bold">Réussi</span>;
      case 'en_attente':
        return <span className="px-3 py-1 bg-amber-500/20 text-amber-400 rounded-full text-xs font-bold">En attente</span>;
      case 'echoue':
      case 'failed':
        return <span className="px-3 py-1 bg-red-500/20 text-red-400 rounded-full text-xs font-bold">Échoué</span>;
      default:
        return <span className="px-3 py-1 bg-slate-500/20 text-slate-300 rounded-full text-xs font-bold">{statut}</span>;
    }
  };

  const filteredTransactions = transactions.filter(t => {
    // Filtre par réseau
    if (filterReseau !== 'TOUT' && t.reseau !== filterReseau) return false;
    
    // Filtre par recherche
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      (t.nom_client || '').toLowerCase().includes(s) ||
      (t.reference || '').toLowerCase().includes(s) ||
      (t.telephone || '').includes(s) ||
      (t.reseau || '').toLowerCase().includes(s)
    );
  });

  const filteredSuccess = filteredTransactions.filter(t => t.statut === 'reussi' || t.statut_paiement === 'paye' || t.statut === 'SUCCESS');
  
  const summaryXAF = {
    count: filteredSuccess.filter(t => t.reseau !== 'CB').length,
    gross: filteredSuccess.filter(t => t.reseau !== 'CB').reduce((s, t) => s + Number(t.montant || 0), 0),
    commission: filteredSuccess.filter(t => t.reseau !== 'CB').reduce((s, t) => s + Number(t.montant_commission || 0), 0),
    net: filteredSuccess.filter(t => t.reseau !== 'CB').reduce((s, t) => s + Number(t.montant_net || 0), 0),
  };
  const summaryEUR = {
    count: filteredSuccess.filter(t => t.reseau === 'CB').length,
    gross: filteredSuccess.filter(t => t.reseau === 'CB').reduce((s, t) => s + Number(t.montant || 0), 0),
    commission: filteredSuccess.filter(t => t.reseau === 'CB').reduce((s, t) => s + Number(t.montant_commission || 0), 0),
    net: filteredSuccess.filter(t => t.reseau === 'CB').reduce((s, t) => s + Number(t.montant_net || 0), 0),
  };

  return (
    <div className="min-h-screen bg-slate-900 border-t-8 border-emerald-500 flex font-sans">

      {/* Sidebar */}
      <div className="w-[260px] bg-slate-800 border-r border-white/5 hidden md:flex flex-col shadow-xl">
        <div className="p-6 border-b border-white/5 flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center shadow-lg">
            <span className="text-white font-black text-lg">AYF</span>
          </div>
          <div>
            <span className="font-black text-lg text-white tracking-tight uppercase">AYF CONAT</span>
            <span className="block text-[10px] text-emerald-400 font-bold tracking-widest uppercase mt-0.5">Transferts Bancaires</span>
          </div>
        </div>

        <div className="p-4 flex-1">
          <p className="text-[10px] font-bold text-slate-500 tracking-widest uppercase mb-4 pl-2">Menu Principal</p>
          <nav className="space-y-1.5">
            {[
              { id: 'analytiques', icon: BarChart3, label: 'Vue d\'ensemble' },
              { id: 'transactions', icon: ArrowRightLeft, label: 'Toutes les Transactions' },
              { id: 'dashboard', icon: LayoutDashboard, label: 'Paramètres' }
            ].map(item => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all font-medium text-[14px] ${
                  activeTab === item.id
                    ? 'bg-blue-600/20 text-blue-400 font-bold border border-blue-500/20'
                    : 'text-slate-400 hover:bg-slate-700 hover:text-white'
                }`}
              >
                <item.icon size={20} />
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-white/5">
          <div className="bg-slate-900 border border-white/5 rounded-2xl p-3 flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-600/20 text-emerald-400 rounded-full flex items-center justify-center font-bold">
              {admin?.username?.charAt(0).toUpperCase() || 'A'}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="font-bold text-sm text-white truncate">{admin?.username || 'Administrateur'}</p>
              <p className="text-xs text-slate-400 truncate">Comité d'organisation</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto bg-slate-900 min-h-screen">
        <div className="p-6 md:p-8 lg:p-10 max-w-7xl mx-auto">

          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div className="flex items-center gap-4">
              <button
                onClick={() => { window.location.hash = '#admin-dashboard'; window.location.reload(); }}
                className="w-10 h-10 bg-slate-800 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
                title="Retour au Tableau de Bord Principal"
              >
                <ChevronLeft size={24} />
              </button>
              <div>
                <h1 className="text-3xl font-black text-white">
                  {activeTab === 'analytiques' ? 'Vue d\'ensemble' :
                   activeTab === 'transactions' ? 'Transactions en temps réel' :
                   'Paramètres'}
                </h1>
                <p className="text-slate-400 font-medium mt-1">Moniteur de transfert AYF CONAT · vendredi 24 avril 2026</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button onClick={fetchStats} className="bg-blue-600 hover:bg-blue-500 text-white flex items-center gap-2 px-5 py-2.5 rounded-xl shadow-lg shadow-blue-900/20 transition-all font-bold text-sm">
                <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                Actualiser
              </button>
            </div>
          </div>

          {loading && !stats ? (
            <div className="flex justify-center items-center h-64">
              <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <>
              {/* ── ANALYTIQUES ── */}
              {activeTab === 'analytiques' && stats && (
                <>
                  {/* 4 Stat Cards like WortisPay */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    <div className="bg-gradient-to-br from-indigo-600 to-blue-700 rounded-2xl p-5 shadow-xl text-white border border-white/10">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-200 mb-2 flex items-center gap-1.5">💶 CARTE BANCAIRE (EUR)</p>
                      <div className="flex justify-between items-end mb-2">
                        <div>
                          <p className="text-xs text-indigo-200">Total Encaissé (Brut)</p>
                          <p className="text-2xl font-black">{formatAmount(stats.finances?.EUR?.brut || 0, true)} €</p>
                        </div>
                      </div>
                      <div className="flex justify-between text-xs pt-2 border-t border-white/10">
                        <p>Net: <span className="font-bold">{formatAmount(stats.finances?.EUR?.net || 0, true)} €</span></p>
                        <p>Brut USD: <span className="font-bold">{formatAmount(stats.finances?.USD?.brut || 0, true)} $</span></p>
                      </div>
                    </div>
                    
                    <div className="bg-gradient-to-br from-teal-600 to-emerald-700 rounded-2xl p-5 shadow-xl text-white border border-white/10">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-teal-200 mb-2 flex items-center gap-1.5">📱 MOBILE MONEY (XAF)</p>
                      <div className="flex justify-between items-end mb-2">
                        <div>
                          <p className="text-xs text-teal-200">Total Encaissé (Brut)</p>
                          <p className="text-2xl font-black">{formatAmount(stats.finances?.XAF?.brut || 0)} XAF</p>
                        </div>
                      </div>
                      <div className="flex justify-between text-xs pt-2 border-t border-white/10">
                        <p>Net: <span className="font-bold">{formatAmount(stats.finances?.XAF?.net || 0)} XAF</span></p>
                        <p>Com: <span className="font-bold">{formatAmount(stats.finances?.XAF?.commission || 0)} XAF</span></p>
                      </div>
                    </div>

                    <div className="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-2xl p-5 shadow-xl text-white border border-white/10">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-200 mb-2">PAIEMENTS RÉUSSIS</p>
                      <p className="text-3xl font-black mt-1">{stats.reussies}</p>
                      <p className="text-xs text-white/60 mt-1">{successRate}% de réussite sur {stats.total} total</p>
                    </div>

                    <div className="bg-gradient-to-br from-amber-600 to-orange-700 rounded-2xl p-5 shadow-xl text-white border border-white/10">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-amber-200 mb-2">EN ATTENTE / ÉCHOUÉES</p>
                      <p className="text-3xl font-black mt-1">{stats.attente} <span className="text-lg font-medium opacity-75">/ {stats.echouees}</span></p>
                      <p className="text-xs text-white/60 mt-1">Nécessite potentiellement une vérification</p>
                    </div>
                  </div>

                  {/* Charts */}
                  <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

                    {/* Donut */}
                    <div className="bg-slate-800 rounded-2xl p-6 shadow-lg border border-white/5 lg:col-span-2">
                      <h3 className="font-bold text-white text-lg mb-1">Statuts des transactions</h3>
                      <p className="text-xs text-slate-400 mb-4">{stats.total} transactions au total</p>

                      <div className="h-[220px] relative">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={donutData} innerRadius={65} outerRadius={90} paddingAngle={2} dataKey="value" stroke="none">
                              {donutData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f8fafc', borderRadius: '12px' }} />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                          <span className="text-3xl font-black text-white">{stats.total}</span>
                          <span className="text-[10px] uppercase font-bold text-slate-400">TRANSACTIONS</span>
                        </div>
                      </div>

                      <div className="mt-4 space-y-2">
                        {[
                          { color: '#10b981', label: 'Total Réussies', value: stats.reussies, pct: `${successRate}%` },
                          { color: '#ef4444', label: 'Total Échouées', value: stats.echouees, pct: stats.total > 0 ? `${Math.round(stats.echouees / stats.total * 100)}%` : '0%' },
                          { color: '#f59e0b', label: 'Total En attente', value: stats.attente, pct: stats.total > 0 ? `${Math.round(stats.attente / stats.total * 100)}%` : '0%' },
                        ].map((item, i) => (
                          <div key={i} className="flex justify-between items-center py-1.5 border-b border-white/5 last:border-0">
                            <div className="flex items-center gap-2.5">
                              <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }}></div>
                              <span className="text-sm text-slate-300">{item.label}</span>
                            </div>
                            <div className="flex items-center gap-4">
                              <span className="font-black text-white">{item.value}</span>
                              <span className="text-slate-500 text-xs w-10 text-right">{item.pct}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Bar Chart */}
                    <div className="bg-slate-800 rounded-2xl p-6 shadow-lg border border-white/5 lg:col-span-3">
                      <h3 className="font-bold text-white text-lg mb-1">Volume par opérateur</h3>
                      <p className="text-xs text-slate-400 mb-6">Nombre de transactions par réseau</p>

                      <div className="h-[220px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={barData} barSize={55}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 700 }} dy={10} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                            <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f8fafc', borderRadius: '12px' }} />
                            <Bar dataKey="Transactions" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>

                      {/* Network cards */}
                      <div className="grid grid-cols-3 gap-3 mt-4">
                        {[
                          { key: 'MTN', color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
                          { key: 'AIRTEL', color: 'text-red-400', bg: 'bg-red-500/10' },
                          { key: 'CB', color: 'text-indigo-400', bg: 'bg-indigo-500/10' },
                        ].map(net => (
                          <div key={net.key} className={`${net.bg} rounded-xl p-3 text-center`}>
                            <p className={`font-black text-sm ${net.color}`}>{net.key}</p>
                            <p className="text-white font-bold text-lg">{stats.reseaux?.[net.key]?.transactions || 0}</p>
                            <p className="text-slate-400 text-xs">transactions</p>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                </>
              )}

              {/* ── TRANSACTIONS ── */}
              {activeTab === 'transactions' && (
                <div className="bg-slate-800 rounded-2xl border border-white/5 overflow-hidden shadow-xl">

                  {/* Header avec recherche */}
                  <div className="p-6 border-b border-white/5 flex flex-col gap-4">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <h2 className="text-xl font-black text-white">Registre des transferts</h2>
                      <div className="flex items-center bg-slate-900 rounded-xl px-4 py-2 border border-white/10 w-full md:w-auto">
                        <Search size={16} className="text-slate-400" />
                        <input
                          type="text"
                          value={search}
                          onChange={e => setSearch(e.target.value)}
                          placeholder="Rechercher une transaction..."
                          className="ml-2 bg-transparent w-full md:w-72 text-white outline-none text-sm placeholder:text-slate-500"
                        />
                      </div>
                    </div>

                    {/* Filtres réseau */}
                    <div className="flex flex-wrap gap-2">
                      {[
                        { key: 'TOUT', label: 'Tout', count: transactions.length, activeColor: 'bg-slate-600 text-white', inactiveColor: 'bg-slate-900 text-slate-400 hover:bg-slate-700' },
                        { key: 'MTN',    label: 'MTN Mobile Money',    count: transactions.filter(t => t.reseau === 'MTN').length,    activeColor: 'bg-cyan-500/30 text-cyan-300 border-cyan-500/50', inactiveColor: 'bg-slate-900 text-slate-400 hover:bg-cyan-500/10 hover:text-cyan-400' },
                        { key: 'AIRTEL', label: 'Airtel Money', count: transactions.filter(t => t.reseau === 'AIRTEL').length, activeColor: 'bg-violet-500/30 text-violet-300 border-violet-500/50',    inactiveColor: 'bg-slate-900 text-slate-400 hover:bg-violet-500/10 hover:text-violet-400' },
                        { key: 'CB',     label: 'Carte Bancaire', count: transactions.filter(t => t.reseau === 'CB').length, activeColor: 'bg-blue-500/30 text-blue-300 border-blue-500/50', inactiveColor: 'bg-slate-900 text-slate-400 hover:bg-blue-500/10 hover:text-blue-400' },
                        { key: 'INCONNU', label: 'Autres / Inconnu', count: transactions.filter(t => t.reseau === 'INCONNU' || !t.reseau).length, activeColor: 'bg-slate-500/30 text-slate-300 border-slate-500/50', inactiveColor: 'bg-slate-900 text-slate-400 hover:bg-slate-700' },
                      ].map(f => (
                        <button
                          key={f.key}
                          onClick={() => setFilterReseau(f.key as any)}
                          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold border transition-all ${
                            filterReseau === f.key
                              ? f.activeColor + ' border-current'
                              : f.inactiveColor + ' border-white/5'
                          }`}
                        >
                          {f.label}
                          <span className={`text-xs px-1.5 py-0.5 rounded-md font-black ${
                            filterReseau === f.key ? 'bg-white/20' : 'bg-slate-700'
                          }`}>
                            {f.count}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredTransactions.length === 0 ? (
                    <div className="p-16 text-center">
                      <p className="text-slate-400 text-lg font-bold">Aucune transaction trouvée</p>
                      <p className="text-slate-600 text-sm mt-2">
                        {filterReseau !== 'TOUT'
                          ? `Aucune transaction ${filterReseau} dans la base`
                          : 'Les transactions apparaîtront ici dès qu\'un paiement sera effectué'}
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="bg-slate-900/80">
                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Référence / Date</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Client</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Canal</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Montant Brut</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Commission</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Net Org.</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Statut</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {filteredTransactions.map((t, idx) => (
                            <tr key={idx} className="hover:bg-slate-700/30 transition-colors">
                              <td className="px-6 py-4">
                                <div className="text-white font-mono text-xs">{t.reference || `TRX-${t.id}`}</div>
                                <div className="text-slate-500 text-xs mt-0.5">{t.date_creation}</div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="text-white font-medium capitalize">{t.nom_client || `${t.prenom || ''} ${t.nom || ''}`}</div>
                                <div className="text-slate-400 text-xs mt-0.5 font-mono">{t.telephone || '—'}</div>
                              </td>
                              <td className="px-6 py-4">
                                <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                                  t.reseau === 'CB'     ? 'bg-blue-500/20 text-blue-400' :
                                  t.reseau === 'MTN'    ? 'bg-cyan-500/20 text-cyan-400' :
                                  t.reseau === 'AIRTEL' ? 'bg-violet-500/20 text-violet-400' :
                                                          'bg-slate-500/20 text-slate-400'
                                }`}>
                                  {t.reseau === 'CB' ? '💳 Carte Bancaire' : t.reseau === 'AIRTEL' ? '📱 Airtel Money' : t.reseau === 'MTN' ? '📱 MTN Mobile Money' : t.reseau || 'INCONNU'}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-white font-bold">
                                {t.montant ? `${formatAmount(Number(t.montant), t.devise === 'EUR' || t.devise === 'USD' || t.reseau === 'CB')} ${t.devise || (t.reseau === 'CB' ? 'EUR' : 'XAF')}` : <span className="text-slate-600">—</span>}
                              </td>
                              <td className="px-6 py-4 text-amber-400 font-bold">
                                {t.montant_commission ? `${formatAmount(Number(t.montant_commission), t.devise === 'EUR' || t.devise === 'USD' || t.reseau === 'CB')} ${t.devise || (t.reseau === 'CB' ? 'EUR' : 'XAF')}` : <span className="text-slate-600">—</span>}
                              </td>
                              <td className="px-6 py-4 text-emerald-400 font-bold">
                                {t.montant_net ? `${formatAmount(Number(t.montant_net), t.devise === 'EUR' || t.devise === 'USD' || t.reseau === 'CB')} ${t.devise || (t.reseau === 'CB' ? 'EUR' : 'XAF')}` : <span className="text-slate-600">—</span>}
                              </td>
                              <td className="px-6 py-4">{getStatutBadge(t.statut || t.statut_paiement)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* RÉCAPITULATIF FINANCIER DYNAMIQUE */}
                  {filteredTransactions.length > 0 && filterReseau !== 'TOUT' && (
                    <div className="bg-slate-900 p-6 border-t border-white/5">
                      <div className="bg-slate-800 rounded-xl p-5 border border-white/10 shadow-xl">
                        <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
                          <BarChart3 size={16} className="text-emerald-400" />
                          RÉCAPITULATIF — {filterReseau === 'CB' ? 'Carte Bancaire (EUR)' : filterReseau === 'MTN' ? 'MTN Mobile Money (XAF)' : 'Airtel Money (XAF)'}
                        </h3>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div>
                            <p className="text-xs text-slate-400 mb-1">Nb paiements réussis</p>
                            <p className="text-xl font-black text-white">{filterReseau === 'CB' ? summaryEUR.count : summaryXAF.count}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-400 mb-1">Total brut</p>
                            <p className="text-xl font-black text-white">{formatAmount(filterReseau === 'CB' ? summaryEUR.gross : summaryXAF.gross, filterReseau === 'CB')} {filterReseau === 'CB' ? 'EUR' : 'XAF'}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-400 mb-1">Commission totale ({filterReseau === 'CB' ? '7%' : '5%'})</p>
                            <p className="text-xl font-black text-amber-400">{formatAmount(filterReseau === 'CB' ? summaryEUR.commission : summaryXAF.commission, filterReseau === 'CB')} {filterReseau === 'CB' ? 'EUR' : 'XAF'}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-400 mb-1">Part organisateur (Net)</p>
                            <p className="text-xl font-black text-emerald-400">{formatAmount(filterReseau === 'CB' ? summaryEUR.net : summaryXAF.net, filterReseau === 'CB')} {filterReseau === 'CB' ? 'EUR' : 'XAF'}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ── OUTILS / PARAMÈTRES ── */}
              {activeTab === 'dashboard' && (
                <div className="space-y-6">

                  {/* Statut système */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-slate-800 border border-white/5 rounded-2xl p-5 flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                        apiStatus === 'ok' ? 'bg-emerald-500/20' : apiStatus === 'error' ? 'bg-red-500/20' : 'bg-amber-500/20'
                      }`}>
                        {apiStatus === 'ok' ? <CheckCircle size={24} className="text-emerald-400" /> :
                         apiStatus === 'error' ? <XCircle size={24} className="text-red-400" /> :
                         <AlertCircle size={24} className="text-amber-400" />}
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">API Backend</p>
                        <p className={`font-black text-sm ${
                          apiStatus === 'ok' ? 'text-emerald-400' : apiStatus === 'error' ? 'text-red-400' : 'text-amber-400'
                        }`}>
                          {apiStatus === 'ok' ? 'Connecté' : apiStatus === 'error' ? 'Déconnecté' : 'Vérification...'}
                        </p>
                      </div>
                    </div>

                    <div className="bg-slate-800 border border-white/5 rounded-2xl p-5 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
                        <Database size={24} className="text-blue-400" />
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">Base de données</p>
                        <p className="font-black text-sm text-white">{stats?.total ?? '—'} transactions</p>
                      </div>
                    </div>

                    <div className="bg-slate-800 border border-white/5 rounded-2xl p-5 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center">
                        <Clock size={24} className="text-purple-400" />
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">Dernière synchro</p>
                        <p className="font-black text-sm text-white">
                          {lastRefresh ? lastRefresh.toLocaleTimeString('fr-FR') : '—'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Export CSV */}
                  <div className="bg-slate-800 border border-white/5 rounded-2xl p-6">
                    <h3 className="text-lg font-black text-white mb-1">Exporter les données</h3>
                    <p className="text-slate-400 text-sm mb-5">Téléchargez l'historique complet des transactions au format CSV (Excel compatible)</p>
                    <button
                      onClick={() => {
                        if (!transactions.length) return;
                        const headers = ['ID', 'Référence', 'Client', 'Téléphone', 'Réseau', 'Montant (XAF)', 'Statut', 'Date'];
                        const rows = transactions.map(t => [
                          t.id,
                          t.reference || '',
                          t.nom_client || `${t.prenom || ''} ${t.nom || ''}`.trim(),
                          t.telephone || '',
                          t.reseau || '',
                          t.montant || 0,
                          t.statut || t.statut_paiement || '',
                          t.date_creation || ''
                        ]);
                        const csvContent = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
                        const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
                        const link = document.createElement('a');
                        link.href = URL.createObjectURL(blob);
                        link.download = `AYF-CONAT-transactions-${new Date().toISOString().slice(0,10)}.csv`;
                        link.click();
                      }}
                      className="flex items-center gap-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-6 py-3 rounded-xl transition-all shadow-lg shadow-emerald-900/30"
                    >
                      <Download size={18} />
                      Télécharger CSV ({transactions.length} lignes)
                    </button>
                  </div>

                  {/* Résumé financier */}
                  {stats && (
                    <div className="bg-slate-800 border border-white/5 rounded-2xl p-6">
                      <h3 className="text-lg font-black text-white mb-5">Résumé financier</h3>
                      <div className="space-y-3">
                        {[
                          { label: 'Volume total encaissé', value: `${new Intl.NumberFormat('fr-FR').format(stats.volume)} XAF`, color: 'text-emerald-400' },
                          { label: 'Montant moyen par transaction', value: `${new Intl.NumberFormat('fr-FR').format(stats.montant_moyen)} XAF`, color: 'text-blue-400' },
                          { label: 'Volume MTN', value: `${new Intl.NumberFormat('fr-FR').format(stats.reseaux?.MTN?.volume || 0)} XAF`, color: 'text-yellow-400' },
                          { label: 'Volume Airtel', value: `${new Intl.NumberFormat('fr-FR').format(stats.reseaux?.AIRTEL?.volume || 0)} XAF`, color: 'text-red-400' },
                          { label: 'Volume Carte Bancaire', value: `${new Intl.NumberFormat('fr-FR').format(stats.reseaux?.CB?.volume || 0)} XAF`, color: 'text-indigo-400' },
                        ].map((item, i) => (
                          <div key={i} className="flex justify-between items-center py-2.5 border-b border-white/5 last:border-0">
                            <span className="text-slate-300 text-sm">{item.label}</span>
                            <span className={`font-black text-sm ${item.color}`}>{item.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Taux de succès par réseau */}
                  {stats && (
                    <div className="bg-slate-800 border border-white/5 rounded-2xl p-6">
                      <h3 className="text-lg font-black text-white mb-5">Taux de réussite par réseau</h3>
                      <div className="space-y-4">
                        {['MTN', 'AIRTEL', 'CB'].map(net => {
                          const d = stats.reseaux?.[net];
                          const taux = d?.taux ?? 0;
                          const color = net === 'MTN' ? '#eab308' : net === 'AIRTEL' ? '#ef4444' : '#6366f1';
                          return (
                            <div key={net}>
                              <div className="flex justify-between text-sm mb-1.5">
                                <span className="font-bold text-white">{net}</span>
                                <span className="text-slate-400">{d?.reussies || 0} / {d?.transactions || 0} transactions · <span className="font-bold" style={{color}}>{taux}%</span></span>
                              </div>
                              <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${taux}%`, backgroundColor: color }}></div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default TransferDashboard;
