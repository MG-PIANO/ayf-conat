import React, { useState, useEffect } from 'react';
import { API_URL } from '../constants';

interface InscriptionDetailsProps {
  id: number;
  onBack: () => void;
  onRefresh: () => void;
}

const InscriptionDetails: React.FC<InscriptionDetailsProps> = ({ id, onBack, onRefresh }) => {
  const [inscription, setInscription] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('infos');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailMessage, setEmailMessage] = useState('');

  useEffect(() => {
    fetchDetails();
  }, [id]);

  const fetchDetails = async () => {
    try {
      const response = await fetch(`${API_URL}/admin/get_inscription.php?id=${id}`);
      const data = await response.json();
      console.log('Détails reçus:', data);
      if (data.success) {
        setInscription(data.inscription);
      }
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleValidatePayment = async () => {
    if (!window.confirm('Valider le paiement de cette inscription ?')) return;

    try {
      const response = await fetch(`${API_URL}/admin/validate_payment.php`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
        },
        body: JSON.stringify({ id, statut: 'paye' })
      });

      const data = await response.json();
      if (data.success) {
        alert('Paiement validé avec succès !');
        fetchDetails();
        onRefresh();
      }
    } catch (error) {
      console.error('Erreur:', error);
    }
  };

  const handleSendEmail = async () => {
    setSendingEmail(true);
    setEmailMessage('');

    try {
      const response = await fetch(`${API_URL}/admin/send_reminder.php`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
        },
        body: JSON.stringify({
          id,
          type: inscription?.type_inscription,
          email: inscription?.email || inscription?.email_officiel
        })
      });

      const data = await response.json();
      if (data.success) {
        setEmailMessage('Email envoyé avec succès !');
      } else {
        setEmailMessage('Erreur lors de l\'envoi');
      }
    } catch (error) {
      setEmailMessage('Erreur de connexion');
    } finally {
      setSendingEmail(false);
    }
  };

  const handleSendBadge = async () => {
    if (!window.confirm('Générer et envoyer le badge officiel par email ?')) return;
    
    setSendingEmail(true);
    setEmailMessage('');

    try {
      const response = await fetch(`${API_URL}/admin/send_badge.php`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
        },
        body: JSON.stringify({ inscription_id: id })
      });

      const data = await response.json();
      if (data.success) {
        setEmailMessage('Badge généré et envoyé avec succès !');
        fetchDetails(); // Pour voir l'URL du badge
      } else {
        setEmailMessage('Erreur: ' + data.message);
      }
    } catch (error) {
      setEmailMessage('Erreur de connexion');
    } finally {
      setSendingEmail(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer définitivement cette inscription ? Cette action est irréversible.')) return;

    try {
      const response = await fetch(`${API_URL}/admin/delete_inscription.php`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
        },
        body: JSON.stringify({ id })
      });

      const data = await response.json();
      if (data.success) {
        alert('Inscription supprimée avec succès.');
        onRefresh();
        onBack();
      } else {
        alert('Erreur: ' + data.message);
      }
    } catch (error) {
      console.error('Erreur:', error);
      alert('Erreur de connexion');
    }
  };

  const handleDownload = async (url: string, filename: string) => {
    try {
      // Méthode simple : ouvrir dans un nouvel onglet avec le paramètre download
      const downloadUrl = url + (url.includes('?') ? '&' : '?') + 'download=1';

      // Créer un lien temporaire
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = filename; // Ceci fonctionne seulement pour les mêmes origines
      link.target = '_blank'; // Ouvre dans un nouvel onglet

      // Pour les téléchargements cross-origin, on utilise target="_blank"
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Petit message de confirmation
      console.log('Téléchargement lancé pour:', filename);

    } catch (error) {
      console.error('Erreur lors du téléchargement:', error);

      // Fallback: ouvrir l'URL directement
      const fallbackUrl = url + (url.includes('?') ? '&' : '?') + 'download=1';
      window.open(fallbackUrl, '_blank');

      alert('Le téléchargement a été lancé dans un nouvel onglet.');
    }
  };

  const generateQRCode = async (id: number) => {
    try {
      const response = await fetch(`${API_URL}/generate_qr.php?id=${id}`);
      const result = await response.json();
      if (result.success) {
        alert('QR Code généré avec succès !');
        fetchDetails();
      } else {
        alert('Erreur: ' + result.message);
      }
    } catch (error) {
      console.error('Erreur:', error);
      alert('Erreur lors de la génération du QR Code');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Chargement...</div>
      </div>
    );
  }

  if (!inscription) {
    return (
      <div className="min-h-screen bg-slate-900 p-8">
        <button onClick={onBack} className="text-blue-400 mb-4">← Retour</button>
        <div className="text-white">Inscription non trouvée</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-blue-400 hover:text-blue-300 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path>
            </svg>
            Retour au tableau de bord
          </button>

          <div className="flex gap-3">
            {inscription.statut_paiement === 'en_attente' && (
              <button
                onClick={handleValidatePayment}
                className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-all"
              >
                Valider le paiement
              </button>
            )}

            <button
              onClick={handleSendEmail}
              disabled={sendingEmail}
              className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white font-bold rounded-xl transition-all disabled:opacity-50"
            >
              Email Notification
            </button>

            <button
              onClick={handleDelete}
              className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-red-600/20"
            >
              Supprimer
            </button>

            {inscription.statut_paiement === 'paye' && (
              <button
                onClick={handleSendBadge}
                disabled={sendingEmail}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-blue-600/20 disabled:opacity-50"
              >
                {sendingEmail ? 'Traitement...' : 'Finaliser & Envoyer Badge'}
              </button>
            )}
          </div>
        </div>

        {emailMessage && (
          <div className="mb-6 p-4 bg-blue-600/20 border border-blue-600/30 rounded-xl text-blue-400">
            {emailMessage}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b border-white/10 pb-4 overflow-x-auto">
          <button
            onClick={() => setActiveTab('infos')}
            className={`px-6 py-3 rounded-xl font-bold transition-all whitespace-nowrap ${activeTab === 'infos'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-white'
              }`}
          >
            Informations personnelles
          </button>
          <button
            onClick={() => setActiveTab('documents')}
            className={`px-6 py-3 rounded-xl font-bold transition-all whitespace-nowrap ${activeTab === 'documents'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-white'
              }`}
          >
            Documents
          </button>
        </div>

        {/* Contenu des tabs */}
        <div className="bg-slate-800 rounded-2xl border border-white/5 p-8">
          {/* Informations personnelles */}
          {activeTab === 'infos' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-xl font-bold text-white mb-6">Identité</h3>
                <div className="space-y-4">
                  <InfoRow label="ID" value={`#${inscription.id}`} />
                  <InfoRow label="Type d'inscription" value={inscription.type_inscription} />
                  <InfoRow label="Nom complet" value={`${inscription.prenom} ${inscription.nom}`} />
                  <InfoRow 
                    label="Date naissance" 
                    value={
                      inscription.date_naissance && inscription.date_naissance !== '0000-00-00'
                        ? (() => {
                            const date = new Date(inscription.date_naissance);
                            return isNaN(date.getTime()) ? inscription.date_naissance : date.toLocaleDateString();
                          })()
                        : 'Non renseigné'
                    } 
                  />
                  <InfoRow label="Nationalité" value={inscription.nationalite} />
                  <InfoRow label="Langue d'inscription" value={inscription.langue === 'en' ? 'Anglais' : 'Français'} />
                </div>
              </div>

              <div>
                <h3 className="text-xl font-bold text-white mb-6">Contact & Profession</h3>
                <div className="space-y-4">
                  <InfoRow label="Email" value={inscription.email} />
                  <InfoRow label="Téléphone" value={inscription.telephone_principal} />
                  <InfoRow label="WhatsApp" value={inscription.whatsapp_autre || inscription.telephone_principal} />
                  <InfoRow label="Pays résidence" value={inscription.pays_residence} />
                  <InfoRow label="Chapitre" value={inscription.chapitre_appartenance || inscription.profession_principale} />
                  <InfoRow label="Position/Fonction" value={inscription.fonction_fgbmfi || inscription.entreprise} />
                </div>
              </div>
            </div>
          )}

          {/* Documents */}
          {activeTab === 'documents' && (
            <div>
              <h3 className="text-xl font-bold text-white mb-6">Télécharger les documents</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Photo passeport */}
                {inscription.photo_url && (
                  <div className="bg-slate-700/30 rounded-xl p-6">
                    <div className="w-16 h-16 bg-blue-600/20 text-blue-400 rounded-xl flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <h4 className="text-white font-bold text-center mb-2">Photo passeport</h4>
                    <div className="flex gap-2 justify-center">
                      <a
                        href={inscription.photo_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
                      >
                        Voir
                      </a>
                      <button
                        onClick={() => handleDownload(inscription.photo_url, `photo_${id}.jpg`)}
                        className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm hover:bg-emerald-700"
                      >
                        Télécharger
                      </button>
                    </div>
                  </div>
                )}

                {/* Document passeport */}
                {inscription.document_url && (
                  <div className="bg-slate-700/30 rounded-xl p-6">
                    <div className="w-16 h-16 bg-purple-600/20 text-purple-400 rounded-xl flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <h4 className="text-white font-bold text-center mb-2">Photo d'Identité</h4>
                    <div className="flex gap-2 justify-center">
                      <a
                        href={inscription.document_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
                      >
                        Voir
                      </a>
                      <button
                        onClick={() => handleDownload(inscription.document_url, `document_${id}.pdf`)}
                        className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm hover:bg-emerald-700"
                      >
                        Télécharger
                      </button>
                    </div>
                  </div>
                )}

                {/* Preuve paiement */}
                {inscription.preuve_url && (
                  <div className="bg-slate-700/30 rounded-xl p-6">
                    <div className="w-16 h-16 bg-amber-600/20 text-amber-400 rounded-xl flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <h4 className="text-white font-bold text-center mb-2">Preuve de paiement</h4>
                    <div className="flex gap-2 justify-center">
                      <a
                        href={inscription.preuve_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
                      >
                        Voir
                      </a>
                      <button
                        onClick={() => handleDownload(inscription.preuve_url, `preuve_${id}.jpg`)}
                        className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm hover:bg-emerald-700"
                      >
                        Télécharger
                      </button>
                    </div>
                  </div>
                )}

                {/* Badge Officiel */}
                {inscription.badge_url && (
                  <div className="bg-slate-700/30 rounded-xl p-6 border-2 border-emerald-500/20">
                    <div className="w-16 h-16 bg-emerald-600/20 text-emerald-400 rounded-xl flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                    </div>
                    <h4 className="text-white font-black text-center mb-2 uppercase tracking-tight">Badge Officiel</h4>
                    <div className="flex gap-2 justify-center">
                      <a
                        href={inscription.badge_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-bold hover:bg-emerald-700"
                      >
                        Voir le Badge
                      </a>
                      <button
                        onClick={() => handleDownload(inscription.badge_url, `badge_${id}.png`)}
                        className="px-4 py-2 bg-slate-600 text-white rounded-lg text-sm font-bold hover:bg-slate-500"
                      >
                        Télécharger
                      </button>
                    </div>
                  </div>
                )}

                {/* Bouton de génération si absent */}
                {!inscription.badge_url && (
                  <div className="bg-slate-700/30 rounded-xl p-6 border-2 border-blue-500/20 text-center">
                    <div className="w-12 h-12 bg-blue-600/20 text-blue-400 rounded-xl flex items-center justify-center mx-auto mb-4">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <h4 className="text-white font-bold mb-4">Badge non généré</h4>
                    <button
                      onClick={() => handleSendBadge()}
                      className="px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-900/20"
                    >
                      ➕ GÉNÉRER & ENVOYER LE BADGE
                    </button>
                  </div>
                )}

                {/* QR Code */}
                {inscription.qr_url && !inscription.badge_path && (
                  <div className="bg-slate-700/30 rounded-xl p-6">
                    <div className="w-16 h-16 bg-emerald-600/20 text-emerald-400 rounded-xl flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                      </svg>
                    </div>
                    <h4 className="text-white font-bold text-center mb-2">QR Code</h4>
                    <div className="flex gap-2 justify-center">
                      <a
                        href={inscription.qr_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
                      >
                        Voir
                      </a>
                      <button
                        onClick={() => handleDownload(inscription.qr_url, `qr_${id}.png`)}
                        className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm hover:bg-emerald-700"
                      >
                        Télécharger
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const InfoRow: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div>
    <p className="text-slate-400 text-sm">{label}</p>
    <p className="text-white font-medium mt-1">{value || 'Non renseigné'}</p>
  </div>
);

export default InscriptionDetails;