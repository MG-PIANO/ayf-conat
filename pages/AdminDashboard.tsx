import React, { useState, useEffect } from 'react';
import { API_URL } from '../constants';
import InscriptionDetails from './InscriptionDetails';

// Ajoute cette ligne pour indiquer que ce composant ne doit pas afficher le header
export const hideHeader = true;

interface Stats {
  total_inscriptions: number;
  inscriptions_individuelles: number;
  inscriptions_nations: number;
  paiements_en_attente: number;
  paiements_valides: number;
  revenu_total: number;
}

interface Inscription {
  id: number;
  type_inscription: string;
  nom: string;
  prenom: string;
  nom_complet: string;
  email: string;
  pays: string;
  pass_type: string;
  chapitre_appartenance: string | null;
  fonction_fgbmfi: string | null;
  profession_principale: string | null;
  entreprise: string | null;
  statut_paiement: string;
  date_formatee: string;
  date_creation: string;
  montant_paiement: number | null;
  preuve_paiement: string | null;
  photo_url: string | null;
  document_url: string | null;
  qr_url: string | null;
  badge_path: string | null;
}

const AdminDashboard: React.FC = () => {
  const [admin, setAdmin] = useState<any>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [inscriptions, setInscriptions] = useState<Inscription[]>([]);
  const [filteredInscriptions, setFilteredInscriptions] = useState<Inscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedInscription, setSelectedInscription] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('tous');
  const [filterStatus, setFilterStatus] = useState('tous');
  const [filterCountry, setFilterCountry] = useState('tous');
  const [showCongoReport, setShowCongoReport] = useState(false);
  const [congoData, setCongoData] = useState<{inscriptions: any[], stats_chapitres: any[]} | null>(null);
  const [loadingCongo, setLoadingCongo] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Fonction pour générer le Badge et l'envoyer
  const generateBadge = async (id: number) => {
    if (!window.confirm('Générer et envoyer le badge officiel par email ?')) return;
    
    try {
      const response = await fetch(`${API_URL}/admin/send_badge.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
        },
        body: JSON.stringify({ inscription_id: id })
      });

      const result = await response.json();
      
      if (result.success) {
        alert('Badge généré et envoyé avec succès !');
        fetchDashboardData();
      } else {
        alert('Erreur: ' + result.message);
      }
    } catch (error) {
      console.error('Erreur génération Badge:', error);
      alert('Erreur lors de la génération du Badge');
    }
  };

  // Fonction pour générer uniquement le QR Code
  const generateQRCode = async (id: number) => {
    try {
      const response = await fetch(`${API_URL}/generate_qr.php?id=${id}`);
      const result = await response.json();
      if (result.success) {
        alert('QR Code généré avec succès !');
        fetchDashboardData();
      } else {
        alert('Erreur: ' + result.message);
      }
    } catch (error) {
      console.error('Erreur:', error);
      alert('Erreur lors de la génération du QR Code');
    }
  };

  useEffect(() => {
    const adminData = localStorage.getItem('admin');
    if (adminData) {
      setAdmin(JSON.parse(adminData));
    }
    
    fetchDashboardData();
  }, []);

  useEffect(() => {
    let filtered = [...inscriptions];
    
    if (searchTerm) {
      filtered = filtered.filter(ins => 
        ins.nom_complet.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ins.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ins.id.toString().includes(searchTerm)
      );
    }
    
    if (filterType !== 'tous') {
      filtered = filtered.filter(ins => ins.type_inscription === filterType);
    }
    
    if (filterStatus !== 'tous') {
      filtered = filtered.filter(ins => ins.statut_paiement === filterStatus);
    }

    if (filterCountry !== 'tous') {
      filtered = filtered.filter(ins => ins.pays === filterCountry);
    }
    
    setFilteredInscriptions(filtered);
    setCurrentPage(1);
  }, [searchTerm, filterType, filterStatus, inscriptions]);

  const fetchDashboardData = async () => {
    try {
      const response = await fetch(`${API_URL}/admin/dashboard.php`);
      const data = await response.json();
      console.log('Données reçues:', data);
      
      if (data.success) {
        setStats(data.stats);
        setInscriptions(data.inscriptions);
        setFilteredInscriptions(data.inscriptions);
      }
    } catch (error) {
      console.error('Erreur chargement:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('admin');
    localStorage.removeItem('admin_token');
    window.location.hash = '#admin';
    window.location.reload();
  };

  const fetchCongoReport = async () => {
    setLoadingCongo(true);
    try {
      const response = await fetch('/api/admin/congo_report.php');
      const data = await response.json();
      if (data.success) {
        setCongoData(data);
        setShowCongoReport(true);
      }
    } catch (error) {
      console.error('Erreur rapport Congo:', error);
    } finally {
      setLoadingCongo(false);
    }
  };

  const getStatutBadge = (statut: string, passType: string) => {
    if (passType === 'gratuit') {
      return <span className="px-3 py-1 bg-purple-500/20 text-purple-400 rounded-full text-xs font-bold uppercase tracking-wider">Pass Gratuit</span>;
    }
    switch(statut) {
      case 'paye':
        return <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 rounded-full text-xs font-bold">Payé</span>;
      case 'en_attente':
        return <span className="px-3 py-1 bg-amber-500/20 text-amber-400 rounded-full text-xs font-bold">En attente</span>;
      default:
        return <span className="px-3 py-1 bg-red-500/20 text-red-400 rounded-full text-xs font-bold uppercase">{statut}</span>;
    }
  };

  const getPassTypeBadge = (type: string) => {
    if (type === 'gratuit') return <span className="px-3 py-1 bg-purple-500/20 text-purple-400 rounded-full text-[10px] font-bold">GRATUIT</span>;
    return <span className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-[10px] font-bold">OFFICIEL</span>;
  };

  const getTypeBadge = (type: string) => {
    return type === 'individuel' 
      ? <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 rounded-full text-xs font-bold">Individuel</span>
      : <span className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-xs font-bold">Nation</span>;
  };

  const totalPages = Math.ceil(filteredInscriptions.length / itemsPerPage);
  const paginatedInscriptions = filteredInscriptions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Chargement des données...</div>
      </div>
    );
  }

  if (selectedInscription) {
    return (
      <InscriptionDetails 
        id={selectedInscription} 
        onBack={() => setSelectedInscription(null)}
        onRefresh={fetchDashboardData}
      />
    );
  }

  return (
    <>
    <div className="min-h-screen bg-slate-900 print:hidden">
      {/* Header */}
      <div className="bg-slate-800 border-b border-white/5 p-6">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-black text-white">AYF CONAT 2026</h1>
            <p className="text-slate-400">Tableau de bord administrateur</p>
          </div>
          <div className="flex gap-4">
            <button
              onClick={() => window.print()}
              className="px-4 py-2 bg-slate-700/50 text-slate-300 rounded-xl hover:bg-slate-700 transition-all font-bold flex items-center gap-2 border border-slate-600/30"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
              Imprimer Ecran
            </button>
            <a
              href={`${API_URL}/admin/download_pdf.php?filter=paid`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 bg-blue-600/20 text-blue-400 rounded-xl hover:bg-blue-600/30 transition-all font-bold flex items-center gap-2 border border-blue-500/30"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              Télécharger PDF Payés 💳
            </a>
            <button
              onClick={() => window.location.hash = '#transfer-dashboard'}
              className="px-4 py-2 bg-indigo-600/20 text-indigo-400 rounded-xl hover:bg-indigo-600/30 transition-all font-bold flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              Transferts Bancaires
            </button>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-red-600/20 text-red-400 rounded-xl hover:bg-red-600/30 transition-all"
            >
              Déconnexion
            </button>
          </div>
        </div>
      </div>

      {/* Contenu */}
      <div className="max-w-7xl mx-auto p-6">
        {/* Statistiques */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            <div className="bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl p-6">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-blue-200 text-sm mb-2">Total inscriptions</p>
                  <p className="text-4xl font-black text-white">{stats.total_inscriptions}</p>
                </div>
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
              </div>
              <div className="mt-4 flex gap-4 text-sm">
                <div>
                  <span className="text-blue-200">Individuel:</span>
                  <span className="text-white font-bold ml-2">{stats.inscriptions_individuelles}</span>
                </div>
                <div>
                  <span className="text-blue-200">Nation:</span>
                  <span className="text-white font-bold ml-2">{stats.inscriptions_nations}</span>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-emerald-600 to-teal-600 rounded-2xl p-6">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-emerald-200 text-sm mb-2">Paiements</p>
                  <p className="text-4xl font-black text-white">{stats.paiements_valides}</p>
                </div>
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
              <div className="mt-4 flex gap-4 text-sm">
                <div>
                  <span className="text-emerald-200">En attente:</span>
                  <span className="text-white font-bold ml-2">{stats.paiements_en_attente}</span>
                </div>
                <div>
                  <span className="text-emerald-200">Revenu:</span>
                  <span className="text-white font-bold ml-2">{stats.revenu_total}$</span>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-purple-600 to-pink-600 rounded-2xl p-6">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-purple-200 text-sm mb-2">Taux de conversion</p>
                  <p className="text-4xl font-black text-white">
                    {stats.total_inscriptions ? Math.round((stats.paiements_valides / stats.total_inscriptions) * 100) : 0}%
                  </p>
                </div>
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
              </div>
              <div className="mt-4">
                <div className="w-full h-2 bg-white/20 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-white rounded-full transition-all duration-500"
                    style={{ width: `${stats.total_inscriptions ? (stats.paiements_valides / stats.total_inscriptions) * 100 : 0}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Filtres et recherche */}
        <div className="bg-slate-800 rounded-2xl border border-white/5 p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="md:col-span-1">
              <label className="block text-sm font-bold text-slate-400 mb-2">Rechercher</label>
              <div className="relative">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Nom, email..."
                  className="w-full bg-slate-900 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-white focus:ring-2 focus:ring-blue-600 outline-none text-sm"
                />
                <svg className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-bold text-slate-400 mb-2">Type</label>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="w-full bg-slate-900 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:ring-2 focus:ring-blue-600 outline-none text-sm"
              >
                <option value="tous">Tous les types</option>
                <option value="individuel">Individuel</option>
                <option value="nation">Nation</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-400 mb-2">Pays</label>
              <select
                value={filterCountry}
                onChange={(e) => setFilterCountry(e.target.value)}
                className="w-full bg-slate-900 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:ring-2 focus:ring-blue-600 outline-none text-sm"
              >
                <option value="tous">Tous les pays</option>
                {Array.from(new Set(inscriptions.map(ins => ins.pays))).sort().map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-bold text-slate-400 mb-2">Statut</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full bg-slate-900 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:ring-2 focus:ring-blue-600 outline-none text-sm"
              >
                <option value="tous">Tous les statuts</option>
                <option value="paye">Payé</option>
                <option value="en_attente">En attente</option>
              </select>
            </div>

            <div className="flex items-end gap-2">
               <button
                 onClick={() => {
                   setFilterCountry('Congo (Brazzaville)');
                   setFilterType('tous');
                   setFilterStatus('tous');
                 }}
                 className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl transition-all font-bold text-xs shadow-lg shadow-emerald-900/20"
               >
                 FILTRER CONGO 🇨🇬
               </button>
               <a
                 href={`${API_URL}/admin/download_pdf.php?filter=congo`}
                 target="_blank"
                 rel="noopener noreferrer"
                 className="p-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl transition-all shadow-lg flex items-center justify-center border border-emerald-500/30"
                 title="Télécharger PDF Congo 🇨🇬"
               >
                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                 </svg>
               </a>
            </div>
          </div>
        </div>

        {/* Tableau des inscriptions */}
        <div className="bg-slate-800 rounded-2xl border border-white/5 overflow-hidden">
          <div className="p-6 border-b border-white/5 flex justify-between items-center">
            <h2 className="text-xl font-black text-white">Liste des inscriptions</h2>
            <p className="text-sm text-slate-400">
              {filteredInscriptions.length} inscription(s) trouvée(s)
            </p>
          </div>
          
          {filteredInscriptions.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-20 h-20 bg-slate-700/50 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <p className="text-slate-400 text-lg">Aucune inscription trouvée</p>
              <p className="text-slate-500 text-sm mt-2">Essayez de modifier vos filtres de recherche</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-900/50">
                      <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">ID</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Participant</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Pass / Type</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Pays / Chapitre</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Statut</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Date</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Badge & QR</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Documents</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {paginatedInscriptions.map((inscription) => (
                      <tr key={inscription.id} className="hover:bg-slate-700/30 transition-colors">
                        <td className="px-6 py-4 text-white font-mono">#{inscription.id}</td>
                        <td className="px-6 py-4">
                          <div className="text-white font-medium">{inscription.nom_complet}</div>
                          <div className="text-slate-400 text-xs">{inscription.email}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-1">
                            {getTypeBadge(inscription.type_inscription)}
                            {getPassTypeBadge(inscription.pass_type)}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-white text-sm">{inscription.pays}</div>
                          {inscription.pays === 'Congo (Brazzaville)' && (
                            <>
                              {(inscription.chapitre_appartenance || inscription.profession_principale) && (
                                <div className="text-slate-400 text-[10px] font-bold uppercase truncate max-w-[150px]" title={inscription.chapitre_appartenance || inscription.profession_principale || ''}>
                                  🏠 {inscription.chapitre_appartenance || inscription.profession_principale}
                                </div>
                              )}
                              {(inscription.fonction_fgbmfi || inscription.entreprise) && (
                                <div className="text-slate-500 text-[10px] font-bold uppercase truncate max-w-[150px]" title={inscription.fonction_fgbmfi || inscription.entreprise || ''}>
                                  💼 {inscription.fonction_fgbmfi || inscription.entreprise}
                                </div>
                              )}
                            </>
                          )}
                        </td>
                        <td className="px-6 py-4">{getStatutBadge(inscription.statut_paiement, inscription.pass_type)}</td>
                        <td className="px-6 py-4 text-slate-400 text-sm">{inscription.date_formatee}</td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-2">
                            {!inscription.badge_url ? (
                                  <button
                                    onClick={() => generateBadge(inscription.id)}
                                    className="px-3 py-1 bg-blue-500/10 text-blue-400 text-[10px] font-bold rounded-lg flex items-center justify-center gap-1 hover:bg-blue-500/20 transition-all border border-blue-500/30"
                                  >
                                    ➕ GÉNÉRER BADGE OFFICIEL
                                  </button>
                            ) : (
                              <a href={inscription.badge_url} target="_blank" rel="noopener noreferrer" 
                                 className="px-3 py-1 bg-emerald-500/10 text-emerald-400 text-[10px] font-bold rounded-lg flex items-center justify-center gap-1 hover:bg-emerald-500/20 transition-all border border-emerald-500/30">
                                🏷️ VOIR BADGE
                              </a>
                            )}
                            
                            {inscription.qr_url ? (
                               <a href={inscription.qr_url} target="_blank" rel="noopener noreferrer" 
                                  className="text-slate-400 hover:text-white text-[10px] flex items-center gap-1 px-1">
                                 <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 00-1 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                                 </svg>
                                 Voir QR Code
                               </a>
                            ) : (
                                <button
                                  onClick={() => generateQRCode(inscription.id)}
                                  className="text-[9px] text-slate-500 hover:text-blue-400 flex items-center gap-1 px-1 border border-slate-700 rounded py-0.5"
                                  title="Générer uniquement le petit QR Code"
                                >
                                  🔲 GÉNÉRER UNIQUEMENT QR
                                </button>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex gap-3">
                            {inscription.photo_url && (
                              <a href={inscription.photo_url} target="_blank" rel="noopener noreferrer" 
                                 className="text-blue-400 hover:text-blue-300 text-xs" title="Voir photo">
                                📸 Photo
                              </a>
                            )}
                            {inscription.document_url && (
                              <a href={inscription.document_url} target="_blank" rel="noopener noreferrer"
                                 className="text-blue-400 hover:text-blue-300 text-xs" title="Voir document">
                                📄 Doc
                              </a>
                            )}
                            {inscription.preuve_url && (
                              <a href={inscription.preuve_url} target="_blank" rel="noopener noreferrer"
                                 className="text-blue-400 hover:text-blue-300 text-xs" title="Voir preuve paiement">
                                💰 Preuve
                              </a>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => setSelectedInscription(inscription.id)}
                            className="text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-1 text-sm font-medium"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                            Détails
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="px-6 py-4 border-t border-white/5 flex justify-between items-center">
                  <p className="text-sm text-slate-400">
                    Page {currentPage} sur {totalPages}
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="px-4 py-2 bg-slate-700 rounded-xl text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-600 transition-colors"
                    >
                      Précédent
                    </button>
                    <button
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="px-4 py-2 bg-slate-700 rounded-xl text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-600 transition-colors"
                    >
                      Suivant
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>

      {/* Vue spécifique pour l'impression PDF */}
      <div className="hidden print:block p-8 bg-white text-black min-h-screen">
        <div className="text-center mb-8 border-b border-gray-200 pb-4">
          <h1 className="text-3xl font-black text-black uppercase">AYF CONAT 2026</h1>
          <h2 className="text-xl text-gray-700 mt-2">Rapport Officiel des Inscriptions</h2>
          <p className="text-sm text-gray-500 mt-2">Généré le {new Date().toLocaleDateString('fr-FR')} à {new Date().toLocaleTimeString('fr-FR')}</p>
        </div>

        {stats && (
          <div className="grid grid-cols-3 gap-6 mb-8 text-center border p-6 rounded-xl border-gray-300">
            <div>
              <p className="text-gray-600 text-sm font-semibold uppercase">Total Inscriptions</p>
              <p className="text-3xl font-black mt-2">{stats.total_inscriptions}</p>
              <p className="text-xs mt-2 text-gray-500">Individuel: {stats.inscriptions_individuelles} | Nation: {stats.inscriptions_nations}</p>
            </div>
            <div>
              <p className="text-gray-600 text-sm font-semibold uppercase">Paiements Validés</p>
              <p className="text-3xl font-black mt-2 text-emerald-600">{stats.paiements_valides}</p>
              <p className="text-xs mt-2 text-amber-600 font-medium">En attente: {stats.paiements_en_attente}</p>
            </div>
            <div>
              <p className="text-gray-600 text-sm font-semibold uppercase">Revenu Total</p>
              <p className="text-3xl font-black mt-2 text-blue-600">{stats.revenu_total} $</p>
            </div>
          </div>
        )}

        <h3 className="text-lg font-bold mb-4 border-b border-gray-300 pb-2">
          Liste Détaillée ({filteredInscriptions.length} r&eacute;sultats
          {searchTerm || filterType !== 'tous' || filterStatus !== 'tous' ? ' filtrés' : ''})
        </h3>
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-gray-100 text-left border-b-2 border-gray-300">
              <th className="p-2 border-b border-gray-300 text-xs uppercase text-gray-600 font-bold">ID</th>
              <th className="p-2 border-b border-gray-300 text-xs uppercase text-gray-600 font-bold">Participant</th>
              <th className="p-2 border-b border-gray-300 text-xs uppercase text-gray-600 font-bold">Email</th>
              <th className="p-2 border-b border-gray-300 text-xs uppercase text-gray-600 font-bold">Type</th>
              <th className="p-2 border-b border-gray-300 text-xs uppercase text-gray-600 font-bold">Pays</th>
              <th className="p-2 border-b border-gray-300 text-xs uppercase text-gray-600 font-bold">Statut</th>
              <th className="p-2 border-b border-gray-300 text-xs uppercase text-gray-600 font-bold">Date</th>
            </tr>
          </thead>
          <tbody>
            {filteredInscriptions.map((inscription) => (
              <tr key={inscription.id} className="border-b border-gray-200">
                <td className="p-2 border-b border-gray-200 font-mono text-gray-500">#{inscription.id}</td>
                <td className="p-2 border-b border-gray-200 font-bold text-gray-800">{inscription.nom_complet}</td>
                <td className="p-2 border-b border-gray-200 text-gray-600">{inscription.email}</td>
                <td className="p-2 border-b border-gray-200 capitalize">{inscription.type_inscription}</td>
                <td className="p-2 border-b border-gray-200">{inscription.pays}</td>
                <td className="p-2 border-b border-gray-200">
                  <span className={inscription.statut_paiement === 'paye' ? 'text-emerald-600 font-bold' : inscription.statut_paiement === 'en_attente' ? 'text-amber-600 font-bold' : 'text-red-600 font-bold'}>
                    {inscription.statut_paiement === 'paye' ? 'Payé' : inscription.statut_paiement === 'en_attente' ? 'En attente' : inscription.statut_paiement}
                  </span>
                </td>
                <td className="p-2 border-b border-gray-200 text-gray-500">{inscription.date_formatee}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* MODAL RAPPORT CONGO - DESIGN PREMIUM VERT */}
      {showCongoReport && congoData && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/90 backdrop-blur-md overflow-y-auto no-print">
          <div className="bg-white rounded-3xl w-full max-w-5xl my-auto shadow-2xl relative overflow-hidden border border-emerald-100">
            {/* Barre de contrôle supérieure (No Print) */}
            <div className="bg-slate-50 border-b border-slate-200 px-8 py-4 flex justify-between items-center no-print">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🇨🇬</span>
                <h2 className="text-xl font-black text-slate-800">Rapport de Participation Congo</h2>
              </div>
              <div className="flex gap-3">
                <button 
                  onClick={() => window.print()}
                  className="bg-[#005e26] hover:bg-[#007a33] text-white px-6 py-2 rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-emerald-900/20"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                  Imprimer le rapport
                </button>
                <button 
                  onClick={() => setShowCongoReport(false)}
                  className="p-2 bg-slate-200 hover:bg-slate-300 rounded-full text-slate-600 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="p-10 max-h-[80vh] overflow-y-auto text-slate-900 bg-white" id="congo-report-print">
              {/* En-tête du document (Simple & Pro) */}
              <div className="text-center mb-10 pb-6 border-b-2 border-[#005e26]/10">
                <h3 className="text-2xl font-black text-[#005e26] uppercase tracking-widest mb-1">Rapport de Chapitre</h3>
                <p className="text-slate-500 font-bold uppercase text-xs tracking-tighter">République du Congo • Edition 2026</p>
                <div className="mt-4 flex justify-center gap-8 text-sm">
                  <div className="text-slate-600">
                    <span className="font-bold">Date:</span> {new Date().toLocaleDateString('fr-FR')}
                  </div>
                  <div className="text-slate-600">
                    <span className="font-bold">Total Inscrits:</span> {congoData.inscriptions.length}
                  </div>
                </div>
              </div>

              {/* Résumé Statistique (Vert) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
                <div className="bg-emerald-50 rounded-2xl p-6 border border-emerald-100 flex justify-between items-center">
                  <div>
                    <p className="text-emerald-800 text-xs font-bold uppercase mb-1">Pass Officiels</p>
                    <p className="text-4xl font-black text-[#005e26]">
                      {congoData.inscriptions.filter(i => i.pass_type === 'officiel').length}
                    </p>
                  </div>
                  <div className="w-14 h-14 bg-[#005e26]/10 rounded-full flex items-center justify-center text-2xl">💰</div>
                </div>
                <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 flex justify-between items-center">
                  <div>
                    <p className="text-slate-500 text-xs font-bold uppercase mb-1">Pass Gratuits</p>
                    <p className="text-4xl font-black text-slate-800">
                      {congoData.inscriptions.filter(i => i.pass_type === 'gratuit').length}
                    </p>
                  </div>
                  <div className="w-14 h-14 bg-slate-200 rounded-full flex items-center justify-center text-2xl">🎟️</div>
                </div>
              </div>

              {/* Listes par chapitre */}
              <div className="space-y-12">
                {congoData.stats_chapitres.map((chap: any, idx: number) => (
                  <div key={idx} className="break-inside-avoid">
                    <div className="flex justify-between items-end border-b-2 border-[#005e26] pb-2 mb-4">
                      <h4 className="text-xl font-black text-slate-800 flex items-center gap-2">
                        <span className="text-[#005e26]">■</span> {chap.chapitre || 'SANS CHAPITRE'}
                      </h4>
                      <div className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                        {chap.total} MEMBRES • {chap.nb_officiel} PAYÉS
                      </div>
                    </div>
                    
                    <div className="overflow-hidden rounded-xl border border-slate-200">
                      <table className="w-full text-sm">
                        <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                          <tr>
                            <th className="px-6 py-3 text-left">Nom & Prénom</th>
                            <th className="px-6 py-3 text-left">Email & Téléphone</th>
                            <th className="px-6 py-3 text-left">Catégorie</th>
                            <th className="px-6 py-3 text-left">Statut</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {congoData.inscriptions
                            .filter(i => i.chapitre === chap.chapitre)
                            .map((ins, iIdx) => (
                              <tr key={iIdx} className="hover:bg-slate-50 transition-colors">
                                <td className="px-6 py-3 text-slate-800 font-black">{ins.prenom} {ins.nom}</td>
                                <td className="px-6 py-3 text-slate-500">
                                  <div className="font-medium">{ins.email}</div>
                                  <div className="text-xs">{ins.telephone_principal}</div>
                                </td>
                                <td className="px-6 py-3">
                                  <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${ins.pass_type === 'gratuit' ? 'bg-slate-100 text-slate-600' : 'bg-emerald-100 text-emerald-800'}`}>
                                    {ins.pass_type}
                                  </span>
                                </td>
                                <td className="px-6 py-3">
                                  <div className="flex items-center gap-2">
                                    <div className={`w-2 h-2 rounded-full ${ins.statut_paiement === 'paye' ? 'bg-emerald-500' : 'bg-amber-500'}`}></div>
                                    <span className="text-[10px] font-bold uppercase text-slate-600">{ins.statut_paiement}</span>
                                  </div>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pied de page du rapport */}
              <div className="mt-16 pt-8 border-t border-slate-200 text-center text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                Document généré via le système de gestion AYF & CONAT 2026
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AdminDashboard;