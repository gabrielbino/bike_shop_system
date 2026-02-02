import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import * as db from "./db";
import { storagePut } from "./storage";
import { whatsappService, generateApprovalLink } from "./whatsapp";

// ==================== MIDDLEWARE ====================

const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin') {
    throw new TRPCError({ 
      code: 'FORBIDDEN',
      message: 'Apenas administradores podem acessar este recurso' 
    });
  }
  return next({ ctx });
});

const operatorOrAdminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin' && ctx.user.role !== 'operator') {
    throw new TRPCError({ 
      code: 'FORBIDDEN',
      message: 'Acesso negado' 
    });
  }
  return next({ ctx });
});

// ==================== AUDIT LOG HELPER ====================

async function logAction(
  userId: number,
  userName: string | null,
  action: string,
  entity: string,
  entityId: number | null,
  changes: any,
  req: any
) {
  await db.createAuditLog({
    userId,
    userName: userName || 'Unknown',
    action,
    entity,
    entityId,
    changes: JSON.stringify(changes),
    ipAddress: req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress,
    userAgent: req.headers['user-agent'] || null,
  });
}

// ==================== ROUTERS ====================

export const appRouter = router({
  system: systemRouter,
  
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ==================== USERS ====================
  
  users: router({
    list: adminProcedure.query(async () => {
      return await db.getAllUsers();
    }),
    
    updateStatus: adminProcedure
      .input(z.object({ userId: z.number(), isActive: z.boolean() }))
      .mutation(async ({ input, ctx }) => {
        const user = await db.updateUserStatus(input.userId, input.isActive);
        await logAction(ctx.user.id, ctx.user.name, 'UPDATE_USER_STATUS', 'user', input.userId, input, ctx.req);
        return user;
      }),
    
    updateRole: adminProcedure
      .input(z.object({ userId: z.number(), role: z.enum(['user', 'admin', 'operator']) }))
      .mutation(async ({ input, ctx }) => {
        const user = await db.updateUserRole(input.userId, input.role);
        await logAction(ctx.user.id, ctx.user.name, 'UPDATE_USER_ROLE', 'user', input.userId, input, ctx.req);
        return user;
      }),
    
    create: adminProcedure
      .input(z.object({
        name: z.string(),
        email: z.string().email(),
        role: z.enum(['user', 'admin']),
      }))
      .mutation(async ({ input, ctx }) => {
        const user = await db.createUser(input);
        await logAction(ctx.user.id, ctx.user.name, 'CREATE_USER', 'user', user?.id || 0, input, ctx.req);
        return user;
      }),
    
    update: adminProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().optional(),
        email: z.string().email().optional(),
        role: z.enum(['user', 'admin']),
      }))
      .mutation(async ({ input, ctx }) => {
        const user = await db.updateUser(input.id, input);
        await logAction(ctx.user.id, ctx.user.name, 'UPDATE_USER', 'user', input.id, input, ctx.req);
        return user;
      }),
    
    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const user = await db.deleteUser(input.id);
        await logAction(ctx.user.id, ctx.user.name, 'DELETE_USER', 'user', input.id, input, ctx.req);
        return user;
      }),
  }),

  // ==================== CLIENTS ====================
  
  clients: router({
    list: operatorOrAdminProcedure.query(async () => {
      return await db.getAllClients();
    }),
    
    getById: operatorOrAdminProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getClientById(input.id);
      }),
    
    search: operatorOrAdminProcedure
      .input(z.object({ query: z.string() }))
      .query(async ({ input }) => {
        return await db.searchClients(input.query);
      }),
    
    create: operatorOrAdminProcedure
      .input(z.object({
        name: z.string().min(1),
        phone: z.string().min(1),
        email: z.string().email().optional(),
        address: z.string().optional(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const client = await db.createClient({
          ...input,
          createdBy: ctx.user.id,
        });
        await logAction(ctx.user.id, ctx.user.name, 'CREATE_CLIENT', 'client', client?.id || null, input, ctx.req);
        return client;
      }),
    
    update: operatorOrAdminProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        phone: z.string().min(1).optional(),
        email: z.string().email().optional(),
        address: z.string().optional(),
        notes: z.string().optional(),
        lastServiceDate: z.date().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const { id, ...data } = input;
        const client = await db.updateClient(id, data);
        await logAction(ctx.user.id, ctx.user.name, 'UPDATE_CLIENT', 'client', id, data, ctx.req);
        return client;
      }),
    
    delete: operatorOrAdminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const result = await db.deleteClient(input.id);
        await logAction(ctx.user.id, ctx.user.name, 'DELETE_CLIENT', 'client', input.id, {}, ctx.req);
        return result;
      }),
    
    getOrders: operatorOrAdminProcedure
      .input(z.object({ clientId: z.number() }))
      .query(async ({ input }) => {
        return await db.getClientOrders(input.clientId);
      }),
    
    getInactive: operatorOrAdminProcedure
      .input(z.object({ daysThreshold: z.number().optional() }))
      .query(async ({ input }) => {
        const threshold = input.daysThreshold || 180;
        return await db.getInactiveClients(threshold);
      }),
  }),

  // ==================== SERVICES ====================
  
  services: router({
    list: operatorOrAdminProcedure.query(async () => {
      return await db.getAllServices();
    }),
    
    getById: operatorOrAdminProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getServiceById(input.id);
      }),
    
    create: adminProcedure
      .input(z.object({
        name: z.string().min(1),
        description: z.string().optional(),
        type: z.enum(['service', 'part']),
        defaultPrice: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        const service = await db.createService({
          ...input,
          createdBy: ctx.user.id,
        });
        await logAction(ctx.user.id, ctx.user.name, 'CREATE_SERVICE', 'service', service?.id || null, input, ctx.req);
        return service;
      }),
    
    update: adminProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        description: z.string().optional(),
        type: z.enum(['service', 'part']).optional(),
        defaultPrice: z.string().optional(),
        isActive: z.boolean().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const { id, ...data } = input;
        const service = await db.updateService(id, data);
        await logAction(ctx.user.id, ctx.user.name, 'UPDATE_SERVICE', 'service', id, data, ctx.req);
        return service;
      }),
    
    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const result = await db.deleteService(input.id);
        await logAction(ctx.user.id, ctx.user.name, 'DELETE_SERVICE', 'service', input.id, {}, ctx.req);
        return result;
      }),
  }),

  // ==================== ORDERS ====================
  
  orders: router({
    list: operatorOrAdminProcedure.query(async () => {
      return await db.getAllOrders();
    }),
    
    getById: operatorOrAdminProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getOrderById(input.id);
      }),
    
    getWithDetails: operatorOrAdminProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getOrderWithDetails(input.id);
      }),
    
    getByStatus: operatorOrAdminProcedure
      .input(z.object({ status: z.enum(['quote', 'approved', 'in_progress', 'completed', 'cancelled']) }))
      .query(async ({ input }) => {
        return await db.getOrdersByStatus(input.status);
      }),
    
    create: operatorOrAdminProcedure
      .input(z.object({
        clientId: z.number(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const order = await db.createOrder({
          ...input,
          status: 'quote',
          totalAmount: '0.00',
          discount: '0.00',
          finalAmount: '0.00',
          createdBy: ctx.user.id,
        });
        await logAction(ctx.user.id, ctx.user.name, 'CREATE_ORDER', 'order', order?.id || null, input, ctx.req);
        return order;
      }),
    
    update: operatorOrAdminProcedure
      .input(z.object({
        id: z.number(),
        status: z.enum(['quote', 'approved', 'in_progress', 'completed', 'cancelled']).optional(),
        totalAmount: z.string().optional(),
        discount: z.string().optional(),
        finalAmount: z.string().optional(),
        notes: z.string().optional(),
        approvedAt: z.date().optional().nullable(),
        completedAt: z.date().optional().nullable(),
      }))
      .mutation(async ({ input, ctx }) => {
        const { id, ...data } = input;
        const order = await db.updateOrder(id, { ...data, updatedBy: ctx.user.id });
        await logAction(ctx.user.id, ctx.user.name, 'UPDATE_ORDER', 'order', id, data, ctx.req);
        return order;
      }),
    
    updateStatus: operatorOrAdminProcedure
      .input(z.object({
        id: z.number(),
        status: z.enum(['quote', 'approved', 'in_progress', 'completed', 'cancelled']),
      }))
      .mutation(async ({ input, ctx }) => {
        const order = await db.updateOrderStatus(input.id, input.status);
        await logAction(ctx.user.id, ctx.user.name, 'UPDATE_ORDER_STATUS', 'order', input.id, { status: input.status }, ctx.req);
        return order;
      }),
    
    delete: operatorOrAdminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const result = await db.deleteOrder(input.id);
        await logAction(ctx.user.id, ctx.user.name, 'DELETE_ORDER', 'order', input.id, {}, ctx.req);
        return result;
      }),
    
    getItems: operatorOrAdminProcedure
      .input(z.object({ orderId: z.number() }))
      .query(async ({ input }) => {
        return await db.getOrderItems(input.orderId);
      }),
    
    addItem: operatorOrAdminProcedure
      .input(z.object({
        orderId: z.number(),
        serviceId: z.number(),
        quantity: z.number(),
        unitPrice: z.string(),
        subtotal: z.string(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const item = await db.createOrderItem(input);
        await logAction(ctx.user.id, ctx.user.name, 'ADD_ORDER_ITEM', 'orderItem', item?.id || null, input, ctx.req);
        return item;
      }),
    
    updateItem: operatorOrAdminProcedure
      .input(z.object({
        id: z.number(),
        quantity: z.number().optional(),
        unitPrice: z.string().optional(),
        subtotal: z.string().optional(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const { id, ...data } = input;
        const item = await db.updateOrderItem(id, data);
        await logAction(ctx.user.id, ctx.user.name, 'UPDATE_ORDER_ITEM', 'orderItem', id, data, ctx.req);
        return item;
      }),
    
    removeItem: operatorOrAdminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const result = await db.deleteOrderItem(input.id);
        await logAction(ctx.user.id, ctx.user.name, 'REMOVE_ORDER_ITEM', 'orderItem', input.id, {}, ctx.req);
        return result;
      }),
    
    getAttachments: operatorOrAdminProcedure
      .input(z.object({ orderId: z.number() }))
      .query(async ({ input }) => {
        return await db.getOrderAttachments(input.orderId);
      }),
    
    uploadAttachment: operatorOrAdminProcedure
      .input(z.object({
        orderId: z.number(),
        fileName: z.string(),
        fileData: z.string(),
        mimeType: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        const buffer = Buffer.from(input.fileData, 'base64');
        const fileKey = `orders/${input.orderId}/${Date.now()}-${input.fileName}`;
        const { url } = await storagePut(fileKey, buffer, input.mimeType);
        
        const attachment = await db.createOrderAttachment({
          orderId: input.orderId,
          fileKey,
          fileUrl: url,
          fileName: input.fileName,
          mimeType: input.mimeType,
          fileSize: buffer.length,
          uploadedBy: ctx.user.id,
        });
        
        await logAction(ctx.user.id, ctx.user.name, 'UPLOAD_ATTACHMENT', 'orderAttachment', attachment?.id || null, { orderId: input.orderId, fileName: input.fileName }, ctx.req);
        return attachment;
      }),
    
    deleteAttachment: operatorOrAdminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const result = await db.deleteOrderAttachment(input.id);
        await logAction(ctx.user.id, ctx.user.name, 'DELETE_ATTACHMENT', 'orderAttachment', input.id, {}, ctx.req);
        return result;
      }),
  }),

  // ==================== SYSTEM SETTINGS ====================
  
  settings: router({
    get: adminProcedure
      .input(z.object({ key: z.string() }))
      .query(async ({ input }) => {
        return await db.getSystemSetting(input.key);
      }),
    
    getAll: adminProcedure.query(async () => {
      return await db.getAllSystemSettings();
    }),
    
    upsert: adminProcedure
      .input(z.object({
        key: z.string(),
        value: z.string(),
        description: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const setting = await db.upsertSystemSetting({
          ...input,
          updatedBy: ctx.user.id,
        });
        await logAction(ctx.user.id, ctx.user.name, 'UPDATE_SETTING', 'systemSetting', null, input, ctx.req);
        return setting;
      }),
  }),

  // ==================== REMARKETING ====================
  
  remarketing: router({
    getInactiveClients: operatorOrAdminProcedure
      .input(z.object({ daysThreshold: z.number().optional() }))
      .query(async ({ input }) => {
        const threshold = input.daysThreshold || 180;
        return await db.getInactiveClients(threshold);
      }),
    
    createCampaign: operatorOrAdminProcedure
      .input(z.object({
        name: z.string(),
        message: z.string(),
        clientIds: z.array(z.number()),
      }))
      .mutation(async ({ input, ctx }) => {
        const campaign = await db.createRemarketingCampaign({
          name: input.name,
          message: input.message,
          recipientCount: input.clientIds.length,
          successCount: 0,
          failureCount: 0,
          createdBy: ctx.user.id,
        });
        
        if (campaign) {
          for (const clientId of input.clientIds) {
            await db.createRemarketingRecipient({
              campaignId: campaign.id,
              clientId,
              status: 'pending',
            });
          }
        }
        
        await logAction(ctx.user.id, ctx.user.name, 'CREATE_REMARKETING_CAMPAIGN', 'remarketingCampaign', campaign?.id || null, input, ctx.req);
        return campaign;
      }),
    
    listCampaigns: operatorOrAdminProcedure.query(async () => {
      return await db.getAllRemarketingCampaigns();
    }),
    
    getRecipients: operatorOrAdminProcedure
      .input(z.object({ campaignId: z.number() }))
      .query(async ({ input }) => {
        return await db.getRemarketingRecipients(input.campaignId);
      }),
  }),

  // ==================== DASHBOARD ====================
  
  dashboard: router({
    getStats: operatorOrAdminProcedure.query(async () => {
      return await db.getDashboardStats();
    }),
  }),

  // ==================== WHATSAPP ====================
  
  whatsapp: router({
    checkSession: operatorOrAdminProcedure.query(async () => {
      return await whatsappService.checkSession();
    }),
    
    getQRCode: operatorOrAdminProcedure.query(async () => {
      return await whatsappService.getQRCode();
    }),
    
    startSession: adminProcedure.mutation(async () => {
      return await whatsappService.startSession();
    }),
    
    sendQuote: operatorOrAdminProcedure
      .input(z.object({ orderId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const order = await db.getOrderById(input.orderId);
        if (!order) throw new TRPCError({ code: 'NOT_FOUND', message: 'Pedido n\u00e3o encontrado' });
        
        const client = await db.getClientById(order.clientId);
        if (!client) throw new TRPCError({ code: 'NOT_FOUND', message: 'Cliente n\u00e3o encontrado' });
        
        const items = await db.getOrderItems(input.orderId);
        const itemsWithDetails = await Promise.all(
          items.map(async (item) => {
            const service = await db.getServiceById(item.serviceId);
            return {
              name: service?.name || 'Item',
              quantity: item.quantity,
              price: item.subtotal,
            };
          })
        );
        
        const approvalLink = generateApprovalLink(input.orderId);
        
        const result = await whatsappService.sendQuote({
          clientName: client.name,
          clientPhone: client.phone,
          orderId: order.id,
          items: itemsWithDetails,
          totalAmount: order.totalAmount.toString(),
          discount: order.discount?.toString() || '0.00',
          finalAmount: order.finalAmount.toString(),
          notes: order.notes || undefined,
          approvalLink,
        });
        
        await logAction(ctx.user.id, ctx.user.name, 'SEND_QUOTE_WHATSAPP', 'order', input.orderId, { success: result.success }, ctx.req);
        return result;
      }),
    
    sendRemarketingMessage: operatorOrAdminProcedure
      .input(z.object({
        clientId: z.number(),
        message: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        const client = await db.getClientById(input.clientId);
        if (!client) throw new TRPCError({ code: 'NOT_FOUND', message: 'Cliente n\u00e3o encontrado' });
        
        const result = await whatsappService.sendRemarketingMessage({
          clientName: client.name,
          clientPhone: client.phone,
          message: input.message,
        });
        
        await logAction(ctx.user.id, ctx.user.name, 'SEND_REMARKETING_WHATSAPP', 'client', input.clientId, { success: result.success }, ctx.req);
        return result;
      }),
  }),

  // ==================== ORDER ITEMS ====================
  
  orderItems: router({    add: operatorOrAdminProcedure
      .input(z.object({
        orderId: z.number(),
        serviceId: z.number(),
        quantity: z.number(),
        unitPrice: z.number(),
      }))
      .mutation(async ({ input, ctx }) => {
        const subtotal = input.quantity * input.unitPrice;
        const item = await db.createOrderItem({
          orderId: input.orderId,
          serviceId: input.serviceId,
          quantity: input.quantity,
          unitPrice: input.unitPrice.toString(),
          subtotal: subtotal.toString(),
        });
        
        // Recalcular total do pedido
        await db.recalculateOrderTotal(input.orderId);
        
        await logAction(ctx.user.id, ctx.user.name, 'ADD_ORDER_ITEM', 'orderItem', item?.id || null, input, ctx.req);
        return item;
      }),
    
    remove: operatorOrAdminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const item = await db.getOrderItemById(input.id);
        if (!item) throw new TRPCError({ code: 'NOT_FOUND', message: 'Item não encontrado' });
        
        await db.deleteOrderItem(input.id);
        
        // Recalcular total do pedido
        await db.recalculateOrderTotal(item.orderId);
        
        await logAction(ctx.user.id, ctx.user.name, 'REMOVE_ORDER_ITEM', 'orderItem', input.id, {}, ctx.req);
        return { success: true };
      }),
  }),

  // ==================== ATTACHMENTS ====================
  
  attachments: router({
    upload: operatorOrAdminProcedure
      .input(z.object({
        orderId: z.number(),
        fileName: z.string(),
        mimeType: z.string(),
        fileSize: z.number(),
        fileBuffer: z.string(), // base64
      }))
      .mutation(async ({ input, ctx }) => {
        const buffer = Buffer.from(input.fileBuffer, 'base64');
        const fileKey = `orders/${input.orderId}/${Date.now()}-${input.fileName}`;
        
        const { url } = await storagePut(fileKey, buffer, input.mimeType);
        
        const attachment = await db.createOrderAttachment({
          orderId: input.orderId,
          fileUrl: url,
          fileKey,
          fileName: input.fileName,
          mimeType: input.mimeType,
          fileSize: input.fileSize,
          uploadedBy: ctx.user.id,
        });
        
        await logAction(ctx.user.id, ctx.user.name, 'UPLOAD_ATTACHMENT', 'attachment', attachment?.id || null, { fileName: input.fileName }, ctx.req);
        return attachment;
      }),
    
    delete: operatorOrAdminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        await db.deleteOrderAttachment(input.id);
        await logAction(ctx.user.id, ctx.user.name, 'DELETE_ATTACHMENT', 'attachment', input.id, {}, ctx.req);
        return { success: true };
      }),
  }),

  // ==================== AUDIT LOGS ====================
  
  auditLogs: router({
    list: adminProcedure
      .input(z.object({ limit: z.number().optional() }))
      .query(async ({ input }) => {
        return await db.getAuditLogs(input.limit || 100);
      }),
    
    getByEntity: adminProcedure
      .input(z.object({ entity: z.string(), entityId: z.number() }))
      .query(async ({ input }) => {
        return await db.getAuditLogsByEntity(input.entity, input.entityId);
      }),
  }),
});

export type AppRouter = typeof appRouter;
