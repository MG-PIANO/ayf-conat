import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { API_URL } from '../constants';
import { wortispayService, type PaymentRequest } from '../services/wortispay.service';
import CountrySelect, { COUNTRY_DATA } from './CountrySelect';

const RegistrationForm: React.FC = () => {
  const { t, language } = useLanguage();
  const [registrationType, setRegistrationType] = useState<'selection' | 'nation' | 'individuel'>('selection');
  const [residenceCountry, setResidenceCountry] = useState<string>('');
  const [passType, setPassType] = useState<string>('');
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({
    // Type d'inscription
    type_inscription: '',
    pass_type: '',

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
  const [badgeUrl, setBadgeUrl] = useState<string | null>(null);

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
    if (registrationType === 'nation') {
      if (isCardPayment) {
        // Pour les nations en carte bancaire, on réduit pour que le total final payé avec les 7% de frais de WortisPay soit de $5000
        // $5000 / 1.07 = $4672.90 (3,037,383 FCFA)
        return {
          basePrice: 5000,
          totalUSD: 4672.90,
          totalCFA: 3037383
        };
      }
      return {
        basePrice: 5000,
        totalUSD: 5000,
        totalCFA: 3250000
      };
    }

    if (passType === 'gratuit') {
      return {
        basePrice: 0,
        totalUSD: 0,
        totalCFA: 0
      };
    }

    // Inscription individuelle standard ($100 USD / 65,000 FCFA)
    const basePrice = 100;
    
    if (isCardPayment) {
      // Pour carte bancaire, on réduit à $93.46 (60,748 FCFA) pour que le total final payé avec les 7% de frais de WortisPay soit de $100
      return {
        basePrice,
        totalUSD: 93.46,
        totalCFA: 60748
      };
    }

    return {
      basePrice,
      totalUSD: 100,
      totalCFA: 65000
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
        text: language === 'fr' 
          ? 'Une demande de paiement a été envoyée sur votre téléphone. Veuillez la valider pour finaliser votre transaction.' 
          : 'A payment request has been sent to your phone. Please validate it to complete your transaction.',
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
        montant: fees.totalUSD,
        reference: reference,
        devis: "USD",
        description: registrationType === 'nation'
          ? `Inscription Nation (Card) - ${formData.nom_pays}`
          : `Inscription Individuelle (Card) - ${formData.prenom} ${formData.nom}`,
        url_success: `${window.location.origin}${window.location.pathname.replace(/\/[^\/]*$/, '/') || '/'}payment_success.php?ref=${reference}`,
        url_error: `${window.location.origin}${window.location.pathname.replace(/\/[^\/]*$/, '/') || '/'}payment_failure.php`,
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
            montant: fees.totalUSD,
            devise: 'USD',
            telephone: phoneNumber,
            operateur: 'CB',
            reference: reference,
            type_inscription: registrationType
          })
        }).catch(e => console.error('Erreur record CB initiation:', e));
      }

      const paymentUrl = result?.response?.gateway_url || result?.response?.data?.url;
      if (paymentUrl) {
        window.location.href = paymentUrl;
        return;
      }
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
            montant: fees.totalUSD,
            devise: 'USD',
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

  const checkPaymentStatusPeriodically = async (transactionId: string, operatorOverride?: 'airtel' | 'mtn' | 'cb') => {
    let attempts = 0;
    const isCard = operatorOverride === 'cb';
    const maxAttempts = isCard ? 60 : 30; // 10 minutes for card, 5 for MOMO
    const operator = operatorOverride || mobileOperator;

    const checkInterval = setInterval(async () => {
      try {
        // 1. Vérifier d'abord dans notre propre base de données (si on a l'ID)
        // C'est souvent plus rapide que l'API Wortis si le callback a déjà été reçu
        if (inscriptionId) {
          try {
            const localCheck = await wortispayService.checkLocalStatus(inscriptionId);
            if (localCheck.success && (localCheck.status === 'paye' || localCheck.status === 'reussi')) {
              console.log('✅ Paiement détecté dans la base de données locale !');
              clearInterval(checkInterval);
              setPaymentStatus({
                transactionId: localCheck.transaction_id || transactionId,
                status: 'SUCCESS'
              });

              setMessage({
                text: language === 'fr'
                  ? 'Paiement confirmé avec succès !'
                  : 'Payment confirmed successfully!',
                type: 'success'
              });

              setTimeout(() => setCurrentStep(4), 1500);
              return;
            }
          } catch (e) {
            console.warn('Erreur lors de la vérification locale:', e);
          }
        }

        console.log(`🔍 Vérification du statut ${isCard ? '(CARTE)' : '(MOMO)'} (${attempts + 1}/${maxAttempts})...`);

        const status = await wortispayService.checkPaymentStatus(operator, transactionId);
        console.log('📊 Statut reçu:', status);

        let transactionStatus = 'PENDING';

        if (status?.response?.data?.transaction?.status) {
          transactionStatus = status.response.data.transaction.status;
        } else if (status?.data?.transaction?.status) {
          transactionStatus = status.data.transaction.status;
        } else if (typeof status?.response?.status === 'string' && status.response.status !== '') {
          transactionStatus = status.response.status;
        } else if (typeof status?.status === 'string' && status.status !== '') {
          transactionStatus = status.status;
        } else if (status?.response?.status?.message === 'SUCCESS' && !status?.response?.data?.transaction) {
          // Si l'API retourne un objet status avec message SUCCESS mais pas de transaction,
          // il s'agit probablement d'un succès d'API, pas de la transaction.
          transactionStatus = 'PENDING';
        }

        console.log('✅ Statut identifié:', transactionStatus);

        const isSuccess = ['Success.', 'SUCCESS', 'success', 'VALIDE', 'SUCCESSFUL', 'successful', 'PAYE', 'TS', 'COMPLETED', 'Completed', 'completed', 'APPROVED', 'Approved', 'approved', 'ACCEPTED', 'Accepted', 'accepted', 'AUTHORIZED', 'Authorized', 'authorized'].includes(transactionStatus);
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
                    montant: isCard ? calculateFees(isCard).totalUSD : calculateFees(isCard).totalCFA,
                    devise: isCard ? 'USD' : 'XAF',
                    telephone: isCard ? (formData.telephone_principal || '000000000') : mobileNumber,
                    operateur: operator,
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
                console.log('✅ Statut mis à jour et email envoyé par le serveur:', updateData);
              } catch (e) {
                console.error('Erreur confirmation paiement:', e);
              }
            };
            confirmPayment();
          }

          setTimeout(() => {
            setCurrentStep(4);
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
                montant: isCard ? calculateFees(isCard).totalUSD : calculateFees(isCard).totalCFA,
                devise: isCard ? 'USD' : 'XAF',
                telephone: isCard ? (formData.telephone_principal || '000000000') : mobileNumber,
                operateur: operator,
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
              ? (isCard ? '⌛ En attente de votre paiement par carte dans la nouvelle fenêtre...' : 'Une demande de paiement a été envoyée sur votre téléphone. Veuillez la valider pour finaliser votre transaction.')
              : (isCard ? '⌛ Waiting for your card payment in the new window...' : 'A payment request has been sent to your phone. Please validate it to complete your transaction.'),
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
              ? 'Le paiement n\'a pas été confirmé. Vérifiez votre fenêtre de paiement ou réessayez.'
              : 'Payment not confirmed. Check your payment window or try again.',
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
                montant: isCard ? calculateFees(isCard).totalUSD : calculateFees(isCard).totalCFA,
                devise: isCard ? 'USD' : 'XAF',
                telephone: isCard ? (formData.telephone_principal || '000000000') : mobileNumber,
                operateur: operator,
                reference: registrationType === 'nation'
                  ? `AYFCONATNATION${inscriptionId}`
                  : `AYFCONATINDIV${inscriptionId}`,
                type_inscription: registrationType
              })
            }).catch(e => console.error('Erreur record timeout:', e));
          }
        }
      } catch (error) {
        // Silencieusement ignorer les erreurs de réseau temporaires
        console.warn('⌛ Problème de connexion temporaire, nouvelle tentative dans 10s...');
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

      if (selectedPaymentMethod === 'bank_transfer') {
        // Pour un virement, on s'arrête ici après l'upload de la preuve.
        // On ne génère pas de QR code et on n'envoie pas d'email maintenant.
        setCurrentStep(4);
        setMessage({
          text: language === 'fr'
            ? 'Preuve de paiement reçue ! Votre inscription est en attente de validation.'
            : 'Payment proof received! Your registration is pending validation.',
          type: 'success'
        });
        setFinalizing(false);
        return;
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
        setCurrentStep(4); // On passe à l'étape finale (4/4 pour individuel)
        setMessage({
          text: registrationType === 'nation'
            ? (language === 'fr'
              ? 'Inscription nation finalisée ! Un email a été envoyé à l\'adresse officielle.'
              : 'Nation registration completed! An email has been sent to the official address.')
            : (language === 'fr'
              ? 'Inscription finalisée ! Un email de confirmation avec votre badge vous a été envoyé.'
              : 'Registration completed! A confirmation email with your badge has been sent to you.'),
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
        setCurrentStep(4);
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

    // Déterminer le montant de paiement à enregistrer en base pour l'inscription individuelle
    if (registrationType === 'individuel') {
      const fees = calculateFees(false);
      formDataToSend.append('montant_paiement', fees.totalCFA.toString());
    }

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
          if (passType === 'gratuit') {
            // For free pass, we go directly to confirmation and trigger badge
            setInscriptionId(result.data.id);
            if (result.data.badge_url) {
              setBadgeUrl(result.data.badge_url);
            }
            setCurrentStep(3);
            setMessage({
              text: language === 'fr'
                ? 'Félicitations ! Votre inscription gratuite est validée.'
                : 'Congratulations! Your free registration is validated.',
              type: 'success'
            });
            // We trigger badge generation on the server if possible, 
            // or the confirmation page will show it
          } else {
            setCurrentStep(3); // Now step 3 is payment/summary
            setMessage({
              text: language === 'fr'
                ? 'Informations enregistrées ! Veuillez procéder au paiement.'
                : 'Information saved! Please proceed to payment.',
              type: 'success'
            });
          }
        } else {
          setCurrentStep(3);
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

  const renderStep0Country = () => (
    <div className="text-center py-8 sm:py-12 md:py-20 px-4 sm:px-6 space-y-6 sm:space-y-8 md:space-y-12 max-w-4xl mx-auto">
      <div className="max-w-2xl mx-auto space-y-4">
        <h2 className="text-2xl sm:text-3xl md:text-5xl font-black text-white leading-tight">
          {language === 'fr' ? "Bienvenue à l'AYF & CONAT 2026" : "Welcome to AYF & CONAT 2026"}
        </h2>
        <p className="text-sm sm:text-base md:text-xl text-slate-400 font-medium">
          {language === 'fr'
            ? "Pour commencer votre inscription, veuillez sélectionner votre pays de résidence."
            : "To begin your registration, please select your country of residence."}
        </p>
      </div>

      <div className="bg-slate-900/50 backdrop-blur-xl p-6 md:p-10 rounded-[2.5rem] border border-white/10 shadow-2xl max-w-xl mx-auto">
        <div className="space-y-6">
          <div className="text-left">
            <label className="block text-xs md:text-sm font-bold text-slate-400 mb-3 uppercase tracking-widest">
              {language === 'fr' ? 'Votre Pays de Résidence' : 'Your Country of Residence'}
            </label>
            <CountrySelect
              name="residenceCountry"
              value={residenceCountry}
              onChange={(e) => {
                const val = e.target.value;
                setResidenceCountry(val);
                setFormData(prev => ({ ...prev, pays_residence: val, nom_pays: val }));
              }}
              required
              placeholder={language === 'fr' ? 'Sélectionnez un pays...' : 'Select a country...'}
            />
          </div>

          <button
            onClick={() => {
              if (residenceCountry) {
                if (residenceCountry === 'Congo (Republic of the Congo)') {
                  setRegistrationType('individuel');
                  setPassType('officiel');
                  setFormData(prev => ({ 
                    ...prev, 
                    type_inscription: 'individuel',
                    pass_type: 'officiel'
                  }));
                  setCurrentStep(2);
                } else {
                  setCurrentStep(1);
                }
              }
            }}
            disabled={!residenceCountry}
            className={`w-full py-4 md:py-5 rounded-2xl font-black text-lg md:text-xl shadow-2xl transition-all transform hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-3 ${residenceCountry
                ? 'bg-gradient-to-r from-primary to-primary-container text-white shadow-primary/20'
                : 'bg-slate-800 text-slate-600 cursor-not-allowed border border-white/5'
              }`}
          >
            {language === 'fr' ? 'CONTINUER' : 'CONTINUE'}
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </button>
        </div>
      </div>

      <div className="pt-8">
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          {language === 'fr'
            ? "Besoin d'aide ? Contactez notre support WhatsApp pour toute assistance technique."
            : "Need help? Contact our WhatsApp support for any technical assistance."}
        </p>
      </div>
    </div>
  );

  const renderStep1Type = () => {
    const isCongo = residenceCountry === 'Congo (Republic of the Congo)';

    const options = isCongo 
      ? [
          { id: 'officiel', type: 'individuel' as const, pass: 'officiel', title: language === 'fr' ? 'Pack Participant Officiel' : 'Official Participant Pack', desc: language === 'fr' ? 'Accès complet à la convention, repas, sessions officielles et Dîner de gala.' : 'Full access to convention, meals, official sessions, and Gala dinner.', price: '$100', color: 'secondary', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' }
        ]
      : [
          { id: 'individuel', type: 'individuel' as const, pass: 'officiel', title: language === 'fr' ? 'Individuel' : 'Individual', desc: language === 'fr' ? 'Accès complet à la convention, repas, sessions officielles et Dîner de gala.' : 'Full access to convention, meals, official sessions, and Gala dinner.', price: '$100', color: 'secondary', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' },
          { id: 'nation', type: 'nation' as const, pass: '', title: language === 'fr' ? 'Nation' : 'Nation', desc: language === 'fr' ? 'Pour les délégations nationales et présidents de nation.' : 'For national delegations and national presidents.', price: '$5,000', color: 'primary', icon: 'M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z' }
        ];

    return (
      <div className="text-center py-4 space-y-8 max-w-4xl mx-auto">
        <div className="space-y-4">
          <span className="inline-block px-4 py-1.5 bg-white/5 text-emerald-400 text-xs font-black rounded-full border border-emerald-500/30 tracking-widest uppercase">
            {residenceCountry}
          </span>
          <h2 className="text-3xl md:text-5xl font-black text-white leading-tight uppercase tracking-tight">
            {language === 'fr' ? "Choisissez votre type de participation" : "Choose your participation type"}
          </h2>
        </div>

        <div className={`grid grid-cols-1 ${options.length === 3 ? 'md:grid-cols-3' : (options.length === 1 ? 'max-w-md mx-auto' : 'md:grid-cols-2')} gap-6`}>
          {options.map((opt) => (
            <div
              key={opt.id}
              onClick={() => {
                setRegistrationType(opt.type);
                if (opt.pass) setPassType(opt.pass);
                setFormData(prev => ({ 
                  ...prev, 
                  type_inscription: opt.type,
                  pass_type: opt.pass || prev.pass_type
                }));
                setCurrentStep(2);
              }}
              className={`group relative bg-slate-900/40 backdrop-blur-xl border border-white/10 p-8 rounded-[2rem] cursor-pointer transition-all hover:scale-[1.03] hover:shadow-2xl hover:border-${opt.color}-500/50 text-center flex flex-col items-center overflow-hidden`}
            >
              <div className={`absolute top-0 right-0 w-24 h-24 bg-${opt.color}-500/10 rounded-full blur-3xl -mr-12 -mt-12 group-hover:bg-${opt.color}-500/20 transition-all`}></div>
              <div className={`w-16 h-16 bg-${opt.color}-500/10 text-${opt.color === 'emerald' ? 'emerald-400' : opt.color} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-500`}>
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={opt.icon} />
                </svg>
              </div>
              <h3 className="text-xl font-black text-white mb-3 uppercase tracking-tight">{opt.title}</h3>
              <p className="text-slate-400 text-sm mb-6 leading-relaxed">
                {opt.desc}
              </p>
              <div className="mt-auto pt-4 w-full border-t border-white/5">
                <span className={`text-xl font-black text-${opt.color === 'emerald' ? 'emerald-400' : opt.color}`}>{opt.price}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-8">
          <button
            onClick={() => setCurrentStep(0)}
            className="text-slate-500 hover:text-white font-bold flex items-center gap-2 mx-auto transition-colors text-sm uppercase tracking-widest"
          >
            ← {language === 'fr' ? 'Changer de pays' : 'Change country'}
          </button>
        </div>
      </div>
    );
  };



  const renderNationForm = () => (
    <div className="space-y-6 md:space-y-8">
      <h3 className="text-xl md:text-2xl font-black text-white mb-4 md:mb-6">
        {language === 'fr'
          ? (formData.nom_pays.toLowerCase().includes('congo') ? 'INSCRIPTION CONGO' : 'INSCRIPTION NATION')
          : (formData.nom_pays.toLowerCase().includes('congo') ? 'CONGO REGISTRATION' : 'NATION REGISTRATION')}
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        <div className="md:col-span-2">
          <label className="block text-xs md:text-sm font-bold text-slate-400 mb-1 md:mb-2 uppercase tracking-widest">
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
          <label className="block text-xs md:text-sm font-bold text-slate-400 mb-1 md:mb-2 uppercase tracking-widest">
            {language === 'fr' ? 'Nom du Président National' : 'National President Name'} <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            name="nom_president_national"
            value={formData.nom_president_national}
            onChange={handleChange}
            className="w-full bg-slate-900/50 border border-white/10 rounded-xl p-3 md:p-4 text-sm md:text-base text-white focus:ring-2 focus:ring-primary/50 outline-none transition-all"
            required
          />
        </div>

        <div>
          <label className="block text-xs md:text-sm font-bold text-slate-400 mb-1 md:mb-2 uppercase tracking-widest">
            {language === 'fr' ? 'Email Officiel' : 'Official Email'} <span className="text-red-500">*</span>
          </label>
          <input
            type="email"
            name="email_officiel"
            value={formData.email_officiel}
            onChange={handleChange}
            className="w-full bg-slate-900/50 border border-white/10 rounded-xl p-3 md:p-4 text-sm md:text-base text-white focus:ring-2 focus:ring-primary/50 outline-none transition-all"
            required
          />
        </div>

        <div>
          <label className="block text-xs md:text-sm font-bold text-slate-400 mb-1 md:mb-2 uppercase tracking-widest">
            WhatsApp Officiel <span className="text-red-500">*</span>
          </label>
          <input
            type="tel"
            name="whatsapp_officiel"
            value={formData.whatsapp_officiel}
            onChange={handleChange}
            className="w-full bg-slate-900/50 border border-white/10 rounded-xl p-3 md:p-4 text-sm md:text-base text-white focus:ring-2 focus:ring-primary/50 outline-none transition-all"
            placeholder="+242 XX XXX XXX"
            required
          />
        </div>

        <div>
          <label className="block text-xs md:text-sm font-bold text-slate-400 mb-1 md:mb-2 uppercase tracking-widest">
            {language === 'fr' ? 'Adresse du Siège' : 'Headquarters Address'}
          </label>
          <input
            type="text"
            name="adresse_siege"
            value={formData.adresse_siege}
            onChange={handleChange}
            className="w-full bg-slate-900/50 border border-white/10 rounded-xl p-3 md:p-4 text-sm md:text-base text-white focus:ring-2 focus:ring-primary/50 outline-none transition-all"
          />
        </div>

        <div>
          <label className="block text-xs md:text-sm font-bold text-slate-400 mb-1 md:mb-2 uppercase tracking-widest">
            Site Web
          </label>
          <input
            type="url"
            name="site_web"
            value={formData.site_web}
            onChange={handleChange}
            className="w-full bg-slate-900/50 border border-white/10 rounded-xl p-3 md:p-4 text-sm md:text-base text-white focus:ring-2 focus:ring-primary/50 outline-none transition-all"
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
          <div className="w-16 h-16 md:w-24 md:h-24 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-4 md:mb-6">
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

          <div className="p-4 md:p-8 bg-slate-900/50 backdrop-blur-xl rounded-xl md:rounded-[2.5rem] border border-white/10 max-w-2xl mx-auto shadow-2xl">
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
                <div className="p-4 md:p-6 bg-slate-900/40 rounded-xl md:rounded-2xl border border-white/10">
                  <h6 className="text-base md:text-xl text-white font-bold mb-4 md:mb-6 text-center border-b border-white/10 pb-3 md:pb-4">
                    {language === 'fr' ? 'Coordonnées Bancaires' : 'Bank Details'}
                  </h6>
                  <div className="space-y-3 md:space-y-4">
                    <div className="flex flex-col xs:flex-row justify-between items-start xs:items-center gap-1 xs:gap-0">
                      <span className="text-xs md:text-sm text-slate-500">
                        {language === 'fr' ? 'Banque :' : 'Bank :'}
                      </span>
                      <span className="text-xs md:text-sm text-white font-bold">{bankDetails.bankName}</span>
                    </div>
                    <div className="flex flex-col xs:flex-row justify-between items-start xs:items-center gap-1 xs:gap-0">
                      <span className="text-xs md:text-sm text-slate-500">
                        {language === 'fr' ? 'Bénéficiaire :' : 'Account Holder :'}
                      </span>
                      <span className="text-xs md:text-sm text-white font-bold">{bankDetails.accountHolder}</span>
                    </div>
                    <div className="flex flex-col xs:flex-row justify-between items-start xs:items-center gap-1 xs:gap-0">
                      <span className="text-xs md:text-sm text-slate-500">RIB :</span>
                      <span className="text-xs md:text-sm text-primary font-mono break-all select-all bg-slate-800 px-2 py-1 rounded-lg border border-white/10">
                        {bankDetails.rib}
                      </span>
                    </div>

                    <div className="mt-4 md:mt-6 p-3 md:p-4 bg-[#005e26]/5 rounded-xl border border-[#005e26]/20">
                      <div className="flex flex-col xs:flex-row justify-between items-start xs:items-center gap-2">
                        <span className="text-xs md:text-sm text-slate-300 font-bold">
                          {language === 'fr' ? 'Référence :' : 'Reference :'}
                        </span>
                        <span className="text-sm md:text-lg text-[#005e26] font-black tracking-wider break-all">
                          AYF-CONAT-NATION-{inscriptionId || 'XXXX'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 md:p-6 bg-slate-900/40 rounded-xl md:rounded-2xl border border-white/10">
                  <div className="w-10 h-10 md:w-12 md:h-12 bg-primary/10 text-primary rounded-xl flex items-center justify-center mx-auto mb-3 md:mb-4">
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
                    <div className={`py-2 md:py-3 px-4 md:px-6 rounded-xl text-center cursor-pointer transition-all text-xs md:text-sm ${proofOfPayment ? 'bg-emerald-500/20 border border-emerald-500/30 text-emerald-400' : 'bg-primary hover:bg-primary-container text-white shadow-lg shadow-primary/20'}`}>
                      {proofOfPayment
                        ? (language === 'fr' ? 'FICHIER SÉLECTIONNÉ' : 'FILE SELECTED')
                        : (language === 'fr' ? 'TÉLÉCHARGER UNE PREUVE' : 'UPLOAD PROOF')}
                    </div>
                  </label>
                  {proofOfPayment && (
                    <p className="mt-2 md:mt-3 text-xs text-emerald-400 text-center truncate max-w-full px-2 font-bold">
                      {proofOfPayment.name} ({(proofOfPayment.size / 1024).toFixed(2)} KB)
                    </p>
                  )}
                </div>

                <button
                  onClick={handleCompleteRegistration}
                  disabled={!proofOfPayment || finalizing}
                  className={`w-full mt-4 md:mt-6 py-3 md:py-4 rounded-xl font-bold transition-all text-xs md:text-sm ${!proofOfPayment ? 'bg-slate-800 text-slate-600 border border-white/5 cursor-not-allowed' : 'bg-emerald-500 hover:bg-emerald-600 text-white'}`}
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
      <div className="w-20 h-20 md:w-32 md:h-32 bg-gradient-to-br from-primary to-primary-container text-white rounded-[2.5rem] flex items-center justify-center mx-auto mb-4 md:mb-8 shadow-2xl shadow-primary/20">
        <svg className="w-12 h-12 md:w-20 md:h-20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
        </svg>
      </div>

      <h3 className="text-2xl md:text-4xl font-black text-slate-900">
        {language === 'fr' ? 'Nation Enregistrée !' : 'Nation Registered!'}
      </h3>

      <div className="max-w-2xl mx-auto">
        <p className="text-sm md:text-xl text-slate-500 mb-4 md:mb-6">
          {language === 'fr'
            ? 'Les informations de votre nation ont été enregistrées. Un email de confirmation a été envoyé à :'
            : 'Your nation\'s information has been saved. A confirmation email has been sent to:'}
        </p>
        <p className="text-lg md:text-2xl font-bold text-primary break-all px-4">{formData.email_officiel}</p>

        <div className="mt-6 md:mt-8 p-4 md:p-6 bg-white rounded-xl md:rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs md:text-sm text-slate-500 mb-3 md:mb-4">
            {language === 'fr'
              ? 'Notre équipe vous contactera sous 48h pour finaliser les modalités de participation de votre nation.'
              : 'Our team will contact you within 48 hours to finalize your nation\'s participation details.'}
          </p>
          <p className="text-sm md:text-base text-slate-900 font-black break-all">
            {language === 'fr' ? 'Référence :' : 'Reference:'} <span className="text-primary">CONAT-NATION-{inscriptionId}</span>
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
              recevoir_infos: false
            });
            setProofOfPayment(null);
            setInscriptionId(null);
            setMessage({ text: '', type: '' });
            setMobileNumber('');
            setPaymentStatus({});
          }}
          className="px-6 md:px-10 py-3 md:py-4 bg-slate-900 hover:bg-slate-800 text-white font-black rounded-xl shadow-xl transition-all hover:scale-105 text-sm md:text-base"
        >
          {language === 'fr' ? 'RETOUR À L\'ACCUEIL' : 'BACK TO HOME'}
        </button>
      </div>
    </div>
  );

  const renderSimplifiedIndividualForm = () => (
    <div className="space-y-8 animate-in fade-in slide-in-from-right-8 duration-700">
      <div className="space-y-2">
        <h1 className="text-3xl md:text-4xl font-black text-white font-plus-jakarta tracking-tight">
          {language === 'fr' ? 'Vos Informations' : 'Your Information'}
        </h1>
        <p className="text-slate-400 font-medium">
          {language === 'fr'
            ? 'Veuillez renseigner vos détails pour poursuivre l\'inscription.'
            : 'Please provide your details to continue the registration.'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">
            {language === 'fr' ? 'Nom' : 'Last Name'} <span className="text-primary">*</span>
          </label>
          <input
            type="text"
            name="nom"
            value={formData.nom}
            onChange={handleChange}
            placeholder={language === 'fr' ? 'Votre nom' : 'Your last name'}
            className="w-full bg-slate-900/50 border border-white/10 rounded-[1.25rem] px-5 py-4 text-white font-bold focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition-all placeholder:text-slate-600 placeholder:font-medium"
            required
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">
            {language === 'fr' ? 'Prénom' : 'First Name'} <span className="text-primary">*</span>
          </label>
          <input
            type="text"
            name="prenom"
            value={formData.prenom}
            onChange={handleChange}
            placeholder={language === 'fr' ? 'Votre prénom' : 'Your first name'}
            className="w-full bg-slate-900/50 border border-white/10 rounded-[1.25rem] px-5 py-4 text-white font-bold focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition-all placeholder:text-slate-600 placeholder:font-medium"
            required
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">
            {language === 'fr' ? 'Numéro WhatsApp' : 'WhatsApp Number'} <span className="text-primary">*</span>
          </label>
          <input
            type="tel"
            name="telephone_principal"
            value={formData.telephone_principal}
            onChange={handleChange}
            placeholder="+242 00 000 0000"
            className="w-full bg-slate-900/50 border border-white/10 rounded-[1.25rem] px-5 py-4 text-white font-bold focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition-all placeholder:text-slate-600 placeholder:font-medium"
            required
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">
            {language === 'fr' ? 'Adresse Email' : 'Email Address'} <span className="text-primary">*</span>
          </label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="exemple@email.com"
            className="w-full bg-slate-900/50 border border-white/10 rounded-[1.25rem] px-5 py-4 text-white font-bold focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition-all placeholder:text-slate-600 placeholder:font-medium"
            required
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">
            {language === 'fr' ? 'Position / Fonction' : 'Position / Function'}
          </label>
          <input
            type="text"
            name="fonction_fgbmfi"
            value={formData.fonction_fgbmfi}
            onChange={handleChange}
            placeholder={language === 'fr' ? 'Ex: Membre, Leader...' : 'Ex: Member, Leader...'}
            className="w-full bg-slate-900/50 border border-white/10 rounded-[1.25rem] px-5 py-4 text-white font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all placeholder:text-slate-600 placeholder:font-medium"
          />
        </div>

        {residenceCountry === 'Congo (Republic of the Congo)' && (
          <div className="space-y-2">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">
              {language === 'fr' ? 'Chapitre' : 'Chapter'}
            </label>
            <input
              type="text"
              name="chapitre_appartenance"
              value={formData.chapitre_appartenance}
              onChange={handleChange}
              placeholder={language === 'fr' ? 'Ex : Brazza Emmanuel' : 'Ex: Brazza Emmanuel'}
              className="w-full bg-slate-900/50 border border-white/10 rounded-[1.25rem] px-5 py-4 text-white font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all placeholder:text-slate-600 placeholder:font-medium"
            />
          </div>
        )}
      </div>

      <div className="pt-10 flex flex-col-reverse sm:flex-row justify-between items-center gap-6">
        <button
          onClick={() => setCurrentStep(residenceCountry === 'Congo (Republic of the Congo)' ? 0 : 1)}
          className="w-full sm:w-auto px-8 py-4 text-slate-400 font-bold hover:text-slate-900 transition-colors flex items-center justify-center gap-2"
        >
          <span className="material-symbols-outlined text-sm">arrow_back</span>
          {language === 'fr' ? 'Retour' : 'Back'}
        </button>

        <button
          onClick={handleSubmit}
          disabled={!formData.nom || !formData.prenom || !formData.telephone_principal || !formData.email || loading}
          className={`w-full sm:w-auto px-12 py-4 rounded-full font-black shadow-xl transition-all transform hover:scale-105 active:scale-95 flex items-center justify-center gap-3 ${!formData.nom || !formData.prenom || !formData.telephone_principal || !formData.email || loading
              ? 'bg-slate-800 text-slate-600 cursor-not-allowed border border-white/5'
              : 'bg-primary text-white hover:bg-primary-container shadow-primary/20'
            }`}
        >
          {loading ? (
            <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
          ) : (
            <>
              {language === 'fr' ? 'CONTINUER' : 'CONTINUE'}
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </>
          )}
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
      <div className="space-y-8 animate-in fade-in slide-in-from-right-8 duration-700">
        <div className="space-y-2">
          <h1 className="text-3xl md:text-4xl font-black text-white font-plus-jakarta tracking-tight">
            {language === 'fr' ? 'Paiement' : 'Payment'}
          </h1>
          <p className="text-slate-500 font-medium">
            {language === 'fr'
              ? 'Choisissez votre mode de paiement pour finaliser votre inscription.'
              : 'Choose your payment method to finalize your registration.'}
          </p>
        </div>

        <div className="bg-slate-900/40 backdrop-blur-xl p-6 md:p-8 rounded-[2rem] border border-white/10">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-6">
            <span className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">Total à payer</span>
            <span className="text-3xl font-black text-primary font-plus-jakarta">
              {selectedPaymentMethod === 'mobile_money' ? `${fees.totalCFA.toLocaleString()} FCFA` : `$${fees.basePrice.toFixed(2)}`}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-8">
            <button
              onClick={() => setSelectedPaymentMethod('mobile_money')}
              className={`p-4 rounded-2xl font-black text-xs transition-all flex flex-col items-center gap-3 border-2 ${selectedPaymentMethod === 'mobile_money'
                  ? 'bg-primary/20 border-primary text-primary shadow-lg shadow-primary/10'
                  : 'bg-slate-800/50 border-white/5 text-slate-500 hover:border-white/20'
                }`}
            >
              <span className="material-symbols-outlined text-2xl">smartphone</span>
              Mobile Money
            </button>
            <button
              onClick={() => setSelectedPaymentMethod('card')}
              className={`p-4 rounded-2xl font-black text-xs transition-all flex flex-col items-center gap-3 border-2 ${selectedPaymentMethod === 'card'
                  ? 'bg-blue-600/20 border-blue-600 text-blue-400 shadow-lg shadow-blue-600/10'
                  : 'bg-slate-800/50 border-white/5 text-slate-500 hover:border-white/20'
                }`}
            >
              <span className="material-symbols-outlined text-2xl">credit_card</span>
              {language === 'fr' ? 'Carte Bancaire' : 'Credit Card'}
            </button>
            <button
              onClick={() => setSelectedPaymentMethod('bank_transfer')}
              className={`p-4 rounded-2xl font-black text-xs transition-all flex flex-col items-center gap-3 border-2 ${selectedPaymentMethod === 'bank_transfer'
                  ? 'bg-secondary/20 border-secondary text-secondary shadow-lg shadow-secondary/20'
                  : 'bg-slate-900/40 border-white/5 text-slate-500 hover:border-white/20'
                }`}
            >
              <span className="material-symbols-outlined text-2xl">account_balance</span>
              {language === 'fr' ? 'Virement' : 'Transfer'}
            </button>
          </div>

          {selectedPaymentMethod === 'mobile_money' && (
            <div className="space-y-6 animate-in fade-in duration-500">
              <div className="flex gap-4 p-1 bg-slate-900/40 rounded-2xl border border-white/10">
                <button
                  onClick={() => setMobileOperator('airtel')}
                  className={`flex-1 py-3 rounded-xl font-black text-xs transition-all ${mobileOperator === 'airtel' ? 'bg-red-600 text-white shadow-lg shadow-red-600/20' : 'text-slate-500'
                    }`}
                >
                  AIRTEL
                </button>
                <button
                  onClick={() => setMobileOperator('mtn')}
                  className={`flex-1 py-3 rounded-xl font-black text-xs transition-all ${mobileOperator === 'mtn' ? 'bg-yellow-400 text-slate-900 shadow-lg shadow-yellow-400/20' : 'text-slate-500'
                    }`}
                >
                  MTN
                </button>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                  {language === 'fr' ? 'Votre Numéro Mobile' : 'Your Mobile Number'}
                </label>
                <div className="relative">
                  <input
                    type="tel"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="06 XXX XX XX"
                    className="w-full bg-slate-900/50 border border-white/10 rounded-2xl px-5 py-4 text-white font-bold focus:ring-2 focus:ring-primary/20 outline-none"
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600">
                    <span className="material-symbols-outlined">phone_iphone</span>
                  </div>
                </div>
              </div>

              <button
                onClick={handleMobilePayment}
                disabled={!mobileNumber || !mobileOperator || processingPayment}
                className="w-full py-5 rounded-2xl bg-slate-900 text-white font-black text-lg shadow-xl hover:bg-slate-800 transition-all transform active:scale-95 disabled:bg-slate-100 disabled:text-slate-300 disabled:cursor-not-allowed"
              >
                {processingPayment ? (
                  <div className="flex items-center justify-center gap-3">
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    {language === 'fr' ? 'TRAITEMENT...' : 'PROCESSING...'}
                  </div>
                ) : (
                  language === 'fr' ? 'PAYER MAINTENANT' : 'PAY NOW'
                )}
              </button>
            </div>
          )}

          {selectedPaymentMethod === 'card' && (
            <div className="space-y-6 animate-in fade-in duration-500 text-center py-4">
              <div className="w-20 h-20 bg-blue-600/10 rounded-3xl flex items-center justify-center text-blue-400 mx-auto mb-4 border border-blue-500/20">
                <span className="material-symbols-outlined text-4xl">payments</span>
              </div>
              <p className="text-slate-400 font-medium max-w-sm mx-auto">
                {language === 'fr'
                  ? "Vous allez être redirigé vers notre plateforme de paiement sécurisée pour régler par Carte Bancaire."
                  : "You will be redirected to our secure payment platform to pay by Credit Card."}
              </p>
              <button
                onClick={handleCardPayment}
                disabled={processingPayment}
                className="w-full py-5 rounded-2xl bg-blue-600 text-white font-black text-lg shadow-xl hover:bg-blue-700 transition-all transform active:scale-95 disabled:opacity-50"
              >
                {processingPayment ? (
                  <div className="flex items-center justify-center gap-3">
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    {language === 'fr' ? 'REDIRECTION...' : 'REDIRECTING...'}
                  </div>
                ) : (
                  language === 'fr' ? 'PAYER PAR CARTE' : 'PAY BY CARD'
                )}
              </button>
            </div>
          )}

          {selectedPaymentMethod === 'bank_transfer' && (
            <div className="space-y-6 animate-in fade-in duration-500">
              <div className="bg-slate-900/40 p-6 rounded-2xl border border-white/10 space-y-4">
                <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest text-center">Coordonnées de virement</h4>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-xs text-slate-400">Banque</span>
                    <span className="text-xs font-black text-white">{bankDetails.bankName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-slate-400">RIB</span>
                    <span className="text-[10px] font-mono font-black text-primary select-all">{bankDetails.rib}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-slate-400">Référence</span>
                    <span className="text-[10px] font-black text-secondary">AYF-CONAT-INDIV-{inscriptionId}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Preuve de virement</label>
                <input
                  type="file"
                  id="proof"
                  onChange={handleProofUpload}
                  className="hidden"
                />
                <label htmlFor="proof" className="flex items-center gap-4 p-4 bg-slate-900/40 border-2 border-dashed border-white/10 rounded-2xl cursor-pointer hover:border-primary/50 transition-all">
                  <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center text-slate-500">
                    <span className="material-symbols-outlined">{proofOfPayment ? 'check_circle' : 'upload_file'}</span>
                  </div>
                  <div className="flex-grow">
                    <p className="text-xs font-black text-white">{proofOfPayment ? proofOfPayment.name : 'Choisir un fichier'}</p>
                    <p className="text-[10px] text-slate-500">{language === 'fr' ? 'Photo ou PDF' : 'Photo or PDF'}</p>
                  </div>
                </label>
              </div>

              <button
                onClick={handleCompleteRegistration}
                disabled={!proofOfPayment || finalizing}
                className="w-full py-5 rounded-2xl bg-secondary text-on-secondary-fixed font-black text-lg shadow-xl hover:opacity-90 transition-all transform active:scale-95 disabled:opacity-50"
              >
                {finalizing ? 'ENVOI EN COURS...' : 'VALIDER LE PAIEMENT'}
              </button>
            </div>
          )}
        </div>

        <div className="mt-10">
          <button
            onClick={() => setCurrentStep(2)}
            className="w-full sm:w-auto px-8 py-4 text-slate-400 font-bold hover:text-slate-900 transition-colors flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-sm">arrow_back</span>
            {language === 'fr' ? 'Retour' : 'Back'}
          </button>
        </div>
      </div>
    );
  };

  const renderIndividualConfirmation = () => (
    <div className="text-center py-12 px-4 space-y-10 animate-in fade-in zoom-in-95 duration-1000">
      <div className="relative">
        <div className="w-32 h-32 md:w-40 md:h-40 bg-gradient-to-br from-primary to-primary-container text-white rounded-[3rem] flex items-center justify-center mx-auto mb-8 shadow-2xl float-animation">
          <span className="material-symbols-outlined text-6xl md:text-7xl">verified</span>
        </div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-primary/10 rounded-full blur-3xl -z-10"></div>
        <h3 className="text-3xl md:text-5xl font-black text-white mb-4">
          {language === 'fr' ? 'Inscription Réussie !' : 'Registration Successful!'}
        </h3>
        {badgeUrl ? (
          <div className="flex flex-col items-center animate-in fade-in zoom-in duration-700">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-primary to-secondary rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000"></div>
              <img 
                src={badgeUrl} 
                alt="Badge Officiel" 
                className="relative rounded-2xl shadow-2xl w-full max-w-sm border border-white/10"
              />
            </div>
            <a 
              href={badgeUrl} 
              download={`badge_ayf_${inscriptionId}.png`}
              className="mt-6 flex items-center gap-2 px-6 py-3 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl transition-all hover:scale-105"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
              {language === 'fr' ? 'TÉLÉCHARGER MON BADGE' : 'DOWNLOAD MY BADGE'}
            </a>
          </div>
        ) : (
          <p className="text-slate-400 text-lg md:text-xl font-medium">
            {language === 'fr'
              ? 'Bienvenue à Brazzaville. Votre badge officiel est en cours de génération.'
              : 'Welcome to Brazzaville. Your official badge is being generated.'}
          </p>
        )}
      </div>

      <div className="bg-slate-900/40 backdrop-blur-xl p-8 md:p-12 rounded-[3rem] shadow-2xl border border-white/10 max-w-2xl mx-auto space-y-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-primary via-secondary to-primary"></div>

        <div className="grid grid-cols-2 gap-8 text-left">
          <div className="space-y-1">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Participant</span>
            <p className="text-lg font-black text-white">{formData.prenom} {formData.nom}</p>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Référence</span>
            <p className="text-lg font-black text-primary">#{inscriptionId}</p>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Type de Pass</span>
            <p className="text-lg font-black text-white capitalize">{passType || 'Individuel'}</p>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Statut</span>
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${selectedPaymentMethod === 'bank_transfer' && passType !== 'gratuit' ? 'bg-amber-500' : 'bg-emerald-500'}`}></span>
              <p className={`text-lg font-black uppercase ${selectedPaymentMethod === 'bank_transfer' && passType !== 'gratuit' ? 'text-amber-600' : 'text-emerald-600'}`}>
                {selectedPaymentMethod === 'bank_transfer' && passType !== 'gratuit'
                  ? (language === 'fr' ? 'En Attente' : 'Pending')
                  : (language === 'fr' ? 'Confirmé' : 'Confirmed')}
              </p>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-white/5">
          <p className="text-slate-400 text-xs font-bold leading-relaxed">
            {selectedPaymentMethod === 'bank_transfer' && passType !== 'gratuit'
              ? (language === 'fr'
                ? 'Votre preuve de virement a été transmise. Après vérification par notre équipe (sous 24-48h), vous recevrez votre badge officiel par email.'
                : 'Your proof of transfer has been sent. After verification by our team (within 24-48h), you will receive your official badge by email.')
              : (language === 'fr'
                ? 'Un email contenant votre badge et les informations pratiques vient de vous être envoyé. Veuillez vérifier votre boîte de réception.'
                : 'An email containing your badge and practical information has just been sent to you. Please check your inbox.')}
          </p>
        </div>
      </div>

      <div className="pt-10">
        <button
          onClick={() => window.location.reload()}
          className="px-12 py-5 bg-slate-900 text-white font-black rounded-full shadow-2xl hover:bg-slate-800 transition-all transform hover:scale-105 active:scale-95 text-lg"
        >
          {language === 'fr' ? "RETOUR À L'ACCUEIL" : 'BACK TO HOME'}
        </button>
      </div>
    </div>
  );

  const getSidebarContent = () => {
    const isFinalStep = (registrationType === 'individuel' && passType === 'gratuit' && currentStep === 3) || 
                        (registrationType === 'individuel' && passType !== 'gratuit' && currentStep === 4) ||
                        (registrationType === 'nation' && currentStep === 4);

    if (isFinalStep) {
      return {
        image: "/brazzaville_3.png",
        title: language === 'fr' ? "Félicitations !" : "Congratulations!",
        description: language === 'fr'
          ? "Votre place est désormais réservée. Nous avons hâte de vous accueillir à Brazzaville."
          : "Your spot is now reserved. We look forward to welcoming you in Brazzaville."
      };
    }

    switch (currentStep) {
      case 0:
        return {
          image: "/brazzaville_1.png",
          title: "Brazzaville 2026",
          description: language === 'fr'
            ? "Sélectionnez votre pays pour rejoindre le plus grand rassemblement de la jeunesse."
            : "Select your country to join the largest gathering of youth."
        };
      case 1:
        return {
          image: "/brazzaville_2.png",
          title: language === 'fr' ? "Type de Participation" : "Participation Type",
          description: language === 'fr'
            ? "Choisissez l'option qui correspond le mieux à votre profil pour cet événement."
            : "Choose the option that best fits your profile for this event."
        };
      case 2:
        return {
          image: "/brazzaville_3.png",
          title: language === 'fr' ? "Participer à la CONAT & L’AYF" : "Participate in CONAT & AYF",
          description: language === 'fr'
            ? "Remplissez vos informations personnelles pour valider votre participation."
            : "Fill in your personal information to validate your participation."
        };
      case 3:
      case 4:
      default:
        return {
          image: "/brazzaville_2.png",
          title: language === 'fr' ? "Confirmation & Paiement" : "Confirmation & Payment",
          description: language === 'fr'
            ? "Finalisez votre inscription et sécurisez votre place dès maintenant."
            : "Finalize your registration and secure your spot now."
        };
    }
  };

  // Sidebar visible seulement à partir de l'étape formulaire (étape 2+)
  const showSidebar = currentStep >= 2;

  const renderContent = () => {
    if (currentStep === 0) return renderStep0Country();
    if (currentStep === 1) return renderStep1Type();

    if (registrationType === 'nation') {
      if (currentStep === 2) return renderNationForm();
      if (currentStep === 3) return renderNationPayment();
      if (currentStep === 4) return renderNationConfirmation();
    }

    if (registrationType === 'individuel') {
      if (currentStep === 2) return renderSimplifiedIndividualForm();
      if (currentStep === 3) {
        return passType === 'gratuit' ? renderIndividualConfirmation() : renderIndividualPaymentForm();
      }
      if (currentStep === 4) return renderIndividualConfirmation();
    }

    return null;
  };

  const sidebar = getSidebarContent();

  return (
    <div className="min-h-screen bg-[#0A192F] flex items-start md:items-center justify-center p-3 sm:p-4 md:p-6 lg:p-8 font-inter">
      <div className={`w-full ${showSidebar ? 'max-w-7xl' : 'max-w-4xl'} flex flex-col lg:flex-row bg-slate-900/40 backdrop-blur-xl border border-white/10 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl transition-all duration-500`}>

        {/* ── Sidebar Image (visible seulement étape 2+) ─────────────────── */}
        {showSidebar && (
          <div className="hidden lg:flex lg:w-2/5 relative bg-slate-800 flex-col justify-end p-10 min-h-[640px]">
            <div className="absolute inset-0 z-0">
              <img
                src={sidebar.image}
                alt="Brazzaville 2026"
                className="w-full h-full object-cover opacity-60 transition-all duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A192F] via-[#0A192F]/50 to-transparent"></div>
            </div>
            <div className="relative z-10 space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/10 backdrop-blur-md rounded-full border border-white/15">
                <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>
                <span className="text-[10px] font-black uppercase tracking-widest text-white">
                  {language === 'fr' ? 'Étape' : 'Step'} {residenceCountry === 'Congo (Republic of the Congo)' ? (currentStep - 1) : currentStep} / {residenceCountry === 'Congo (Republic of the Congo)' ? '3' : (passType === 'gratuit' ? '3' : '4')}
                </span>
              </div>
              <h2 className="text-3xl xl:text-4xl font-black text-white leading-tight uppercase tracking-tight">
                {sidebar.title}
              </h2>
              <p className="text-slate-300 text-base font-medium max-w-xs leading-relaxed">
                {sidebar.description}
              </p>
            </div>
          </div>
        )}

        {/* ── Bannière mobile (étapes 0 & 1 uniquement, image en haut) ───── */}
        {!showSidebar && (
          <div className="lg:hidden relative h-36 sm:h-44 overflow-hidden">
            <img
              src={sidebar.image}
              alt="Brazzaville 2026"
              className="w-full h-full object-cover opacity-50"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#0A192F]"></div>
            <div className="absolute bottom-4 left-4 right-4">
              <span className="text-white font-black text-lg uppercase tracking-tight">{sidebar.title}</span>
            </div>
          </div>
        )}

        {/* ── Zone de formulaire ─────────────────────────────────────────── */}
        <div className={`w-full ${showSidebar ? 'lg:w-3/5' : 'w-full'} flex flex-col`}>
          <div className="p-4 sm:p-6 md:p-8 lg:p-10 xl:p-14 overflow-y-auto" style={{maxHeight: showSidebar ? '90vh' : 'none'}}>

            {/* Message d'alerte */}
            {message.text && (
              <div className={`p-3 sm:p-4 rounded-xl mb-6 flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-500 ${
                message.type === 'success'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'bg-red-500/10 text-red-400 border border-red-500/20'
              }`}>
                {message.type === 'success' ? (
                  <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                )}
                <p className="text-sm font-bold">{message.text}</p>
              </div>
            )}

            {/* Contenu de l'étape */}
            {renderContent()}
          </div>
        </div>
      </div>

      {/* Bouton WhatsApp flottant */}
      <a
        href="https://wa.me/242066040900"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-[100] w-13 h-13 sm:w-14 sm:h-14 md:w-16 md:h-16 bg-[#25D366] text-white rounded-full flex items-center justify-center shadow-2xl hover:scale-110 transition-all active:scale-95"
      >
        <svg className="w-6 h-6 sm:w-7 sm:h-7" fill="currentColor" viewBox="0 0 448 512">
          <path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.7 17.7 69.3 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.1 0-65.6-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-5.5-2.8-23.2-8.5-44.2-27.1-16.4-14.6-27.4-32.6-30.6-38.2-3.2-5.6-.3-8.6 2.5-11.3 2.5-2.5 5.6-6.5 8.3-9.7 2.8-3.2 3.7-5.5 5.5-9.3 1.9-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 13.2 5.8 23.5 9.2 31.6 11.8 13.3 4.2 25.4 3.6 35 2.2 10.7-1.5 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z" />
        </svg>
      </a>
    </div>
  );
};

export default RegistrationForm;