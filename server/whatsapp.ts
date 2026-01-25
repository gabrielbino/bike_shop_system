import axios from 'axios';

/**
 * WAHA (WhatsApp HTTP API) Integration
 * Docs: https://waha.devlike.pro/docs/how-to/send-messages/
 */

interface WAHAConfig {
  apiUrl: string;
  apiKey?: string;
  sessionName: string;
}

interface SendMessageParams {
  to: string;
  message: string;
}

interface SendMessageResponse {
  success: boolean;
  messageId?: string;
  error?: string;
}

class WhatsAppService {
  private config: WAHAConfig;

  constructor() {
    this.config = {
      apiUrl: process.env.WAHA_API_URL || 'http://localhost:3000',
      apiKey: process.env.WAHA_API_KEY,
      sessionName: process.env.WAHA_SESSION_NAME || 'default',
    };
  }

  private getHeaders() {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    
    if (this.config.apiKey) {
      headers['X-Api-Key'] = this.config.apiKey;
    }
    
    return headers;
  }

  private formatPhoneNumber(phone: string): string {
    // Remove all non-numeric characters
    let cleaned = phone.replace(/\D/g, '');
    
    // If doesn't start with country code, assume Brazil (+55)
    if (!cleaned.startsWith('55') && cleaned.length === 11) {
      cleaned = '55' + cleaned;
    }
    
    // WAHA format: number@c.us
    return `${cleaned}@c.us`;
  }

  /**
   * Send a text message via WhatsApp
   */
  async sendMessage(params: SendMessageParams): Promise<SendMessageResponse> {
    try {
      const chatId = this.formatPhoneNumber(params.to);
      
      const response = await axios.post(
        `${this.config.apiUrl}/api/sendText`,
        {
          session: this.config.sessionName,
          chatId: chatId,
          text: params.message,
        },
        {
          headers: this.getHeaders(),
          timeout: 30000,
        }
      );

      return {
        success: true,
        messageId: response.data?.id || response.data?.messageId,
      };
    } catch (error: any) {
      console.error('[WhatsApp] Error sending message:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to send message',
      };
    }
  }

  /**
   * Send a quote/budget message with formatted details
   */
  async sendQuote(params: {
    clientName: string;
    clientPhone: string;
    orderId: number;
    items: Array<{ name: string; quantity: number; price: string }>;
    totalAmount: string;
    discount: string;
    finalAmount: string;
    notes?: string;
    approvalLink: string;
  }): Promise<SendMessageResponse> {
    const itemsList = params.items
      .map(item => `• ${item.name} (${item.quantity}x) - R$ ${item.price}`)
      .join('\n');

    const message = `
🚴 *Orçamento da Oficina de Bicicletas*

Olá *${params.clientName}*!

Segue o orçamento do pedido #${params.orderId}:

*Serviços e Peças:*
${itemsList}

*Subtotal:* R$ ${params.totalAmount}
*Desconto:* R$ ${params.discount}
*TOTAL:* R$ ${params.finalAmount}

${params.notes ? `*Observações:* ${params.notes}\n` : ''}
Para aprovar este orçamento, clique no link abaixo:
${params.approvalLink}

Ou responda esta mensagem com *"APROVO"* para confirmar.

Qualquer dúvida, estamos à disposição!
    `.trim();

    return await this.sendMessage({
      to: params.clientPhone,
      message,
    });
  }

  /**
   * Send remarketing message to inactive clients
   */
  async sendRemarketingMessage(params: {
    clientName: string;
    clientPhone: string;
    message: string;
  }): Promise<SendMessageResponse> {
    const personalizedMessage = params.message.replace('{nome}', params.clientName);
    
    return await this.sendMessage({
      to: params.clientPhone,
      message: personalizedMessage,
    });
  }

  /**
   * Check if WhatsApp session is active
   */
  async checkSession(): Promise<{ active: boolean; error?: string }> {
    try {
      const response = await axios.get(
        `${this.config.apiUrl}/api/sessions/${this.config.sessionName}`,
        {
          headers: this.getHeaders(),
          timeout: 10000,
        }
      );

      return {
        active: response.data?.status === 'WORKING' || response.data?.status === 'READY',
      };
    } catch (error: any) {
      console.error('[WhatsApp] Error checking session:', error.response?.data || error.message);
      return {
        active: false,
        error: error.response?.data?.message || error.message || 'Failed to check session',
      };
    }
  }

  /**
   * Get QR code for WhatsApp authentication
   */
  async getQRCode(): Promise<{ qr?: string; error?: string }> {
    try {
      const response = await axios.get(
        `${this.config.apiUrl}/api/sessions/${this.config.sessionName}/qr`,
        {
          headers: this.getHeaders(),
          timeout: 10000,
        }
      );

      return {
        qr: response.data?.qr || response.data,
      };
    } catch (error: any) {
      console.error('[WhatsApp] Error getting QR code:', error.response?.data || error.message);
      return {
        error: error.response?.data?.message || error.message || 'Failed to get QR code',
      };
    }
  }

  /**
   * Start WhatsApp session
   */
  async startSession(): Promise<{ success: boolean; error?: string }> {
    try {
      await axios.post(
        `${this.config.apiUrl}/api/sessions/start`,
        {
          name: this.config.sessionName,
          config: {
            webhooks: [
              {
                url: `${process.env.PUBLIC_URL || 'http://localhost:3000'}/api/webhook/whatsapp`,
                events: ['message'],
              },
            ],
          },
        },
        {
          headers: this.getHeaders(),
          timeout: 30000,
        }
      );

      return { success: true };
    } catch (error: any) {
      console.error('[WhatsApp] Error starting session:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to start session',
      };
    }
  }
}

export const whatsappService = new WhatsAppService();

/**
 * Helper to generate approval link for quotes
 */
export function generateApprovalLink(orderId: number): string {
  const baseUrl = process.env.PUBLIC_URL || 'http://localhost:3000';
  return `${baseUrl}/approve-quote/${orderId}`;
}
