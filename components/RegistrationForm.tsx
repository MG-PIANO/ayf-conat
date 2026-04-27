import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { API_URL } from '../constants';
import { wortispayService, type PaymentRequest } from '../services/wortispay.service';
import CountrySelect, { COUNTRY_DATA } from './CountrySelect';

const RegistrationForm: React.FC = () => {
  const { t, language } = useLanguage();
  const [registrationType, setRegistrationType] = useState<'selection' | 'nation' | 'individuel'>('selection');
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    // Type d'inscription
    type_inscription: '',

    // Informations Nation
    nom_pays: '',
    nom_president_national: '',
    email_officiel: '',
    whatsapp_officiel: '',
    adresse_siege: '',
    site_web: '',

    // Identité complète
    nom: '',
    prenom: '',
    sexe: '',
    date_naissance: '',
    nationalite: '',
    type_piece_identite: 'passeport',
    numero_piece_identite: '',
    date_expiration_piece: '',

    // Coordonnées
    pays_residence: '',
    ville_residence: '',
    telephone_principal: '',
    whatsapp_identique: true,
    whatsapp_autre: '',
    email: '',
    adresse_complete: '',

    // Photo passeport
    photo_passeport: null as File | null,

    // FGBMFI
    est_membre_fgbmfi: false,
    nation_fgbmfi: '',
    chapitre_appartenance: '',
    fonction_fgbmfi: '',
    autre_fonction: '',

    // Profil professionnel
    profession_principale: '',
    entreprise: '',
    secteur_activite: '',
    poste_occupe: '',
    niveau_responsabilite: '',

    // Logistique
    date_arrivee: '',
    date_depart: '',
    assistance_hebergement: false,
    allergies_alimentaires: '',
    besoin_medical: '',
    urgence_nom: '',
    urgence_telephone: '',
    urgence_lien: '',

    // Visa
    statut_visa: '',
    procedure_visa_entamee: false,
    besoin_lettre_invitation: false,

    // Consentements
    autorisation_images: false,
    acceptation_stockage_donnees: false,
    acceptation_visibilite_qr: false,

    // Documents existants
    document_passeport: null as File | null,
    service_conciergerie: false,
    recevoir_infos: false,
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('bank_transfer');
  const [paymentType, setPaymentType] = useState<'momo' | 'card' | 'bank'>('bank');
  const [proofOfPayment, setProofOfPayment] = useState<File | null>(null);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [inscriptionId, setInscriptionId] = useState<number | null>(null);
  const [finalizing, setFinalizing] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);

  // États pour le paiement mobile
  const [showMobilePayment, setShowMobilePayment] = useState(false);
  const [mobileOperator, setMobileOperator] = useState<'airtel' | 'mtn'>('airtel');
  const [mobileNumber, setMobileNumber] = useState('');
  const [processingPayment, setProcessingPayment] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<{ transactionId?: string; status?: string }>({});


  // Test de connexion API au montage
  useEffect(() => {
    const testAPIConnection = async () => {
      try {
        console.log('🧪 Test de connexion à l\'API Wortispay...');
        // @ts-ignore - accès temporaire pour test
        const token = await wortispayService['getAccessToken']();
        console.log('✅ Token obtenu avec succès:', token);
      } catch (error) {
        console.error('❌ Échec du test de connexion:', error);
        setMessage({
          text: language === 'fr'
            ? 'Erreur de connexion à l\'API de paiement. Contactez l\'administrateur.'
            : 'Payment API connection error. Contact administrator.',
          type: 'error'
        });
      }
    };

    if (process.env.NODE_ENV === 'development') {
      testAPIConnection();
    }

    // Détection élargie du retour de paiement Wortis
    const urlParams = new URLSearchParams(window.location.search);
    const status = urlParams.get('status');
    const transid = urlParams.get('transid') || urlParams.get('transID') || urlParams.get('transaction_id');
    const amount = urlParams.get('amount');
    const ref = urlParams.get('ref') || urlParams.get('reference');

    // Get persisted data
    const storedId = localStorage.getItem('ayf_inscription_id');
    const storedType = localStorage.getItem('ayf_registration_type') as any;

    if (storedId && !inscriptionId) {
      console.log('🔄 Restauration de l\'ID d\'inscription depuis localStorage:', storedId);
      setInscriptionId(parseInt(storedId));
      if (storedType) setRegistrationType(storedType);
    }

    // Détection : soit status success, soit un ID de transaction Wortis (WP...), soit les paramètres de carte (amount + transid)
    const isWortisSuccess = (status && status.toLowerCase() === 'success') || 
                           (transid && (transid.includes('WP') || transid.length > 5)) ||
                           (amount && urlParams.get('description') === 'Paiement');

    if (isWortisSuccess) {
      setMessage({
        text: language === 'fr' 
          ? 'Paiement confirmé ! Finalisation de votre inscription en cours...' 
          : 'Payment confirmed! Finalizing your registration...',
        type: 'success'
      });
      
      const finalId = inscriptionId || (storedId ? parseInt(storedId) : null);
      
      const finalizeCardPayment = async () => {
        try {
          // Extraire l'ID depuis la ref si finalId est nul (ex: ...CARD-96)
          let idToUpdate = finalId;
          if (!idToUpdate && ref) {
            const matches = ref.match(/(\d+)$/);
            if (matches) idToUpdate = parseInt(matches[1]);
          }

          if (!idToUpdate) {
            console.log('⚠️ Impossible de finaliser : ID introuvable dans la session ou la référence.');
            return;
          }

          console.log('✅ Finalisation automatique du paiement pour ID:', idToUpdate);
          
          await fetch(`${API_URL}/update_payment_status.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              inscription_id: idToUpdate,
              transaction_id: transid || ref || 'VISA_CARD'
            })
          });

          // Nettoyage storage
          localStorage.removeItem('ayf_inscription_id');
          localStorage.removeItem('ayf_registration_type');
          
          // Finalisation UI
          setTimeout(() => setCurrentStep(3), 1500);
        } catch (err) {
          console.error('Erreur lors de la finalisation manuelle:', err);
          // On passe quand même à l'étape 3 car le paiement est confirmé visuellement
          setCurrentStep(3);
        }
      };

      finalizeCardPayment();
    } else if (status && status.toLowerCase() === 'error') {
      setMessage({
        text: language === 'fr' 
          ? 'Le paiement par carte a échoué. Veuillez réessayer.' 
          : 'Card payment failed. Please try again.',
        type: 'error'
      });
      localStorage.removeItem('ayf_inscription_id');
    }
  }, [language, inscriptionId, registrationType]);

  // COORDONNÉES BANCAIRES
  const bankDetails = {
    bankName: "ECOBANK CONGO",
    accountHolder: "FGBMFI CONGO",
    rib: "55",
    reference: "AYF-CONAT-INSCRIPTION"
  };

  // Fonctions FGBMFI
  const fgbmfiFunctions = [
    'Président', 'Vice-président', 'Secrétaire', 'Trésorier',
    'Responsable Jeunesse', 'Responsable Ladies', 'Membre', 'Autre'
  ];

  // Secteurs d'activité
  const sectors = [
    'Finance / Banque', 'Commerce', 'Industrie', 'Technologie / Digital',
    'Éducation', 'Santé', 'Administration publique', 'ONG / Humanitaire',
    'Entrepreneur / Indépendant', 'Autre'
  ];

  // Niveaux de responsabilité
  const responsibilityLevels = [
    'Dirigeant / CEO', 'Cadre supérieur', 'Manager',
    'Employé', 'Entrepreneur', 'Consultant', 'Étudiant'
  ];

  // Calcul des frais
  const calculateFees = (isCardPayment = false) => {
    // PRIX DE TEST
    // 50 FCFA pour Mobile Money, 350 FCFA pour Carte
    const totalCFA = isCardPayment ? 350 : 50;
    
    return {
      basePrice: totalCFA, // Affichage test
      totalUSD: totalCFA, 
      totalCFA: totalCFA
    };
  };

  const handleMobilePayment = async () => {
    if (!mobileNumber) {
      setMessage({
        text: language === 'fr' ? 'Veuillez entrer votre numéro' : 'Please enter your number',
        type: 'error'
      });
      return;
    }

    const cleanedNumber = mobileNumber.replace(/\s+/g, '').replace(/[^0-9]/g, '');

    if (!cleanedNumber.match(/^(04|05|06)\d{7}$/)) {
      setMessage({
        text: language === 'fr' ? 'Numéro invalide' : 'Invalid number',
        type: 'error'
      });
      return;
    }

    setProcessingPayment(true);
    setMessage({ text: '', type: '' });

    try {
      const fees = calculateFees(false);
      const rawReference = registrationType === 'nation'
        ? `AYF-CONAT-NATION-${inscriptionId || Date.now()}`
        : `AYF-CONAT-INDIV-${inscriptionId || Date.now()}`;

      // Airtel requires strictly alphanumeric reference (no hyphens)
      const reference = rawReference.replace(/-/g, '');

      const paymentData = {
        operator: mobileOperator,
        clientkey: "wortis",
        tel: cleanedNumber,
        montant: fees.totalCFA,
        reference: reference,
        devis: "XAF",
        description: (registrationType === 'nation'
          ? `Inscription Nation - ${formData.nom_pays}`
          : `Inscription Individuelle - ${formData.prenom} ${formData.nom}`).substring(0, 100),
        url_callback: `${API_URL}/wortispay_callback.php`,
        callback_url: `${API_URL}/wortispay_callback.php`,
        type: 'Paiement'
      };

      console.log('🚀 Envoi paiement:', paymentData);

      const result = await wortispayService.initiatePayment(paymentData);
      console.log('📦 Résultat brut:', result);

      // Check if the API returned a failure even with HTTP 200
      const isFailed = result?.response?.success === false || result?.success === false;

      const transactionId =
        result?.response?.transID ||
        result?.response?.data?.transaction?.id ||
        result?.transID ||
        result?.response?.id_wp ||
        result?.id_wp ||
        (isFailed ? 'FAILED' : `TEMP-${Date.now()}`);

      const transactionStatus =
        result?.response?.status ||
        result?.response?.data?.transaction?.status ||
        (isFailed ? 'FAILED' : 'PENDING');

      setPaymentStatus({
        transactionId: transactionId,
        status: transactionStatus
      });

      if (isFailed) {
        const errorMsg = result?.response?.status?.message || result?.message || (language === 'fr' ? 'Échec de l\'initiation' : 'Initiation failed');
        setMessage({ text: errorMsg, type: 'error' });

        // ✅ Enregistrer l'échec immédiat d'initiation
        if (inscriptionId) {
          fetch(`${API_URL}/record_transaction.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              inscription_id: inscriptionId,
              transaction_id: transactionId,
              statut: 'echoue',
              montant: fees.totalCFA,
              telephone: cleanedNumber,
              operateur: mobileOperator,
              reference: reference,
              type_inscription: registrationType
            })
          }).catch(e => console.error('Erreur record initiation échouée:', e));
        }
        return;
      }

      setMessage({
        text: language === 'fr' ? 'Paiement initié. Veuillez vérifier votre téléphone.' : 'Payment initiated. Please check your phone.',
        type: 'success'
      });

      // ✅ Enregistrer l'état EN ATTENTE dès l'initiation
      if (inscriptionId) {
        fetch(`${API_URL}/record_transaction.php`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            inscription_id: inscriptionId,
            transaction_id: transactionId,
            statut: 'en_attente',
            montant: fees.totalCFA,
            telephone: cleanedNumber,
            operateur: mobileOperator,
            reference: reference,
            type_inscription: registrationType
          })
        }).catch(e => console.error('Erreur record initiation:', e));
      }

      if (transactionId !== 'FAILED') {
        checkPaymentStatusPeriodically(transactionId);
      }

    } catch (error: any) {
      console.error('💥 Erreur:', error);
      setMessage({
        text: error.message || (language === 'fr' ? 'Erreur de paiement' : 'Payment error'),
        type: 'error'
      });
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleCardPayment = async () => {
    setProcessingPayment(true);
    setMessage({ text: '', type: '' });

    const fees = calculateFees(true);
    const reference = registrationType === 'nation'
      ? `AYF-CONAT-NATION-CARD-${inscriptionId || Date.now()}`
      : `AYF-CONAT-INDIV-CARD-${inscriptionId || Date.now()}`;

    // Get appropriate phone number based on registration type
    const phoneNumber = registrationType === 'nation'
      ? (formData.whatsapp_officiel || '000000000')
      : (formData.telephone_principal || '000000000');

    try {

      const paymentData = {
        clientkey: "wortis",
        tel: phoneNumber.replace(/\s+/g, ''),
        montant: fees.totalCFA,
        reference: reference,
        devis: "XAF",
        description: registrationType === 'nation'
          ? `Inscription Nation (Card) - ${formData.nom_pays}`
          : `Inscription Individuelle (Card) - ${formData.prenom} ${formData.nom}`,
        url_success: `${window.location.origin}${window.location.pathname}?status=success&ref=${reference}`,
        url_error: `${window.location.origin}${window.location.pathname}?status=error`,
        url_callback: `${API_URL}/wortispay_callback.php`,
        callback_url: `${API_URL}/wortispay_callback.php`,
        type: 'Paiement'
      };

      console.log('🚀 Envoi paiement par carte:', paymentData);
      
      // Persist ID and type before redirect
      if (inscriptionId) {
        localStorage.setItem('ayf_inscription_id', inscriptionId.toString());
        localStorage.setItem('ayf_registration_type', registrationType);
      }

      const result = await wortispayService.initiateCardPayment(paymentData);
      console.log('📦 Résultat carte:', result);

      // ✅ Enregistrer en_attente dès que la carte est initiée (avant redirection)
      if (inscriptionId) {
        fetch(`${API_URL}/record_transaction.php`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            inscription_id: inscriptionId,
            transaction_id: result?.response?.transID || result?.response?.id_wp || `CB-${Date.now()}`,
            statut: 'en_attente',
            montant: fees.totalCFA,
            telephone: phoneNumber,
            operateur: 'CB',
            reference: reference,
            type_inscription: registrationType
          })
        }).catch(e => console.error('Erreur record CB initiation:', e));
      }

      if (result?.response?.gateway_url) {
        window.location.href = result.response.gateway_url;
        return;
      }

      // Si l'API retourne une URL de redirection
      if (result?.response?.data?.url) {
        window.location.href = result.response.data.url;
        return;
      }

      setMessage({
        text: language === 'fr'
          ? 'Succès ! Redirection vers l\'interface de paiement...'
          : 'Success! Redirecting to payment interface...',
        type: 'success'
      });

    } catch (error: any) {
      console.error('💥 Erreur carte:', error);
      setMessage({
        text: error.message || (language === 'fr' ? 'Erreur de paiement par carte' : 'Card payment error'),
        type: 'error'
      });

      // ✅ Enregistrer l'échec de la carte
      if (inscriptionId) {
        fetch(`${API_URL}/record_transaction.php`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            inscription_id: inscriptionId,
            transaction_id: `CB-FAILED-${Date.now()}`,
            statut: 'echoue',
            montant: fees.totalCFA,
            telephone: phoneNumber,
            operateur: 'CB',
            reference: reference,
            type_inscription: registrationType
          })
        }).catch(e => console.error('Erreur record CB échec:', e));
      }
    } finally {
      setProcessingPayment(false);
    }
  };

  const checkPaymentStatusPeriodically = async (transactionId: string) => {
    let attempts = 0;
    const maxAttempts = 30; // 5 minutes (30 * 10 seconds)

    const checkInterval = setInterval(async () => {
      try {
        console.log(`🔍 Vérification du statut (${attempts + 1}/${maxAttempts})...`);

        const status = await wortispayService.checkPaymentStatus(mobileOperator, transactionId);
        console.log('📊 Statut reçu:', status);

        const rawStatus =
          status?.response?.data?.transaction?.status ||
          status?.data?.transaction?.status ||
          status?.response?.status ||
          status?.status ||
          'PENDING';
        const transactionStatus = (typeof rawStatus === 'string') ? rawStatus : (rawStatus?.message || 'PENDING');
        console.log('✅ Statut identifié:', transactionStatus);

        const isSuccess = ['Success.', 'SUCCESS', 'success', 'VALIDE', 'SUCCESSFUL', 'successful', 'PAYE', 'TS'].includes(transactionStatus);
        const isFailed = ['FAILED', 'Fail', 'failed', 'REJECTED', 'CANCELLED', 'DECLINED'].includes(transactionStatus);
        const isPending = ['PENDING', 'TIP', 'IN_PROGRESS', 'WAITING'].includes(transactionStatus);

        if (isSuccess) {
          clearInterval(checkInterval);
          setPaymentStatus({ transactionId, status: 'SUCCESS' });
          
          setMessage({
            text: language === 'fr'
              ? 'Paiement confirmé avec succès !'
              : 'Payment confirmed successfully!',
            type: 'success'
          });
          
          // Send success email
          if (inscriptionId) {
            const confirmPayment = async () => {
              try {
                console.log('🔄 Mise à jour du statut paiement en BD (ID:', inscriptionId, ')...');

                // ✅ Enregistrer dans transactions_paiement
                fetch(`${API_URL}/record_transaction.php`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    inscription_id: inscriptionId,
                    transaction_id: transactionId,
                    statut: 'reussi',
                    montant: calculateFees(false).totalCFA,
                    telephone: mobileNumber,
                    operateur: mobileOperator,
                    reference: registrationType === 'nation'
                      ? `AYFCONATNATION${inscriptionId}`
                      : `AYFCONATINDIV${inscriptionId}`,
                    type_inscription: registrationType
                  })
                }).catch(e => console.error('Erreur record transaction:', e));

                const updateRes = await fetch(`${API_URL}/update_payment_status.php`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    inscription_id: inscriptionId,
                    transaction_id: transactionId
                  })
                });

                const updateData = await updateRes.json();
                if (updateData.success) {
                    await fetch(`${API_URL}/send_confirmation.php`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        inscription_id: inscriptionId,
                        nom_complet: registrationType === 'nation' ? formData.nom_president_national : `${formData.prenom} ${formData.nom}`,
                        email: registrationType === 'nation' ? formData.email_officiel : formData.email,
                        type_inscription: registrationType,
                        status: 'success'
                      })
                    });
                }
              } catch (e) {
                console.error('Erreur confirmation paiement:', e);
              }
            };
            confirmPayment();
          }

          setTimeout(() => {
            setCurrentStep(3);
          }, 2000);
          return;
        } else if (isFailed) {
          clearInterval(checkInterval);
          setPaymentStatus({ transactionId, status: 'FAILED' });
          setMessage({
            text: language === 'fr' ? 'Le paiement a échoué ou a été refusé.' : 'Payment failed or rejected.',
            type: 'error'
          });

          // ✅ Enregistrer la transaction ÉCHOUÉE dans la base de données
          if (inscriptionId) {
            fetch(`${API_URL}/record_transaction.php`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                inscription_id: inscriptionId,
                transaction_id: transactionId,
                statut: 'echoue',
                montant: calculateFees(false).totalCFA,
                telephone: mobileNumber,
                operateur: mobileOperator,
                reference: registrationType === 'nation'
                  ? `AYFCONATNATION${inscriptionId}`
                  : `AYFCONATINDIV${inscriptionId}`,
                type_inscription: registrationType
              })
            }).catch(e => console.error('Erreur enregistrement transaction échouée:', e));

            // Envoyer email d'échec
            fetch(`${API_URL}/send_confirmation.php`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                inscription_id: inscriptionId,
                nom_complet: registrationType === 'nation' ? formData.nom_president_national : `${formData.prenom} ${formData.nom}`,
                email: registrationType === 'nation' ? formData.email_officiel : formData.email,
                type_inscription: registrationType,
                status: 'failure'
              })
            }).catch(e => console.error('Erreur email échec:', e));
          }
          return;
        } else if (isPending) {
          setMessage({
            text: language === 'fr'
              ? '⌛ En attente de validation... Merci de confirmer l\'opération sur votre téléphone.'
              : '⌛ Waiting for validation... Please confirm the operation on your phone.',
            type: 'info'
          });
          console.log('⏳ Statut en attente/progrès:', transactionStatus);
        } else {
          console.log(`⏳ Statut en attente/progrès: ${transactionStatus}`);
        }

        attempts++;
        if (attempts >= maxAttempts) {
          clearInterval(checkInterval);
          setMessage({
            text: language === 'fr'
              ? 'Le paiement n\'a pas été confirmé. Vérifiez votre téléphone ou réessayez.'
              : 'Payment not confirmed. Check your phone or try again.',
            type: 'warning'
          });

          // ✅ Enregistrer le TIMEOUT comme en_attente dans la base
          if (inscriptionId) {
            fetch(`${API_URL}/record_transaction.php`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                inscription_id: inscriptionId,
                transaction_id: transactionId,
                statut: 'en_attente',
                montant: calculateFees(false).totalCFA,
                telephone: mobileNumber,
                operateur: mobileOperator,
                reference: registrationType === 'nation'
                  ? `AYFCONATNATION${inscriptionId}`
                  : `AYFCONATINDIV${inscriptionId}`,
                type_inscription: registrationType
              })
            }).catch(e => console.error('Erreur record timeout:', e));

            // Send failure/timeout email
            fetch(`${API_URL}/send_confirmation.php`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                inscription_id: inscriptionId,
                nom_complet: registrationType === 'nation' ? formData.nom_president_national : `${formData.prenom} ${formData.nom}`,
                email: registrationType === 'nation' ? formData.email_officiel : formData.email,
                type_inscription: registrationType,
                status: 'failure'
              })
            }).catch(e => console.error('Erreur email échec (timeout):', e));
          }
        }
      } catch (error) {
        console.error('Erreur vérification:', error);
      }
    }, 10000);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;

    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else if (type === 'radio') {
      setFormData(prev => ({ ...prev, [name]: value }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: string) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const isPhoto = field === 'photo_passeport';
      const maxSize = isPhoto ? 2 * 1024 * 1024 : 10 * 1024 * 1024; // 2MB for photo, 10MB for docs

      if (file.size > maxSize) {
        setMessage({
          text: language === 'fr'
            ? `Fichier trop volumineux. Max ${isPhoto ? '2Mo' : '10Mo'}`
            : `File too large. Max ${isPhoto ? '2MB' : '10MB'}`,
          type: 'error'
        });
        e.target.value = ''; // Reset input
        return;
      }

      setFormData(prev => ({ ...prev, [field]: file }));
      setMessage({ text: '', type: '' }); // Clear any previous error
    }
  };

  // Garder handleProofUpload SIMPLE - seulement stocker le fichier en mémoire
  const handleProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
      const maxSize = 5 * 1024 * 1024;

      if (!validTypes.includes(file.type)) {
        setMessage({
          text: language === 'fr'
            ? 'Format de fichier non supporté. Formats acceptés: JPG, PNG, PDF'
            : 'File format not supported. Accepted formats: JPG, PNG, PDF',
          type: 'error'
        });
        return;
      }

      if (file.size > maxSize) {
        setMessage({
          text: language === 'fr'
            ? 'Fichier trop volumineux. Taille maximale: 5MB'
            : 'File too large. Maximum size: 5MB',
          type: 'error'
        });
        return;
      }

      // Simplement stocker le fichier dans l'état - PAS d'upload immédiat
      setProofOfPayment(file);
      setMessage({
        text: language === 'fr'
          ? 'Preuve de paiement sélectionnée avec succès'
          : 'Proof of payment selected successfully',
        type: 'success'
      });
    }
  };

  // uploadProofToServer utilise upload_proof.php (qui existe dans ton projet)
  const uploadProofToServer = async (): Promise<boolean> => {
    if (!proofOfPayment || !inscriptionId) {
      setMessage({
        text: language === 'fr'
          ? 'Veuillez sélectionner une preuve de paiement'
          : 'Please select a proof of payment',
        type: 'error'
      });
      return false;
    }

    setUploadingProof(true);

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('preuve_paiement', proofOfPayment);
      formDataToSend.append('inscription_id', inscriptionId.toString());

      // Utiliser upload_proof.php qui existe dans ton projet
      const response = await fetch(`${API_URL}/upload_proof.php`, {
        method: 'POST',
        body: formDataToSend,
      });

      const result = await response.json();

      if (result.success) {
        setMessage({
          text: language === 'fr'
            ? 'Preuve de paiement enregistrée avec succès'
            : 'Proof of payment saved successfully',
          type: 'success'
        });
        return true;
      } else {
        setMessage({
          text: result.message || (language === 'fr' ? 'Erreur lors de l\'enregistrement' : 'Error during registration'),
          type: 'error'
        });
        return false;
      }
    } catch (error) {
      setMessage({
        text: language === 'fr' ? 'Erreur de connexion au serveur' : 'Server connection error',
        type: 'error'
      });
      console.error('Erreur:', error);
      return false;
    } finally {
      setUploadingProof(false);
    }
  };

  const generateQRCode = async (): Promise<string | null> => {
    if (!inscriptionId) return null;

    try {
      const qrData = {
        id: inscriptionId,
        nom: formData.nom,
        prenom: formData.prenom,
        pays: formData.pays_residence,
        fonction: formData.fonction_fgbmfi || 'Membre',
        entreprise: formData.entreprise || '',
        email: formData.email
      };

      const response = await fetch(`${API_URL}/generate_qr.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inscription_id: inscriptionId,
          data: qrData,
          save_to_file: true
        }),
      });

      const result = await response.json();

      if (result.success && result.qr_url) {
        setQrCodeUrl(result.qr_url);
        return result.qr_url;
      }
      return null;
    } catch (error) {
      console.error('Erreur génération QR code:', error);
      return null;
    }
  };

  const sendConfirmationEmail = async (qrUrl?: string): Promise<boolean> => {
    if (registrationType === 'nation') {
      if (!inscriptionId || !formData.email_officiel) {
        console.error("Informations manquantes pour l'envoi de l'email nation:", {
          inscriptionId,
          email_officiel: formData.email_officiel
        });
        setMessage({
          text: language === 'fr'
            ? 'Informations manquantes pour l\'envoi de l\'email'
            : 'Missing information for email sending',
          type: 'error'
        });
        return false;
      }
    } else {
      if (!inscriptionId || !formData.email) {
        console.error("Informations manquantes pour l'envoi de l'email individuel:", {
          inscriptionId,
          email: formData.email
        });
        setMessage({
          text: language === 'fr'
            ? 'Informations manquantes pour l\'envoi de l\'email'
            : 'Missing information for email sending',
          type: 'error'
        });
        return false;
      }
    }

    try {
      const emailData = {
        nom_complet: registrationType === 'nation'
          ? formData.nom_president_national
          : `${formData.prenom} ${formData.nom}`,
        email: registrationType === 'nation'
          ? formData.email_officiel
          : formData.email,
        inscription_id: inscriptionId,
        type_inscription: registrationType,
        qr_code_url: qrUrl || null,
        data: {
          nom: formData.nom,
          prenom: formData.prenom,
          pays: formData.pays_residence,
          fonction: formData.fonction_fgbmfi || 'Membre',
          entreprise: formData.entreprise || ''
        }
      };

      const response = await fetch(`${API_URL}/send_confirmation.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(emailData),
      });

      if (!response.ok) {
        const text = await response.text();
        console.error('Réponse non-OK:', response.status, text);
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      console.log("Réponse de l'envoi d'email:", result);

      if (result.success) {
        console.log("Email envoyé avec succès");
        return true;
      } else {
        console.error("Erreur d'envoi d'email:", result.message);
        setMessage({
          text: result.message || (language === 'fr'
            ? 'Erreur lors de l\'envoi de l\'email'
            : 'Error sending email'),
          type: 'warning'
        });
        return false;
      }
    } catch (error) {
      console.error('Erreur détaillée envoi email:', error);
      setMessage({
        text: language === 'fr'
          ? 'Erreur de connexion au serveur pour l\'envoi d\'email'
          : 'Server connection error for email sending',
        type: 'error'
      });
      return false;
    }
  };

  const handleCompleteRegistration = async () => {
    if (selectedPaymentMethod === 'bank_transfer' && !proofOfPayment) {
      setMessage({
        text: language === 'fr'
          ? 'Veuillez sélectionner une preuve de paiement'
          : 'Please select a proof of payment',
        type: 'error'
      });
      return;
    }

    setFinalizing(true);
    setMessage({ text: '', type: '' });

    try {
      if (selectedPaymentMethod === 'bank_transfer') {
        setMessage({
          text: language === 'fr'
            ? 'Envoi de la preuve de paiement...'
            : 'Sending proof of payment...',
          type: 'info'
        });
        const proofUploaded = await uploadProofToServer();

        if (!proofUploaded) {
          setFinalizing(false);
          return;
        }
      } else {
        const response = await fetch(`${API_URL}/update_payment_status.php`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            inscription_id: inscriptionId,
            transaction_id: paymentStatus.transactionId,
            methode_paiement: 'mobile_money'
          })
        });
      }

      let qrUrl = null;
      if (registrationType === 'individuel') {
        setMessage({
          text: language === 'fr'
            ? 'Génération de votre QR code...'
            : 'Generating your QR code...',
          type: 'info'
        });
        qrUrl = await generateQRCode();
      }

      setMessage({
        text: language === 'fr'
          ? 'Envoi de l\'email de confirmation...'
          : 'Sending confirmation email...',
        type: 'info'
      });

      const emailSent = await sendConfirmationEmail(qrUrl || undefined);

      if (emailSent) {
        console.log("Email envoyé, passage à l'étape de confirmation");
        setCurrentStep(3); // On passe à l'étape finale (3/3)
        setMessage({
          text: registrationType === 'nation'
            ? (language === 'fr'
              ? 'Inscription nation finalisée ! Un email a été envoyé à l\'adresse officielle.'
              : 'Nation registration completed! An email has been sent to the official address.')
            : (language === 'fr'
              ? 'Inscription finalisée ! Un email de confirmation avec votre QR code vous a été envoyé.'
              : 'Registration completed! A confirmation email with your QR code has been sent to you.'),
          type: 'success'
        });
      } else {
        console.warn("L'email n'a pas pu être envoyé mais l'inscription est enregistrée");
        setMessage({
          text: language === 'fr'
            ? 'Inscription enregistrée mais email non envoyé. Contactez-nous.'
            : 'Registration saved but email not sent. Contact us.',
          type: 'warning'
        });
        setCurrentStep(3); // On passe quand même à l'étape finale
      }

    } catch (error) {
      console.error('Erreur finale:', error);
      setMessage({
        text: language === 'fr' ? 'Erreur lors de la finalisation' : 'Error during finalization',
        type: 'error'
      });
    } finally {
      setFinalizing(false);
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    setMessage({ text: '', type: '' });

    const formDataToSend = new FormData();

    formDataToSend.append('type_inscription', registrationType);
    formDataToSend.append('langue', language);

    const getLocalizedCountry = (enName: string) => {
      const country = COUNTRY_DATA.find(c => c.en === enName);
      if (!country) return enName;
      return language === 'fr' ? country.fr : country.en;
    };

    Object.keys(formData).forEach(key => {
      if (key === 'type_inscription') return; // Déjà ajouté au début

      const value = formData[key as keyof typeof formData];
      let finalValue = value;

      // Traduction des pays à la volée pour la BD et l'admin
      if ((key === 'nom_pays' || key === 'pays_residence' || key === 'nation_fgbmfi') && typeof value === 'string' && value) {
        finalValue = getLocalizedCountry(value);
      }

      // Handle DD/MM/YYYY formatted dates conversion to YYYY-MM-DD for backend
      if (key === 'date_naissance' && typeof finalValue === 'string' && finalValue.includes('/')) {
        const parts = finalValue.split('/');
        if (parts.length === 3 && parts[2].length === 4) {
          formDataToSend.append(key, `${parts[2]}-${parts[1]}-${parts[0]}`);
          return;
        }
      }

      // Check if value is a File (using multiple checks for robustness)
      if (finalValue && (finalValue instanceof File || (finalValue as any).size !== undefined)) {
        formDataToSend.append(key, finalValue as File);
      } else if (typeof finalValue === 'boolean') {
        formDataToSend.append(key, finalValue ? '1' : '0');
      } else if (finalValue !== null && finalValue !== undefined && finalValue !== '') {
        formDataToSend.append(key, String(finalValue));
      }
    });

    try {
      const url = `${API_URL}/inscription.php`;
      console.log('📡 Envoi de l\'inscription à :', url);

      const response = await fetch(url, {
        method: 'POST',
        body: formDataToSend,
      });

      if (!response.ok) {
        const text = await response.text();
        console.error('❌ Erreur API :', response.status, text);
        throw new Error(`Erreur API: ${response.status} sur ${url}`);
      }

      const result = await response.json();

      if (result.success) {
        setInscriptionId(result.data.id);

        if (registrationType === 'individuel') {
          setCurrentStep(2);
          setMessage({
            text: language === 'fr'
              ? 'Informations enregistrées ! Veuillez procéder au paiement.'
              : 'Information saved! Please proceed to payment.',
            type: 'success'
          });
        } else {
          setCurrentStep(2);
          setMessage({
            text: language === 'fr'
              ? 'Informations nation enregistrées !'
              : 'Nation information saved!',
            type: 'success'
          });
        }
      } else {
        setMessage({
          text: result.message || (language === 'fr' ? 'Une erreur est survenue' : 'An error occurred'),
          type: 'error'
        });
      }
    } catch (error) {
      setMessage({
        text: language === 'fr' ? 'Erreur de connexion au serveur' : 'Server connection error',
        type: 'error'
      });
      console.error('Erreur:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderTypeSelection = () => (
    <div className="text-center py-8 sm:py-12 md:py-24 px-4 sm:px-6 space-y-6 sm:space-y-8 md:space-y-12 max-w-5xl mx-auto">
      <div className="max-w-2xl mx-auto">
        <h2 className="text-2xl sm:text-3xl md:text-5xl font-black text-white mb-4 sm:mb-6 leading-tight">
          {language === 'fr' ? "Type d'Inscription" : "Registration Type"}
        </h2>
        <p className="text-sm sm:text-base md:text-xl text-slate-400 font-medium">
          {language === 'fr'
            ? "Veuillez sélectionner le type d'inscription qui vous correspond pour continuer."
            : 'Please select the registration type that fits your profile to continue.'}
        </p>
      </div>

      {/* Version mobile : cartes centrées */}
      <div className="block sm:hidden space-y-6 max-w-xs mx-auto">
        {/* Individuel - Mobile */}
        <div
          onClick={() => setRegistrationType('individuel')}
          className="bg-gradient-to-br from-emerald-900/40 to-teal-900/40 backdrop-blur-sm rounded-3xl p-8 cursor-pointer transform transition-all hover:scale-105 active:scale-95 border-2 border-emerald-500/20 hover:border-emerald-400 text-center flex flex-col items-center"
        >
          <div className="w-20 h-20 bg-emerald-600/20 text-emerald-400 rounded-2xl flex items-center justify-center mb-4">
            <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
            </svg>
          </div>
          <h3 className="text-2xl font-black text-white mb-2">
            {language === 'fr' ? 'Individuel' : 'Individual'}
          </h3>
          <p className="text-emerald-300 text-sm mb-4">
            {language === 'fr'
              ? 'Pour les participants individuels'
              : 'For individual participants'}
          </p>
          <div className="bg-emerald-500 text-white font-black px-6 py-2 rounded-full text-lg shadow-lg shadow-emerald-500/20">100 $</div>
        </div>

        {/* Nation - Mobile */}
        <div
          onClick={() => setRegistrationType('nation')}
          className="bg-gradient-to-br from-blue-900/40 to-indigo-900/40 backdrop-blur-sm rounded-3xl p-8 cursor-pointer transform transition-all hover:scale-105 active:scale-95 border-2 border-blue-500/20 hover:border-blue-400 text-center flex flex-col items-center"
        >
          <div className="w-20 h-20 bg-blue-600/20 text-blue-400 rounded-2xl flex items-center justify-center mb-4">
            <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 2a8 8 0 100 16 8 8 0 000-16zm0 14a6 6 0 110-12 6 6 0 010 12z" clipRule="evenodd" />
            </svg>
          </div>
          <h3 className="text-2xl font-black text-white mb-2">
            {language === 'fr' ? 'Nation' : 'Nation'}
          </h3>
          <p className="text-blue-300 text-sm mb-4">
            {language === 'fr'
              ? 'participation des nations pour soutenir et accompagner cet événement'
              : 'participation of nations to support and accompany this event'}
          </p>
          <div className="bg-blue-600 text-white font-black px-6 py-2 rounded-full text-lg shadow-lg shadow-blue-600/20">5 000 $</div>
        </div>
      </div>

      {/* Version tablette/desktop : cartes en ligne (row) */}
      <div className="hidden sm:flex flex-row justify-center gap-6 md:gap-12 max-w-5xl mx-auto">
        {/* Individuel */}
        <div
          onClick={() => setRegistrationType('individuel')}
          className="flex-1 max-w-[400px] bg-gradient-to-br from-emerald-900/30 to-teal-900/30 backdrop-blur-sm rounded-[2rem] p-10 md:p-12 cursor-pointer transform transition-all hover:scale-105 hover:shadow-2xl border-2 border-emerald-500/10 hover:border-emerald-400 text-center flex flex-col items-center group"
        >
          <div className="w-24 h-24 bg-emerald-600/20 text-emerald-400 rounded-[1.5rem] flex items-center justify-center mb-8 group-hover:bg-emerald-600/30 transition-colors">
            <svg className="w-12 h-12" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
            </svg>
          </div>
          <h3 className="text-2xl md:text-4xl font-black text-white mb-4">
            {language === 'fr' ? 'Individuel' : 'Individual'}
          </h3>
          <p className="text-emerald-300/80 text-base md:text-lg mb-8 leading-relaxed">
            {language === 'fr'
              ? 'Idéal pour tout participant souhaitant assister à la convention à titre personnel.'
              : 'Ideal for any participant wishing to attend the convention in a personal capacity.'}
          </p>
          <div className="mt-auto text-emerald-400 font-black text-3xl md:text-5xl tracking-tighter">100 $</div>
        </div>

        {/* Nation */}
        <div
          onClick={() => setRegistrationType('nation')}
          className="flex-1 max-w-[400px] bg-gradient-to-br from-blue-900/30 to-indigo-900/30 backdrop-blur-sm rounded-[2rem] p-10 md:p-12 cursor-pointer transform transition-all hover:scale-105 hover:shadow-2xl border-2 border-blue-500/10 hover:border-blue-400 text-center flex flex-col items-center group"
        >
          <div className="w-24 h-24 bg-blue-600/20 text-blue-400 rounded-[1.5rem] flex items-center justify-center mb-8 group-hover:bg-blue-600/30 transition-colors">
            <svg className="w-12 h-12" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 2a8 8 0 100 16 8 8 0 000-16zm0 14a6 6 0 110-12 6 6 0 010 12z" clipRule="evenodd" />
            </svg>
          </div>
          <h3 className="text-2xl md:text-4xl font-black text-white mb-4">
            {language === 'fr' ? 'Nation' : 'Nation'}
          </h3>
          <p className="text-blue-300/80 text-base md:text-lg mb-8 leading-relaxed">
            {language === 'fr'
              ? 'participation des nations pour soutenir et accompagner cet événement'
              : 'participation of nations to support and accompany this event'}
          </p>
          <div className="mt-auto text-emerald-400 font-black text-3xl md:text-5xl tracking-tighter">5 000 $</div>
        </div>
      </div>
    </div>
  );


  const renderNationForm = () => (
    <div className="space-y-6 md:space-y-8">
      <h3 className="text-xl md:text-2xl font-black text-white mb-4 md:mb-6">
        {language === 'fr'
          ? (formData.nom_pays.toLowerCase().includes('congo') ? 'INSCRIPTION CONGO' : 'INSCRIPTION NATION')
          : (formData.nom_pays.toLowerCase().includes('congo') ? 'CONGO REGISTRATION' : 'NATION REGISTRATION')}
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        <div className="md:col-span-2">
          <label className="block text-xs md:text-sm font-bold text-slate-300 mb-1 md:mb-2">
            {language === 'fr' ? 'Nom du Pays' : 'Country Name'} <span className="text-red-500">*</span>
          </label>
          <CountrySelect
            name="nom_pays"
            value={formData.nom_pays}
            onChange={handleChange}
            required
            placeholder={language === 'fr' ? 'Rechercher votre pays...' : 'Search your country...'}
          />
        </div>

        <div>
          <label className="block text-xs md:text-sm font-bold text-slate-300 mb-1 md:mb-2">
            {language === 'fr' ? 'Nom du Président National' : 'National President Name'} <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            name="nom_president_national"
            value={formData.nom_president_national}
            onChange={handleChange}
            className="w-full bg-slate-900 border border-white/10 rounded-xl p-3 md:p-4 text-sm md:text-base text-white focus:ring-2 focus:ring-blue-600 outline-none"
            required
          />
        </div>

        <div>
          <label className="block text-xs md:text-sm font-bold text-slate-300 mb-1 md:mb-2">
            {language === 'fr' ? 'Email Officiel' : 'Official Email'} <span className="text-red-500">*</span>
          </label>
          <input
            type="email"
            name="email_officiel"
            value={formData.email_officiel}
            onChange={handleChange}
            className="w-full bg-slate-900 border border-white/10 rounded-xl p-3 md:p-4 text-sm md:text-base text-white focus:ring-2 focus:ring-blue-600 outline-none"
            required
          />
        </div>

        <div>
          <label className="block text-xs md:text-sm font-bold text-slate-300 mb-1 md:mb-2">
            WhatsApp Officiel <span className="text-red-500">*</span>
          </label>
          <input
            type="tel"
            name="whatsapp_officiel"
            value={formData.whatsapp_officiel}
            onChange={handleChange}
            className="w-full bg-slate-900 border border-white/10 rounded-xl p-3 md:p-4 text-sm md:text-base text-white focus:ring-2 focus:ring-blue-600 outline-none"
            placeholder="+242 XX XXX XXX"
            required
          />
        </div>

        <div>
          <label className="block text-xs md:text-sm font-bold text-slate-300 mb-1 md:mb-2">
            {language === 'fr' ? 'Adresse du Siège' : 'Headquarters Address'}
          </label>
          <input
            type="text"
            name="adresse_siege"
            value={formData.adresse_siege}
            onChange={handleChange}
            className="w-full bg-slate-900 border border-white/10 rounded-xl p-3 md:p-4 text-sm md:text-base text-white focus:ring-2 focus:ring-blue-600 outline-none"
          />
        </div>

        <div>
          <label className="block text-xs md:text-sm font-bold text-slate-300 mb-1 md:mb-2">
            Site Web
          </label>
          <input
            type="url"
            name="site_web"
            value={formData.site_web}
            onChange={handleChange}
            className="w-full bg-slate-900 border border-white/10 rounded-xl p-3 md:p-4 text-sm md:text-base text-white focus:ring-2 focus:ring-blue-600 outline-none"
            placeholder="https://"
          />
        </div>
      </div>

      <div className="pt-6 md:pt-8 border-t border-white/5 flex flex-col sm:flex-row justify-between gap-4">
        <button
          onClick={() => setRegistrationType('selection')}
          className="px-6 md:px-8 py-3 md:py-4 text-sm md:text-base text-slate-400 font-bold hover:text-white transition-colors order-2 sm:order-1"
        >
          ← {language === 'fr' ? 'Retour' : 'Back'}
        </button>

        <button
          onClick={handleSubmit}
          disabled={!formData.nom_pays || !formData.nom_president_national || !formData.email_officiel || !formData.whatsapp_officiel || loading}
          className={`px-8 md:px-10 py-3 md:py-4 rounded-xl font-black shadow-lg transition-all transform text-sm md:text-base order-1 sm:order-2 ${!formData.nom_pays || !formData.nom_president_national || !formData.email_officiel || !formData.whatsapp_officiel || loading
            ? 'bg-gray-600 cursor-not-allowed'
            : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/20 hover:scale-105'
            }`}
        >
          {loading ? (language === 'fr' ? 'ENREGISTREMENT...' : 'SAVING...') : (language === 'fr' ? 'Enregistrer' : 'Save')}
        </button>
      </div>
    </div>
  );

  const renderNationPayment = () => {
    const fees = calculateFees();

    return (
      <div className="space-y-6 md:space-y-8">
        <div className="text-center py-8 md:py-12">
          <div className="w-16 h-16 md:w-24 md:h-24 bg-blue-600/20 text-blue-400 rounded-full flex items-center justify-center mx-auto mb-4 md:mb-6">
            <svg className="w-8 h-8 md:w-12 md:h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
          <h3 className="text-xl md:text-3xl font-black text-white mb-2 md:mb-4">
            {language === 'fr' ? 'Informations Nation Enregistrées !' : 'Nation Information Saved!'}
          </h3>
          <p className="text-sm md:text-lg text-slate-400 max-w-md mx-auto mb-6 md:mb-10">
            {language === 'fr'
              ? 'Les informations de votre nation ont été enregistrées. Veuillez procéder au paiement.'
              : 'Your nation information has been saved. Please proceed with payment.'}
          </p>

          <div className="p-4 md:p-8 bg-slate-900/50 rounded-xl md:rounded-2xl border border-slate-700 max-w-2xl mx-auto">
            <h4 className="text-xl md:text-2xl font-black text-white mb-4 md:mb-6 text-center">
              {language === 'fr' ? 'Paiement Nation' : 'Nation Payment'}
            </h4>

            <div className="space-y-4 md:space-y-6">
              <div className="p-4 md:p-6 bg-slate-800/50 rounded-xl">
                <h5 className="text-base md:text-lg font-bold text-white mb-3 md:mb-4">
                  {language === 'fr' ? 'Détails du montant' : 'Amount Details'}
                </h5>
                <div className="space-y-2 md:space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs md:text-base text-slate-300">
                      {language === 'fr' ? 'Inscription Nation' : 'Nation Registration'}
                    </span>
                    <span className="text-sm md:text-base text-white font-bold">${fees.basePrice.toFixed(2)}</span>
                  </div>

                  <div className="border-t border-white/10 mt-3 md:mt-4 pt-3 md:pt-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm md:text-lg text-slate-300 font-bold">
                        {language === 'fr' ? 'Total à payer' : 'Total to pay'}
                      </span>
                      <span className="text-base md:text-2xl text-white font-black">
                        {selectedPaymentMethod === 'mobile_money' ? (
                          `${fees.totalCFA.toLocaleString()} XAF`
                        ) : (
                          `$${fees.totalUSD.toFixed(2)}`
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3 md:space-y-4">
                <div className="p-4 md:p-6 bg-gradient-to-br from-slate-900 to-slate-800 rounded-xl md:rounded-2xl border-2 border-emerald-500/20">
                  <h6 className="text-base md:text-xl text-white font-bold mb-4 md:mb-6 text-center border-b border-emerald-500/30 pb-3 md:pb-4">
                    {language === 'fr' ? 'Coordonnées Bancaires' : 'Bank Details'}
                  </h6>
                  <div className="space-y-3 md:space-y-4">
                    <div className="flex flex-col xs:flex-row justify-between items-start xs:items-center gap-1 xs:gap-0">
                      <span className="text-xs md:text-sm text-slate-400">
                        {language === 'fr' ? 'Banque :' : 'Bank :'}
                      </span>
                      <span className="text-xs md:text-sm text-white font-bold">{bankDetails.bankName}</span>
                    </div>
                    <div className="flex flex-col xs:flex-row justify-between items-start xs:items-center gap-1 xs:gap-0">
                      <span className="text-xs md:text-sm text-slate-400">
                        {language === 'fr' ? 'Bénéficiaire :' : 'Account Holder :'}
                      </span>
                      <span className="text-xs md:text-sm text-white font-bold">{bankDetails.accountHolder}</span>
                    </div>
                    <div className="flex flex-col xs:flex-row justify-between items-start xs:items-center gap-1 xs:gap-0">
                      <span className="text-xs md:text-sm text-slate-400">RIB :</span>
                      <span className="text-xs md:text-sm text-white font-mono break-all select-all bg-slate-900/50 px-2 py-1 rounded-lg">
                        {bankDetails.rib}
                      </span>
                    </div>

                    <div className="mt-4 md:mt-6 p-3 md:p-4 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                      <div className="flex flex-col xs:flex-row justify-between items-start xs:items-center gap-2">
                        <span className="text-xs md:text-sm text-slate-300 font-bold">
                          {language === 'fr' ? 'Référence :' : 'Reference :'}
                        </span>
                        <span className="text-sm md:text-lg text-emerald-400 font-black tracking-wider break-all">
                          AYF-CONAT-NATION-{inscriptionId || 'XXXX'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 md:p-6 bg-slate-800/50 rounded-xl md:rounded-2xl border-2 border-dashed border-slate-600">
                  <div className="w-10 h-10 md:w-12 md:h-12 bg-emerald-500/20 text-emerald-400 rounded-xl flex items-center justify-center mx-auto mb-3 md:mb-4">
                    <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path>
                    </svg>
                  </div>
                  <h6 className="text-sm md:text-base text-white font-bold mb-1 md:mb-2 text-center">
                    {language === 'fr' ? 'Preuve de paiement' : 'Proof of payment'} <span className="text-red-500">*</span>
                  </h6>
                  <p className="text-xs text-slate-400 mb-3 md:mb-4 text-center">
                    {language === 'fr'
                      ? 'Téléchargez une capture d\'écran ou une photo de votre reçu/avis de virement'
                      : 'Upload a screenshot or photo of your receipt/transfer advice'}
                  </p>
                  <input
                    type="file"
                    id="proof-nation"
                    onChange={handleProofUpload}
                    accept=".jpg,.jpeg,.png,.pdf"
                    className="hidden"
                  />
                  <label htmlFor="proof-nation" className="block">
                    <div className={`py-2 md:py-3 px-4 md:px-6 rounded-xl text-center cursor-pointer transition-all text-xs md:text-sm ${proofOfPayment ? 'bg-emerald-500/20 border border-emerald-500/30 text-emerald-400' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}>
                      {proofOfPayment
                        ? (language === 'fr' ? 'FICHIER SÉLECTIONNÉ' : 'FILE SELECTED')
                        : (language === 'fr' ? 'TÉLÉCHARGER UNE PREUVE' : 'UPLOAD PROOF')}
                    </div>
                  </label>
                  {proofOfPayment && (
                    <p className="mt-2 md:mt-3 text-xs text-emerald-400 text-center truncate max-w-full px-2">
                      {proofOfPayment.name} ({(proofOfPayment.size / 1024).toFixed(2)} KB)
                    </p>
                  )}
                </div>

                <button
                  onClick={handleCompleteRegistration}
                  disabled={!proofOfPayment || finalizing}
                  className={`w-full mt-4 md:mt-6 py-3 md:py-4 rounded-xl font-bold transition-all text-xs md:text-sm ${!proofOfPayment ? 'bg-gray-600 cursor-not-allowed' : 'bg-emerald-500 hover:bg-emerald-600 text-white'}`}
                >
                  {finalizing
                    ? (language === 'fr' ? 'FINALISATION EN COURS...' : 'FINALIZING...')
                    : (language === 'fr' ? 'VALIDER LE PAIEMENT' : 'VALIDATE PAYMENT')}
                </button>
              </div>

              {/* Bloc d'assistance WhatsApp pour les nations */}
              <div className="mt-6 p-4 bg-blue-600/10 border border-blue-600/30 rounded-2xl flex items-center gap-4 transition-all hover:bg-blue-600/20">
                <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center text-white shrink-0 shadow-lg">
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 448 512">
                    <path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.7 17.7 69.3 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.1 0-65.6-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-5.5-2.8-23.2-8.5-44.2-27.1-16.4-14.6-27.4-32.6-30.6-38.2-3.2-5.6-.3-8.6 2.5-11.3 2.5-2.5 5.6-6.5 8.3-9.7 2.8-3.2 3.7-5.5 5.5-9.3 1.9-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 13.2 5.8 23.5 9.2 31.6 11.8 13.3 4.2 25.4 3.6 35 2.2 10.7-1.5 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z" />
                  </svg>
                </div>
                <div className="flex-grow">
                  <p className="text-white font-black text-sm md:text-base leading-tight">
                    {language === 'fr' ? 'Besoin d\'assistance pour le paiement ?' : 'Need payment assistance?'}
                  </p>
                  <a
                    href="https://wa.me/242066040900?text=Bonjour%20nous%20avons%20un%20problème%20avec%20le%20paiement%20nation%20CONAT%202026"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-400 font-bold text-xs md:text-sm hover:text-blue-300 transition-colors flex items-center gap-2"
                  >
                    {language === 'fr' ? 'Contactez-nous sur WhatsApp' : 'Contact us on WhatsApp'}
                  </a>
                </div>
              </div>

              <div className="mt-4 md:mt-6 p-3 md:p-4 bg-blue-600/10 rounded-xl border border-blue-600/20">
                <p className="text-xs text-slate-400 text-center">
                  <svg className="w-3 h-3 md:w-4 md:h-4 inline-block mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" clipRule="evenodd" />
                  </svg>
                  {language === 'fr'
                    ? 'Paiement 100% sécurisé • Toutes les transactions sont cryptées'
                    : '100% secure payment • All transactions are encrypted'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 md:mt-10">
            <button
              onClick={() => setCurrentStep(2)}
              className="px-4 md:px-6 py-2 md:py-3 text-xs md:text-sm text-slate-400 hover:text-white transition-colors"
            >
              ← {language === 'fr' ? 'Retour' : 'Back'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderNationConfirmation = () => (
    <div className="text-center py-8 md:py-16 px-4 space-y-6 md:space-y-8">
      <div className="w-20 h-20 md:w-32 md:h-32 bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-full flex items-center justify-center mx-auto mb-4 md:mb-8">
        <svg className="w-12 h-12 md:w-20 md:h-20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
        </svg>
      </div>

      <h3 className="text-2xl md:text-4xl font-black text-white">
        {language === 'fr' ? 'Nation Enregistrée !' : 'Nation Registered!'}
      </h3>

      <div className="max-w-2xl mx-auto">
        <p className="text-sm md:text-xl text-slate-300 mb-4 md:mb-6">
          {language === 'fr'
            ? 'Les informations de votre nation ont été enregistrées. Un email de confirmation a été envoyé à :'
            : 'Your nation\'s information has been saved. A confirmation email has been sent to:'}
        </p>
        <p className="text-lg md:text-2xl font-bold text-blue-400 break-all px-4">{formData.email_officiel}</p>

        <div className="mt-6 md:mt-8 p-4 md:p-6 bg-slate-800/50 rounded-xl md:rounded-2xl border border-slate-700">
          <p className="text-xs md:text-sm text-slate-400 mb-3 md:mb-4">
            {language === 'fr'
              ? 'Notre équipe vous contactera sous 48h pour finaliser les modalités de participation de votre nation.'
              : 'Our team will contact you within 48 hours to finalize your nation\'s participation details.'}
          </p>
          <p className="text-sm md:text-base text-white font-bold break-all">
            {language === 'fr' ? 'Référence :' : 'Reference:'} CONAT-NATION-{inscriptionId}
          </p>
        </div>
      </div>

      <div className="pt-6 md:pt-10">
        <button
          onClick={() => {
            setRegistrationType('selection');
            setCurrentStep(1);
            setFormData({
              type_inscription: '',
              nom_pays: '', nom_president_national: '', email_officiel: '', whatsapp_officiel: '', adresse_siege: '', site_web: '',
              nom: '', prenom: '', sexe: '', date_naissance: '', nationalite: '', type_piece_identite: 'passeport', numero_piece_identite: '', date_expiration_piece: '',
              pays_residence: '', ville_residence: '', telephone_principal: '', whatsapp_identique: true, whatsapp_autre: '', email: '', adresse_complete: '',
              photo_passeport: null,
              est_membre_fgbmfi: false, nation_fgbmfi: '', chapitre_appartenance: '', fonction_fgbmfi: '', autre_fonction: '',
              profession_principale: '', entreprise: '', secteur_activite: '', poste_occupe: '', niveau_responsabilite: '',
              date_arrivee: '', date_depart: '', assistance_hebergement: false, allergies_alimentaires: '', besoin_medical: '',
              urgence_nom: '', urgence_telephone: '', urgence_lien: '',
              statut_visa: '', procedure_visa_entamee: false, besoin_lettre_invitation: false,
              autorisation_images: false, acceptation_stockage_donnees: false, acceptation_visibilite_qr: false,
              document_passeport: null, service_conciergerie: false,
            });
            setProofOfPayment(null);
            setInscriptionId(null);
            setMessage({ text: '', type: '' });
            setMobileNumber('');
            setPaymentStatus({});
          }}
          className="px-6 md:px-10 py-3 md:py-4 bg-gradient-to-r from-blue-600 to-emerald-500 hover:from-blue-700 hover:to-emerald-600 text-white font-black rounded-xl shadow-lg transition-all hover:scale-105 text-sm md:text-base"
        >
          {language === 'fr' ? 'RETOUR À L\'ACCUEIL' : 'BACK TO HOME'}
        </button>
      </div>
    </div>
  );

  const renderSimplifiedIndividualForm = () => (
    <div className="space-y-6 md:space-y-8">
      <h3 className="text-xl md:text-2xl font-black text-white mb-4 md:mb-6">
        {language === 'fr' ? 'FORMULAIRE D’INSCRIPTION' : 'REGISTRATION FORM'}
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        <div>
          <label className="block text-xs md:text-sm font-bold text-slate-300 mb-1 md:mb-2">
            {language === 'fr' ? 'Nom' : 'Last Name'} <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            name="nom"
            value={formData.nom}
            onChange={handleChange}
            className="w-full bg-slate-900 border border-white/10 rounded-xl p-3 md:p-4 text-sm md:text-base text-white focus:ring-2 focus:ring-blue-600 outline-none"
            required
          />
        </div>

        <div>
          <label className="block text-xs md:text-sm font-bold text-slate-300 mb-1 md:mb-2">
            {language === 'fr' ? 'Prénom' : 'First Name'} <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            name="prenom"
            value={formData.prenom}
            onChange={handleChange}
            className="w-full bg-slate-900 border border-white/10 rounded-xl p-3 md:p-4 text-sm md:text-base text-white focus:ring-2 focus:ring-blue-600 outline-none"
            required
          />
        </div>

        <div>
          <label className="block text-xs md:text-sm font-bold text-slate-300 mb-1 md:mb-2">
            {language === 'fr' ? 'Numéro de téléphone' : 'Phone Number'} <span className="text-red-500">*</span>
          </label>
          <input
            type="tel"
            name="telephone_principal"
            value={formData.telephone_principal}
            onChange={handleChange}
            className="w-full bg-slate-900 border border-white/10 rounded-xl p-3 md:p-4 text-sm md:text-base text-white focus:ring-2 focus:ring-blue-600 outline-none"
            placeholder="+242 XX XXX XXX"
            required
          />
        </div>

        <div>
          <label className="block text-xs md:text-sm font-bold text-slate-300 mb-1 md:mb-2">
            {language === 'fr' ? 'Adresse email' : 'Email Address'} <span className="text-red-500">*</span>
          </label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            className="w-full bg-slate-900 border border-white/10 rounded-xl p-3 md:p-4 text-sm md:text-base text-white focus:ring-2 focus:ring-blue-600 outline-none"
            required
          />
        </div>

        <div>
          <label className="block text-xs md:text-sm font-bold text-slate-300 mb-1 md:mb-2">
            {language === 'fr' ? 'Pays' : 'Country'} <span className="text-red-500">*</span>
          </label>
          <CountrySelect
            name="pays_residence"
            value={formData.pays_residence}
            onChange={handleChange}
            required
          />
        </div>

        <div>
          <label className="block text-xs md:text-sm font-bold text-slate-300 mb-1 md:mb-2">
            {language === 'fr' ? 'Position dans la communauté (Facultatif)' : 'Position in the community (Optional)'}
          </label>
          <input
            type="text"
            name="fonction_fgbmfi"
            value={formData.fonction_fgbmfi}
            onChange={handleChange}
            className="w-full bg-slate-900 border border-white/10 rounded-xl p-3 md:p-4 text-sm md:text-base text-white focus:ring-2 focus:ring-blue-600 outline-none"
            placeholder={language === 'fr' ? 'Ex: Membre, Président, etc.' : 'Ex: Member, President, etc.'}
          />
        </div>

        <div className="md:col-span-2">
          <label className="flex items-center gap-3 p-4 bg-slate-900/50 rounded-xl border border-white/5 cursor-pointer hover:bg-slate-900 transition-colors">
            <input
              type="checkbox"
              name="recevoir_infos"
              checked={formData.recevoir_infos}
              onChange={handleChange}
              className="w-5 h-5 rounded border-white/10 bg-slate-800 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-sm md:text-base text-slate-300">
              {language === 'fr' ? 'Je souhaite recevoir des informations par email.' : 'I wish to receive information by email.'}
            </span>
          </label>
        </div>
      </div>

      <div className="pt-6 md:pt-8 border-t border-white/5 flex flex-col sm:flex-row justify-between gap-4">
        <button
          onClick={() => setRegistrationType('selection')}
          className="px-6 md:px-8 py-3 md:py-4 text-sm md:text-base text-slate-400 font-bold hover:text-white transition-colors order-2 sm:order-1"
        >
          ← {language === 'fr' ? 'Retour' : 'Back'}
        </button>

        <button
          onClick={handleSubmit}
          disabled={!formData.nom || !formData.prenom || !formData.telephone_principal || !formData.email || !formData.pays_residence || loading}
          className={`px-8 md:px-10 py-3 md:py-4 rounded-xl font-black shadow-lg transition-all transform text-sm md:text-base order-1 sm:order-2 ${!formData.nom || !formData.prenom || !formData.telephone_principal || !formData.email || !formData.pays_residence || loading
            ? 'bg-gray-600 cursor-not-allowed'
            : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/20 hover:scale-105'
            }`}
        >
          {loading ? (language === 'fr' ? 'ENREGISTREMENT...' : 'SAVING...') : (language === 'fr' ? 'Enregistrer' : 'Save')}
        </button>
      </div>
    </div>
  );

  const renderIndividualFGBMFIForm = () => null;
  const renderIndividualProfessionalForm = () => null;
  const renderIndividualLogisticsForm = () => null;
  const renderIndividualVisaForm = () => null;
  const renderIndividualConsentForm = () => null;



  const renderIndividualPaymentForm = () => {
    const fees = calculateFees();

    return (
      <div className="space-y-6 md:space-y-8">
        <div className="text-center py-8 md:py-12">
          <div className="w-16 h-16 md:w-24 md:h-24 bg-emerald-600/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-4 md:mb-6">
            <svg className="w-8 h-8 md:w-12 md:h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
          <h3 className="text-xl md:text-3xl font-black text-white mb-2 md:mb-4">
            {language === 'fr' ? 'Informations Enregistrées !' : 'Information Saved!'}
          </h3>
          <p className="text-sm md:text-lg text-slate-400 max-w-md mx-auto mb-6 md:mb-10">
            {language === 'fr'
              ? 'Vos informations ont été enregistrées. Veuillez procéder au paiement.'
              : 'Your information has been saved. Please proceed with payment.'}
          </p>

          <div className="p-4 md:p-8 bg-slate-900/50 rounded-xl md:rounded-2xl border border-slate-700 max-w-2xl mx-auto">
            <h4 className="text-xl md:text-2xl font-black text-white mb-4 md:mb-6 text-center">
              {language === 'fr' ? 'Paiement Individuel' : 'Individual Payment'}
            </h4>

            <div className="space-y-4 md:space-y-6">
              <div className="p-4 md:p-6 bg-slate-800/50 rounded-xl">
                <h5 className="text-base md:text-lg font-bold text-white mb-3 md:mb-4">
                  {language === 'fr' ? 'Détails du montant' : 'Amount Details'}
                </h5>
                <div className="space-y-2 md:space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs md:text-base text-slate-300">
                      {language === 'fr' ? 'Inscription Individuelle' : 'Individual Registration'}
                    </span>
                    <span className="text-sm md:text-base text-white font-bold">
                      {selectedPaymentMethod === 'mobile_money' ? `${fees.totalCFA.toLocaleString()} FCFA` : `$${fees.basePrice.toFixed(2)}`}
                    </span>
                  </div>

                  <div className="border-t border-white/10 mt-3 md:mt-4 pt-3 md:pt-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm md:text-lg text-slate-300 font-bold">
                        {language === 'fr' ? 'Total à payer' : 'Total to pay'}
                      </span>
                      <span className="text-base md:text-2xl text-white font-black">
                        {selectedPaymentMethod === 'mobile_money'
                          ? `${fees.totalCFA.toLocaleString()} FCFA`
                          : `$${fees.basePrice.toFixed(2)}`}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 md:gap-4 mb-4 md:mb-6">
                <button
                  onClick={() => setSelectedPaymentMethod('bank_transfer')}
                  className={`w-full sm:flex-1 py-1 md:py-3 px-2 md:px-4 rounded-xl font-bold transition-all text-[10px] md:text-sm ${selectedPaymentMethod === 'bank_transfer'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                    }`}
                >
                  {language === 'fr' ? 'Virement Bancaire' : 'Bank Transfer'}
                </button>
                <button
                  onClick={() => setSelectedPaymentMethod('mobile_money')}
                  className={`w-full sm:flex-1 py-1 md:py-3 px-2 md:px-4 rounded-xl font-bold transition-all text-[10px] md:text-sm ${selectedPaymentMethod === 'mobile_money'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                    }`}
                >
                  {language === 'fr' ? 'Mobile Money' : 'Mobile Money'}
                </button>
                <button
                  onClick={() => setSelectedPaymentMethod('card')}
                  className={`w-full sm:flex-1 py-1 md:py-3 px-2 md:px-4 rounded-xl font-bold transition-all text-[10px] md:text-sm ${selectedPaymentMethod === 'card'
                    ? 'bg-blue-500 text-white'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                    }`}
                >
                  {language === 'fr' ? 'Carte Bancaire' : 'Credit Card'}
                </button>
              </div>

              {/* Bloc d'assistance WhatsApp */}
              <div className="p-4 bg-blue-600/10 border border-blue-600/30 rounded-2xl flex items-center gap-4 transition-all hover:bg-blue-600/20">
                <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center text-white shrink-0 shadow-lg">
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 448 512">
                    <path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.7 17.7 69.3 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.1 0-65.6-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-5.5-2.8-23.2-8.5-44.2-27.1-16.4-14.6-27.4-32.6-30.6-38.2-3.2-5.6-.3-8.6 2.5-11.3 2.5-2.5 5.6-6.5 8.3-9.7 2.8-3.2 3.7-5.5 5.5-9.3 1.9-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 13.2 5.8 23.5 9.2 31.6 11.8 13.3 4.2 25.4 3.6 35 2.2 10.7-1.5 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z" />
                  </svg>
                </div>
                <div className="flex-grow">
                  <p className="text-white font-black text-sm md:text-base leading-tight">
                    {language === 'fr' ? 'Besoin d\'assistance ?' : 'Need assistance?'}
                  </p>
                  <a
                    href="https://wa.me/242066040900?text=Bonjour%20j'ai%20un%20problème%20avec%20mon%20paiement%20CONAT%202026"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-400 font-bold text-xs md:text-sm hover:text-blue-300 transition-colors flex items-center gap-2"
                  >
                    {language === 'fr' ? 'Cliquez ici pour nous contacter sur WhatsApp' : 'Click here to contact us on WhatsApp'}
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </a>
                </div>
              </div>

              {selectedPaymentMethod === 'bank_transfer' ? (
                <div className="space-y-3 md:space-y-4">
                  <div className="p-4 md:p-6 bg-gradient-to-br from-slate-900 to-slate-800 rounded-xl md:rounded-2xl border-2 border-emerald-500/20">
                    <h6 className="text-base md:text-xl text-white font-bold mb-4 md:mb-6 text-center border-b border-emerald-500/30 pb-3 md:pb-4">
                      {language === 'fr' ? 'Coordonnées Bancaires' : 'Bank Details'}
                    </h6>
                    <div className="space-y-3 md:space-y-4">
                      <div className="flex flex-col xs:flex-row justify-between items-start xs:items-center gap-1 xs:gap-0">
                        <span className="text-xs md:text-sm text-slate-400">
                          {language === 'fr' ? 'Banque :' : 'Bank :'}
                        </span>
                        <span className="text-xs md:text-sm text-white font-bold">{bankDetails.bankName}</span>
                      </div>
                      <div className="flex flex-col xs:flex-row justify-between items-start xs:items-center gap-1 xs:gap-0">
                        <span className="text-xs md:text-sm text-slate-400">
                          {language === 'fr' ? 'Bénéficiaire :' : 'Account Holder :'}
                        </span>
                        <span className="text-xs md:text-sm text-white font-bold">{bankDetails.accountHolder}</span>
                      </div>
                      <div className="flex flex-col xs:flex-row justify-between items-start xs:items-center gap-1 xs:gap-0">
                        <span className="text-xs md:text-sm text-slate-400">RIB :</span>
                        <span className="text-xs md:text-sm text-white font-mono break-all select-all bg-slate-900/50 px-2 py-1 rounded-lg">
                          {bankDetails.rib}
                        </span>
                      </div>

                      <div className="mt-4 md:mt-6 p-3 md:p-4 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                        <div className="flex flex-col xs:flex-row justify-between items-start xs:items-center gap-2">
                          <span className="text-xs md:text-sm text-slate-300 font-bold">
                            {language === 'fr' ? 'Référence :' : 'Reference :'}
                          </span>
                          <span className="text-sm md:text-lg text-emerald-400 font-black tracking-wider break-all">
                            AYF-CONAT-INDIV-{inscriptionId || 'XXXX'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 md:p-6 bg-slate-800/50 rounded-xl md:rounded-2xl border-2 border-dashed border-slate-600">
                    <div className="w-10 h-10 md:w-12 md:h-12 bg-emerald-500/20 text-emerald-400 rounded-xl flex items-center justify-center mx-auto mb-3 md:mb-4">
                      <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path>
                      </svg>
                    </div>
                    <h6 className="text-sm md:text-base text-white font-bold mb-1 md:mb-2 text-center">
                      {language === 'fr' ? 'Preuve de paiement' : 'Proof of payment'} <span className="text-red-500">*</span>
                    </h6>
                    <p className="text-xs text-slate-400 mb-3 md:mb-4 text-center">
                      {language === 'fr'
                        ? 'Téléchargez une capture d\'écran ou une photo de votre reçu/avis de virement'
                        : 'Upload a screenshot or photo of your receipt/transfer advice'}
                    </p>
                    <input
                      type="file"
                      id="proof"
                      onChange={handleProofUpload}
                      accept=".jpg,.jpeg,.png,.pdf"
                      className="hidden"
                    />
                    <label htmlFor="proof" className="block">
                      <div className={`py-2 md:py-3 px-4 md:px-6 rounded-xl text-center cursor-pointer transition-all text-xs md:text-sm ${proofOfPayment ? 'bg-emerald-500/20 border border-emerald-500/30 text-emerald-400' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}>
                        {proofOfPayment
                          ? (language === 'fr' ? 'FICHIER SÉLECTIONNÉ' : 'FILE SELECTED')
                          : (language === 'fr' ? 'TÉLÉCHARGER UNE PREUVE' : 'UPLOAD PROOF')}
                      </div>
                    </label>
                    {proofOfPayment && (
                      <p className="mt-2 md:mt-3 text-xs text-emerald-400 text-center truncate max-w-full px-2">
                        {proofOfPayment.name} ({(proofOfPayment.size / 1024).toFixed(2)} KB)
                      </p>
                    )}
                  </div>

                  <button
                    onClick={handleCompleteRegistration}
                    disabled={!proofOfPayment || finalizing}
                    className={`w-full mt-4 md:mt-6 py-3 md:py-4 rounded-xl font-bold transition-all text-xs md:text-sm ${!proofOfPayment ? 'bg-gray-600 cursor-not-allowed' : 'bg-emerald-500 hover:bg-emerald-600 text-white'}`}
                  >
                    {finalizing
                      ? (language === 'fr' ? 'FINALISATION EN COURS...' : 'FINALIZING...')
                      : (language === 'fr' ? 'VALIDER LE PAIEMENT' : 'VALIDATE PAYMENT')}
                  </button>
                </div>
              ) : selectedPaymentMethod === 'card' ? (
                <div className="space-y-4 md:space-y-6">
                  <div className="p-4 md:p-6 bg-gradient-to-br from-slate-900 to-slate-800 rounded-xl md:rounded-2xl border-2 border-blue-500/20">
                    <h6 className="text-base md:text-xl text-white font-bold mb-4 md:mb-6 text-center border-b border-blue-500/30 pb-3 md:pb-4">
                      {language === 'fr' ? 'Paiement par Carte Visa/Mastercard' : 'Visa/Mastercard Payment'}
                    </h6>

                    <div className="p-3 md:p-4 bg-slate-900/50 rounded-xl mb-4 md:mb-6">
                      <div className="flex justify-between items-center">
                        <span className="text-xs md:text-sm text-slate-400">
                          {language === 'fr' ? 'Montant à payer :' : 'Amount to pay:'}
                        </span>
                        <span className="text-sm md:text-xl text-white font-black">
                          ${fees.totalUSD.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <p className="text-sm text-slate-400 mb-6 text-center">
                      {language === 'fr'
                        ? "Vous allez être redirigé vers notre interface sécurisée pour finaliser votre paiement par carte."
                        : "You will be redirected to our secure interface to finalize your card payment."}
                    </p>

                    <button
                      onClick={handleCardPayment}
                      disabled={processingPayment}
                      className={`w-full py-3 md:py-4 rounded-xl font-bold transition-all text-xs md:text-sm ${processingPayment
                        ? 'bg-gray-600 cursor-not-allowed'
                        : 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/20'
                        }`}
                    >
                      {processingPayment
                        ? (language === 'fr' ? 'REDIRECTION...' : 'REDIRECTING...')
                        : (language === 'fr' ? 'PAYER PAR CARTE' : 'PAY BY CARD')}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 md:space-y-6">
                  <div className="p-4 md:p-6 bg-gradient-to-br from-slate-900 to-slate-800 rounded-xl md:rounded-2xl border-2 border-emerald-500/20">
                    <h6 className="text-base md:text-xl text-white font-bold mb-4 md:mb-6 text-center border-b border-emerald-500/30 pb-3 md:pb-4">
                      {language === 'fr' ? 'Paiement Mobile Money' : 'Mobile Money Payment'}
                    </h6>

                    <div className="flex flex-col sm:flex-row gap-2 md:gap-4 mb-4 md:mb-6">
                      <button
                        onClick={() => setMobileOperator('airtel')}
                        className={`w-full sm:flex-1 py-2 md:py-4 rounded-xl font-bold transition-all text-xs md:text-sm ${mobileOperator === 'airtel'
                          ? 'bg-red-600 text-white'
                          : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                          }`}
                      >
                        Airtel Money
                      </button>
                      <button
                        onClick={() => setMobileOperator('mtn')}
                        className={`w-full sm:flex-1 py-2 md:py-4 rounded-xl font-bold transition-all text-xs md:text-sm ${mobileOperator === 'mtn'
                          ? 'bg-yellow-600 text-white'
                          : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                          }`}
                      >
                        MoMo (MTN)
                      </button>
                    </div>

                    <div className="mb-4 md:mb-6">
                      <label className="block text-xs md:text-sm font-bold text-slate-300 mb-1 md:mb-2">
                        {language === 'fr' ? 'Numéro de téléphone' : 'Phone number'} <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="tel"
                        value={mobileNumber}
                        onChange={(e) => setMobileNumber(e.target.value)}
                        placeholder="05 XX XX XX ou 06 XX XX XX"
                        className="w-full bg-slate-900 border border-white/10 rounded-xl p-3 md:p-4 text-sm md:text-base text-white focus:ring-2 focus:ring-emerald-600 outline-none"
                        disabled={processingPayment}
                      />
                      <p className="mt-1 md:mt-2 text-xs text-slate-500">
                        {language === 'fr'
                          ? 'Format: 05XXXXXXXX ou 06XXXXXXXX (9 chiffres)'
                          : 'Format: 05XXXXXXXX or 06XXXXXXXX (9 digits)'}
                      </p>
                    </div>

                    <div className="p-3 md:p-4 bg-slate-900/50 rounded-xl mb-4 md:mb-6">
                      <div className="flex justify-between items-center">
                        <span className="text-xs md:text-sm text-slate-400">
                          {language === 'fr' ? 'Montant à payer :' : 'Amount to pay:'}
                        </span>
                        <span className="text-sm md:text-xl text-white font-black">
                          {fees.totalCFA.toLocaleString()} XAF
                        </span>
                      </div>
                    </div>

                    {paymentStatus.transactionId && (
                      <div className="p-3 md:p-4 bg-blue-600/10 rounded-xl mb-4 md:mb-6">
                        <p className="text-xs md:text-sm text-blue-400 break-all">
                          {language === 'fr'
                            ? `Transaction ID: ${paymentStatus.transactionId}`
                            : `Transaction ID: ${paymentStatus.transactionId}`}
                        </p>
                        <p className="text-xs text-slate-400 mt-2">
                          {language === 'fr'
                            ? 'En attente de confirmation sur votre téléphone...'
                            : 'Waiting for confirmation on your phone...'}
                        </p>
                      </div>
                    )}

                    <button
                      onClick={handleMobilePayment}
                      disabled={!mobileNumber || processingPayment}
                      className={`w-full py-3 md:py-4 rounded-xl font-bold transition-all text-xs md:text-sm ${!mobileNumber || processingPayment
                        ? 'bg-gray-600 cursor-not-allowed'
                        : 'bg-emerald-500 hover:bg-emerald-600 text-white'
                        }`}
                    >
                      {processingPayment
                        ? (language === 'fr' ? 'TRAITEMENT EN COURS...' : 'PROCESSING...')
                        : (language === 'fr' ? 'PAYER PAR MOBILE MONEY' : 'PAY WITH MOBILE MONEY')}
                    </button>

                    <div className="mt-4 md:mt-6 p-3 md:p-4 bg-slate-800/50 rounded-xl">
                      <p className="text-xs text-slate-400 text-center">
                        <svg className="w-3 h-3 md:w-4 md:h-4 inline-block mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" clipRule="evenodd" />
                        </svg>
                        {language === 'fr'
                          ? 'Vous recevrez une notification sur votre téléphone pour confirmer le paiement'
                          : 'You will receive a notification on your phone to confirm the payment'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-4 md:mt-6 p-3 md:p-4 bg-blue-600/10 rounded-xl border border-blue-600/20">
                <p className="text-xs text-slate-400 text-center">
                  <svg className="w-3 h-3 md:w-4 md:h-4 inline-block mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" clipRule="evenodd" />
                  </svg>
                  {language === 'fr'
                    ? 'Paiement 100% sécurisé • Toutes les transactions sont cryptées'
                    : '100% secure payment • All transactions are encrypted'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 md:mt-10">
            <button
              onClick={() => setCurrentStep(1)}
              className="px-4 md:px-6 py-2 md:py-3 text-xs md:text-sm text-slate-400 hover:text-white transition-colors"
            >
              ← {language === 'fr' ? 'Retour' : 'Back'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderIndividualConfirmation = () => (
    <div className="text-center py-8 md:py-12 px-4 space-y-6 md:space-y-8">
      <div className="w-20 h-20 md:w-32 md:h-32 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto">
        <svg className="w-12 h-12 md:w-20 md:h-20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
        </svg>
      </div>

      <h3 className="text-2xl md:text-4xl font-black text-white">
        {language === 'fr' ? 'Inscription Confirmée !' : 'Registration Confirmed!'}
      </h3>

      <div className="max-w-2xl mx-auto space-y-4 md:space-y-6">
        <p className="text-sm md:text-xl text-slate-300">
          {language === 'fr'
            ? 'Votre inscription a été enregistrée avec succès. Un email de confirmation a été envoyé à :'
            : 'Your registration has been successfully recorded. A confirmation email has been sent to:'}
        </p>
        <p className="text-lg md:text-2xl font-bold text-emerald-400 break-all px-4">{formData.email}</p>

        <div className="p-4 md:p-8 bg-slate-800/50 rounded-xl md:rounded-2xl border border-slate-700">
          <h4 className="text-sm md:text-base text-white font-bold mb-3 md:mb-4">
            {language === 'fr' ? 'Informations de votre Badge :' : 'Your Badge Information:'}
          </h4>
          <div className="grid grid-cols-2 gap-3 md:gap-4 text-left">
            <div>
              <p className="text-xs text-slate-400">Nom</p>
              <p className="text-sm md:text-base text-white font-bold break-words">{formData.prenom} {formData.nom}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Pays</p>
              <p className="text-sm md:text-base text-white font-bold break-words">{formData.pays_residence}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Fonction</p>
              <p className="text-sm md:text-base text-white font-bold break-words">{formData.fonction_fgbmfi || 'Participant'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Profession</p>
              <p className="text-sm md:text-base text-white font-bold break-words">{formData.profession_principale || '-'}</p>
            </div>
          </div>
        </div>

        <p className="text-xs md:text-sm text-slate-400">
          {language === 'fr'
            ? 'Veuillez vérifier votre boîte de réception (et vos spams). Si vous avez payé, votre badge est en pièce jointe.'
            : 'Please check your inbox (and spam folder). If you have paid, your badge is attached.'}
        </p>
      </div>

      <div className="pt-6 md:pt-10">
        <button
          onClick={() => {
            setRegistrationType('selection');
            setCurrentStep(1);
            setFormData({
              type_inscription: '',
              nom_pays: '', nom_president_national: '', email_officiel: '', whatsapp_officiel: '', adresse_siege: '', site_web: '',
              nom: '', prenom: '', sexe: '', date_naissance: '', nationalite: '', type_piece_identite: 'passeport', numero_piece_identite: '', date_expiration_piece: '',
              pays_residence: '', ville_residence: '', telephone_principal: '', whatsapp_identique: true, whatsapp_autre: '', email: '', adresse_complete: '',
              photo_passeport: null,
              est_membre_fgbmfi: false, nation_fgbmfi: '', chapitre_appartenance: '', fonction_fgbmfi: '', autre_fonction: '',
              profession_principale: '', entreprise: '', secteur_activite: '', poste_occupe: '', niveau_responsabilite: '',
              date_arrivee: '', date_depart: '', assistance_hebergement: false, allergies_alimentaires: '', besoin_medical: '',
              urgence_nom: '', urgence_telephone: '', urgence_lien: '',
              statut_visa: '', procedure_visa_entamee: false, besoin_lettre_invitation: false,
              autorisation_images: false, acceptation_stockage_donnees: false, acceptation_visibilite_qr: false,
              document_passeport: null, service_conciergerie: false,
            });
            setProofOfPayment(null);
            setInscriptionId(null);
            setQrCodeUrl(null);
            setMessage({ text: '', type: '' });
            setMobileNumber('');
            setPaymentStatus({});
          }}
          className="px-6 md:px-10 py-3 md:py-4 bg-gradient-to-r from-blue-600 to-emerald-500 text-white font-black rounded-xl shadow-lg hover:scale-105 transition-all text-sm md:text-base"
        >
          {language === 'fr' ? 'RETOUR À L\'ACCUEIL' : 'BACK TO HOME'}
        </button>
      </div>
    </div>
  );

  const renderContent = () => {
    if (registrationType === 'selection') {
      return renderTypeSelection();
    }

    if (registrationType === 'nation') {
      if (currentStep === 1) return renderNationForm();
      if (currentStep === 2) return renderNationPayment();
      if (currentStep === 3) return renderNationConfirmation();
    }

    if (registrationType === 'individuel') {
      if (currentStep === 1) return renderSimplifiedIndividualForm();
      if (currentStep === 2) return renderIndividualPaymentForm();
      if (currentStep === 3) return renderIndividualConfirmation();
    }

    return null;
  };

  const isTestAdmin = typeof window !== 'undefined' && window.location.search.includes('test=admin');
  const isSuccessUrl = typeof window !== 'undefined' && window.location.search.includes('status=success');

  if (!isTestAdmin && !isSuccessUrl) {
    return (
      <div className="bg-slate-800 rounded-xl md:rounded-[2.5rem] p-8 md:p-12 text-center border border-white/5 mx-auto w-full max-w-2xl my-8">
        <div className="w-20 h-20 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-6 text-blue-400">
          <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h2 className="text-2xl md:text-3xl font-black text-white mb-4">
          {language === 'fr' ? 'Maintenance en cours' : 'Maintenance in progress'}
        </h2>
        <p className="text-slate-400 leading-relaxed max-w-md mx-auto">
          {language === 'fr' 
            ? "Nous sommes désolés, le formulaire d'inscription est momentanément indisponible pour des raisons de maintenance. Veuillez réessayer plus tard."
            : "We are sorry, the registration form is temporarily unavailable due to maintenance. Please try again later."}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-slate-800 rounded-xl md:rounded-[2.5rem] border border-white/5 overflow-hidden shadow-2xl mx-auto w-full">
      <div className={registrationType === 'selection' ? 'w-full' : 'flex flex-col lg:grid lg:grid-cols-[300px_1fr]'}>
        {registrationType !== 'selection' && (
          <div className="bg-slate-900/50 p-4 md:p-8 border-b lg:border-b-0 lg:border-r border-white/5">
            {/* Version mobile : indicateur de progression simplifié */}
            <div className="lg:hidden mb-4">
              <div className="flex justify-between items-center mb-2">
                <p className="text-xs font-bold text-blue-400 uppercase tracking-widest">
                  {language === 'fr' ? 'Étape' : 'Step'} {currentStep} / {registrationType === 'nation' ? '3' : '3'}
                </p>
                <p className="text-xs font-bold text-slate-500">
                  {currentStep === 3 ? 100 : Math.round(currentStep * 33.33)}%
                </p>
              </div>
              <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all duration-500"
                  style={{
                    width: (currentStep === 3 ? 100 : currentStep * 33.33) + '%'
                  }}
                />
              </div>
            </div>

            {/* Version desktop : progression détaillée */}
            <div className="hidden lg:block">
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-6">
                {language === 'fr' ? 'Progression' : 'Progress'}
              </h3>
              <div className="space-y-6">
                {registrationType === 'nation' ? (
                  [
                    { n: 1, label: language === 'fr' ? 'Informations Nation' : 'Nation Info' },
                    { n: 2, label: language === 'fr' ? 'Paiement' : 'Payment' },
                    { n: 3, label: language === 'fr' ? 'Confirmation' : 'Confirmation' },
                  ].map((step) => (
                    <div key={step.n} className="flex items-center gap-4">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs 
                        ${currentStep > step.n ? 'bg-emerald-500 text-white' :
                          currentStep === step.n ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/40' :
                            'bg-slate-800 text-slate-500'}`}>
                        {currentStep > step.n ? '✓' : step.n}
                      </div>
                      <span className={`text-sm font-bold ${currentStep === step.n ? 'text-white' : 'text-slate-500'}`}>
                        {step.label}
                      </span>
                    </div>
                  ))
                ) : (
                  [
                    { n: 1, label: language === 'fr' ? 'Informations' : 'Information' },
                    { n: 2, label: language === 'fr' ? 'Paiement' : 'Payment' },
                    { n: 3, label: language === 'fr' ? 'Confirmation' : 'Confirmation' },
                  ].map((step) => (
                    <div key={step.n} className="flex items-center gap-4">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs 
                        ${currentStep > step.n ? 'bg-emerald-500 text-white' :
                          currentStep === step.n ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/40' :
                            'bg-slate-800 text-slate-500'}`}>
                        {currentStep > step.n ? '✓' : step.n}
                      </div>
                      <span className={`text-sm font-bold ${currentStep === step.n ? 'text-white' : 'text-slate-500'}`}>
                        {step.label}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Early Bird - visible sur desktop uniquement */}
            <div className="hidden lg:block mt-8 p-6 bg-red-600/10 rounded-2xl border border-red-600/20">
              <p className="text-[10px] font-black text-red-400 uppercase tracking-widest mb-3">
                {language === 'fr' ? 'Early Bird Deadline' : 'Early Bird Deadline'}
              </p>
              <div className="flex gap-2">
                <div className="flex-1 bg-slate-900 rounded-lg p-2 text-center">
                  <p className="text-lg font-black text-white">02</p>
                  <p className="text-[8px] text-slate-500 uppercase">
                    {language === 'fr' ? 'Jours' : 'Days'}
                  </p>
                </div>
                <div className="flex-1 bg-slate-900 rounded-lg p-2 text-center">
                  <p className="text-lg font-black text-white">14</p>
                  <p className="text-[8px] text-slate-500 uppercase">
                    {language === 'fr' ? 'Hrs' : 'Hrs'}
                  </p>
                </div>
              </div>
            </div>

            {/* Assistance WhatsApp - visible sur desktop uniquement (Sidebar) */}
            <a 
              href="https://wa.me/242066040900?text=Bonjour%20j'ai%20besoin%20d'assistance%20pour%20mon%20inscription"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden lg:flex mt-8 p-4 bg-emerald-600/10 rounded-2xl border border-emerald-600/20 items-center gap-3 group hover:bg-emerald-600/20 transition-all"
            >
              <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white shrink-0 shadow-lg">
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 448 512">
                  <path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.7 17.7 69.3 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.1 0-65.6-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-5.5-2.8-23.2-8.5-44.2-27.1-16.4-14.6-27.4-32.6-30.6-38.2-3.2-5.6-.3-8.6 2.5-11.3 2.5-2.5 5.6-6.5 8.3-9.7 2.8-3.2 3.7-5.5 5.5-9.3 1.9-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 13.2 5.8 23.5 9.2 31.6 11.8 13.3 4.2 25.4 3.6 35 2.2 10.7-1.5 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z" />
                </svg>
              </div>
              <div>
                <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-1">Assistance WhatsApp</p>
                <p className="text-sm font-bold text-white group-hover:text-emerald-400 transition-colors">Besoin d'aide ?</p>
              </div>
            </a>
          </div>
        )}

        <div className="p-4 md:p-8 lg:p-12">
          {/* Bannière d'assistance Mobile */}
          <a 
            href="https://wa.me/242066040900?text=Bonjour%20j'ai%20besoin%20d'assistance%20pour%20mon%20inscription"
            target="_blank"
            rel="noopener noreferrer"
            className="lg:hidden mb-6 p-4 bg-emerald-600/10 border border-emerald-600/20 rounded-2xl flex items-center gap-4 active:bg-emerald-600/20 transition-all"
          >
            <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white shrink-0">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 448 512">
                <path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.7 17.7 69.3 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.1 0-65.6-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-5.5-2.8-23.2-8.5-44.2-27.1-16.4-14.6-27.4-32.6-30.6-38.2-3.2-5.6-.3-8.6 2.5-11.3 2.5-2.5 5.6-6.5 8.3-9.7 2.8-3.2 3.7-5.5 5.5-9.3 1.9-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 13.2 5.8 23.5 9.2 31.6 11.8 13.3 4.2 25.4 3.6 35 2.2 10.7-1.5 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z" />
              </svg>
            </div>
            <div>
              <p className="text-emerald-400 font-black text-xs uppercase tracking-widest mb-1">Assistance Inscription</p>
              <p className="text-white font-bold text-sm leading-tight">Cliquez ici pour de l'aide sur WhatsApp</p>
            </div>
          </a>

          {registrationType !== 'selection' && (
            <div className="hidden lg:flex flex-row justify-between items-center mb-8 gap-4">
              <div>
                <p className="text-xs font-bold text-blue-400 uppercase tracking-widest mb-1">
                  {language === 'fr' ? 'Étape' : 'Step'} {currentStep} / 3
                </p>
                <h2 className="text-2xl lg:text-3xl font-black text-white">
                  {currentStep === 1 ? (language === 'fr' ? 'Inscription' : 'Registration')
                    : currentStep === 2 ? (language === 'fr' ? 'Paiement' : 'Payment')
                      : (language === 'fr' ? 'Confirmation' : 'Confirmation')
                  }
                </h2>
              </div>
              <div className="text-right">
                <p className="text-xs font-bold text-slate-500 mb-2">
                  {language === 'fr' ? 'Complété à' : 'Completed at'} {currentStep === 3 ? 100 : Math.round(currentStep * 33.33)}%
                </p>
                <div className="w-48 h-2 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all duration-500"
                    style={{
                      width: (currentStep === 3 ? 100 : currentStep * 33.33) + '%'
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {message.text && (
            <div className={`mb-4 md:mb-6 p-3 md:p-4 rounded-xl ${message.type === 'success' ? 'bg-emerald-500/20 border border-emerald-500/30' :
              message.type === 'error' ? 'bg-red-500/20 border border-red-500/30' :
                'bg-blue-500/20 border border-blue-500/30'
              }`}>
              <p className={`text-xs md:text-sm font-bold ${message.type === 'success' ? 'text-emerald-400' :
                message.type === 'error' ? 'text-red-400' :
                  'text-blue-400'
                }`}>
                {message.text}
              </p>
            </div>
          )}

          {renderContent()}
        </div>
      </div>
    </div>
  );
};

export default RegistrationForm;