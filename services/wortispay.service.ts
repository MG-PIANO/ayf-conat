interface WortispayConfig {
  apikey: string;
  apinumc: string;
  baseUrl: string;
}

interface PaymentRequest {
  operator: 'airtel' | 'mtn' | 'cb';
  clientkey: string;
  tel: string;
  montant: number;
  reference: string;
  devis: string;
  description: string;
  url_success?: string;
  url_error?: string;
  url_callback?: string;
  callback_url?: string;
  type?: string;
}

class WortispayService {
  private config: { proxyUrl: string };
  private accessToken: string | null = null;
  private tokenExpiry: Date | null = null;

  constructor() {
    this.config = {
      // Points to our local proxy to avoid CORS issues
      proxyUrl: "/api/wortis_proxy.php"
    };
  }

  private async getAccessToken(): Promise<string> {
    if (this.accessToken && this.tokenExpiry && this.tokenExpiry > new Date()) {
      return this.accessToken;
    }

    try {
      console.log('🔄 [TOKEN] Demande via Proxy...');
      const response = await fetch(`${this.config.proxyUrl}?action=token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({})
      });

      const responseText = await response.text();
      if (!response.ok) {
        throw new Error(`Token proxy error: ${response.status} - ${responseText}`);
      }

      const data = JSON.parse(responseText);
      this.accessToken = data.access_token;
      this.tokenExpiry = new Date(Date.now() + 55 * 60 * 1000);

      return this.accessToken || "";
    } catch (error) {
      console.error('💥 [TOKEN] Erreur via Proxy:', error);
      throw error;
    }
  }

  /**
   * Initiate Mobile Money payment (MOMO)
   */
  async initiatePayment(paymentData: PaymentRequest): Promise<any> {
    try {
      const token = await this.getAccessToken();

      console.log('🔵 [PAYMENT-MOMO] Initié via Proxy...');
      const response = await fetch(`${this.config.proxyUrl}?action=push`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(paymentData)
      });

      const responseText = await response.text();
      if (responseText && responseText.trim() !== '') {
        try {
          return JSON.parse(responseText);
        } catch (e) {
          console.log('🟡 [PAYMENT-MOMO] Pas du JSON valide');
        }
      }

      if (response.status === 200) {
        return {
          code: 200,
          response: {
            data: { transaction: { id: `TEMP-${Date.now()}`, status: "PENDING" } },
            status: { success: true, message: "Transaction MOMO initiée" }
          }
        };
      }

      throw new Error(`Échec du paiement MOMO (${response.status})`);
    } catch (error) {
      console.error('💥 [PAYMENT-MOMO] Erreur Proxy:', error);
      throw error;
    }
  }

  /**
   * Initiate Card payment (Visa/Mastercard)
   */
  async initiateCardPayment(paymentData: Omit<PaymentRequest, 'operator'>): Promise<any> {
    try {
      const token = await this.getAccessToken();

      console.log('🔵 [PAYMENT-CARD] Initié via Proxy...');
      const response = await fetch(`${this.config.proxyUrl}?action=push`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...paymentData,
          operator: "cb",
          clientkey: "wortis"
        })
      });

      const responseText = await response.text();
      if (responseText && responseText.trim() !== '') {
        try {
          return JSON.parse(responseText);
        } catch (e) {
          console.log('🟡 [PAYMENT-CARD] Pas du JSON valide');
        }
      }

      if (response.status === 200) {
        return {
          code: 200,
          response: {
            data: { transaction: { id: `TEMP-CARD-${Date.now()}`, status: "PENDING" } },
            status: { success: true, message: "Transaction par carte initiée" }
          }
        };
      }

      throw new Error(`Échec du paiement par carte (${response.status})`);
    } catch (error) {
      console.error('💥 [PAYMENT-CARD] Erreur Proxy:', error);
      throw error;
    }
  }

  async checkPaymentStatus(operator: 'airtel' | 'mtn' | 'cb', id_wp: string): Promise<any> {
    try {
      const token = await this.getAccessToken();

      const response = await fetch(`${this.config.proxyUrl}?action=check`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          operator,
          clientkey: "wortis",
          id_wp
        })
      });

      const responseText = await response.text();
      if (!responseText) {
        return { status: "PENDING" };
      }

      try {
        return JSON.parse(responseText);
      } catch {
        return { status: "PENDING" };
      }
    } catch (error) {
      // On logue un avertissement plutôt qu'une erreur car le polling va réessayer
      console.warn('🟡 [CHECK] Problème de réseau (sera réessayé):', error);
      throw error;
    }
  }

  /**
   * Check payment status in our local database
   */
  async checkLocalStatus(inscriptionId: number): Promise<any> {
    try {
      const response = await fetch(`/api/check_inscription_status.php?id=${inscriptionId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      return await response.json();
    } catch (error) {
      console.warn('🟡 [LOCAL-CHECK] Erreur:', error);
      return { success: false };
    }
  }
}

export const wortispayService = new WortispayService();
export type { PaymentRequest };