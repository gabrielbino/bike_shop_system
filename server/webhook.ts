import { Router } from 'express';
import * as db from './db';

const webhookRouter = Router();

/**
 * Webhook endpoint to receive WhatsApp messages from WAHA
 * Docs: https://waha.devlike.pro/docs/how-to/webhooks/
 */
webhookRouter.post('/whatsapp', async (req, res) => {
  try {
    const event = req.body;
    
    console.log('[Webhook] Received WhatsApp event:', JSON.stringify(event, null, 2));

    // Check if it's a message event
    if (event.event === 'message' && event.payload) {
      const message = event.payload;
      
      // Only process text messages from clients (not from us)
      if (message.from && !message.fromMe && message.body) {
        const messageText = message.body.trim().toUpperCase();
        const phoneNumber = message.from.replace('@c.us', '');
        
        // Check if message is an approval
        if (messageText === 'APROVO' || messageText === 'APROVAR' || messageText === 'SIM' || messageText === 'OK') {
          await handleOrderApproval(phoneNumber);
        }
      }
    }

    res.status(200).json({ success: true });
  } catch (error) {
    console.error('[Webhook] Error processing WhatsApp webhook:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

/**
 * Handle order approval from WhatsApp message
 */
async function handleOrderApproval(phoneNumber: string) {
  try {
    // Find client by phone number
    const allClients = await db.getAllClients();
    const client = allClients.find(c => {
      const cleanPhone = c.phone.replace(/\D/g, '');
      const cleanIncoming = phoneNumber.replace(/\D/g, '');
      return cleanPhone.includes(cleanIncoming) || cleanIncoming.includes(cleanPhone);
    });

    if (!client) {
      console.log('[Webhook] Client not found for phone:', phoneNumber);
      return;
    }

    // Find the most recent quote order for this client
    const orders = await db.getClientOrders(client.id);
    const quoteOrder = orders.find(o => o.status === 'quote');

    if (!quoteOrder) {
      console.log('[Webhook] No pending quote found for client:', client.name);
      return;
    }

    // Update order status to approved
    await db.updateOrder(quoteOrder.id, {
      status: 'approved',
      approvedAt: new Date(),
    });

    // Log the approval
    await db.createAuditLog({
      userId: 0, // System action
      userName: 'WhatsApp Bot',
      action: 'APPROVE_ORDER_VIA_WHATSAPP',
      entity: 'order',
      entityId: quoteOrder.id,
      changes: JSON.stringify({ status: 'approved', client: client.name }),
      ipAddress: null,
      userAgent: 'WAHA Webhook',
    });

    console.log(`[Webhook] Order #${quoteOrder.id} approved by ${client.name} via WhatsApp`);
  } catch (error) {
    console.error('[Webhook] Error handling order approval:', error);
  }
}

export default webhookRouter;
