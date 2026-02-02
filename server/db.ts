/**
 * Database Access Layer
 * 
 * Este módulo fornece funções helpers para acesso ao banco de dados usando Drizzle ORM.
 * Todas as queries ao banco devem ser encapsuladas aqui para facilitar reutilização e manutenção.
 * 
 * Padrões:
 * - Todas as funções são assíncronas e retornam Promises
 * - Funções de leitura retornam objetos ou arrays tipados
 * - Funções de escrita retornam void ou o objeto criado
 * - Erros são logados e propagados para o caller
 * 
 * @module server/db
 */

import { eq, and, or, desc, sql, gte, lt, lte, like } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, 
  users, 
  clients, 
  services, 
  orders, 
  orderItems, 
  orderAttachments, 
  systemSettings, 
  remarketingCampaigns, 
  remarketingRecipients, 
  auditLogs,
  InsertClient,
  InsertService,
  InsertOrder,
  InsertOrderItem,
  InsertOrderAttachment,
  InsertSystemSetting,
  InsertRemarketingCampaign,
  InsertRemarketingRecipient,
  InsertAuditLog
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

/**
 * Obtém a instância do Drizzle ORM conectada ao banco de dados.
 * 
 * A conexão é criada lazy (apenas quando necessária) e reutilizada em todas as requisições.
 * Se a conexão falhar, retorna null e loga o erro no console.
 * 
 * @returns {Promise<ReturnType<typeof drizzle> | null>} Instância do Drizzle ORM ou null se falhar
 * 
 * @example
 * const db = await getDb();
 * if (!db) {
 *   console.error("Database not available");
 *   return;
 * }
 * const users = await db.select().from(users);
 */
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ==================== USER FUNCTIONS ====================

/**
 * Cria ou atualiza um usuário no banco de dados.
 * 
 * Esta função é chamada durante o callback OAuth para sincronizar dados do usuário.
 * Se o usuário já existe (baseado em openId), seus dados são atualizados.
 * Se não existe, um novo registro é criado.
 * 
 * Regras especiais:
 * - Se o openId corresponde ao OWNER_OPEN_ID, o usuário é automaticamente admin
 * - lastSignedIn é sempre atualizado para a data atual
 * - Campos undefined são ignorados, null é salvo como NULL no banco
 * 
 * @param {InsertUser} user - Dados do usuário para inserir/atualizar
 * @param {string} user.openId - Identificador único OAuth (obrigatório)
 * @param {string} [user.name] - Nome completo do usuário
 * @param {string} [user.email] - Email do usuário
 * @param {string} [user.loginMethod] - Método de login (manus, google, etc)
 * @param {'admin'|'operator'|'user'} [user.role] - Perfil de acesso
 * @param {Date} [user.lastSignedIn] - Data de último login
 * 
 * @returns {Promise<void>}
 * @throws {Error} Se openId não for fornecido
 * 
 * @example
 * await upsertUser({
 *   openId: 'oauth-user-123',
 *   name: 'João Silva',
 *   email: 'joao@example.com',
 *   loginMethod: 'manus',
 *   role: 'operator'
 * });
 */
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getAllUsers() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(users).orderBy(desc(users.createdAt));
}

export async function updateUserStatus(userId: number, isActive: boolean) {
  const db = await getDb();
  if (!db) return null;
  await db.update(users).set({ isActive }).where(eq(users.id, userId));
  return await db.select().from(users).where(eq(users.id, userId)).limit(1).then(r => r[0]);
}

export async function updateUserRole(userId: number, role: "user" | "admin" | "operator") {
  const db = await getDb();
  if (!db) return null;
  await db.update(users).set({ role }).where(eq(users.id, userId));
  return await db.select().from(users).where(eq(users.id, userId)).limit(1).then(r => r[0]);
}

export async function createUser(data: { name: string; email: string; role: "user" | "admin" }) {
  const db = await getDb();
  if (!db) return null;
  
  // Generate a temporary openId (in production, this should be handled by OAuth)
  const tempOpenId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  await db.insert(users).values({
    openId: tempOpenId,
    name: data.name,
    email: data.email,
    role: data.role,
    loginMethod: 'manual',
  });
  
  // Get the newly created user by openId
  return await db.select().from(users).where(eq(users.openId, tempOpenId)).limit(1).then(r => r[0]);
}

export async function updateUser(userId: number, data: { name?: string; email?: string; role: "user" | "admin" }) {
  const db = await getDb();
  if (!db) return null;
  
  const updateData: any = { role: data.role };
  if (data.name !== undefined) updateData.name = data.name;
  if (data.email !== undefined) updateData.email = data.email;
  
  await db.update(users).set(updateData).where(eq(users.id, userId));
  return await db.select().from(users).where(eq(users.id, userId)).limit(1).then(r => r[0]);
}

export async function deleteUser(userId: number) {
  const db = await getDb();
  if (!db) return null;
  
  // Soft delete by marking as inactive (if you have an isActive field)
  // For now, we'll just delete the user
  await db.delete(users).where(eq(users.id, userId));
  return { success: true };
}

// ==================== CLIENT FUNCTIONS ====================

export async function getAllClients() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(clients).orderBy(desc(clients.createdAt));
}

export async function getClientById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(clients).where(eq(clients.id, id)).limit(1);
  return result[0] || null;
}

export async function searchClients(query: string) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(clients).where(
    or(
      like(clients.name, `%${query}%`),
      like(clients.phone, `%${query}%`),
      like(clients.email, `%${query}%`)
    )
  ).orderBy(desc(clients.createdAt));
}

export async function createClient(data: InsertClient) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(clients).values(data);
  return await getClientById(Number(result[0].insertId));
}

export async function updateClient(id: number, data: Partial<InsertClient>) {
  const db = await getDb();
  if (!db) return null;
  await db.update(clients).set(data).where(eq(clients.id, id));
  return await getClientById(id);
}

export async function deleteClient(id: number) {
  const db = await getDb();
  if (!db) return false;
  await db.delete(clients).where(eq(clients.id, id));
  return true;
}

export async function getClientOrders(clientId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(orders).where(eq(orders.clientId, clientId)).orderBy(desc(orders.createdAt));
}

export async function getInactiveClients(daysThreshold: number) {
  const db = await getDb();
  if (!db) return [];
  const thresholdDate = new Date();
  thresholdDate.setDate(thresholdDate.getDate() - daysThreshold);
  
  return await db.select().from(clients).where(
    or(
      lte(clients.lastServiceDate, thresholdDate),
      sql`${clients.lastServiceDate} IS NULL`
    )
  ).orderBy(desc(clients.lastServiceDate));
}

// ==================== SERVICE FUNCTIONS ====================

export async function getAllServices() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(services).where(eq(services.isActive, true)).orderBy(desc(services.createdAt));
}

export async function getServiceById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(services).where(eq(services.id, id)).limit(1);
  return result[0] || null;
}

export async function createService(data: InsertService) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(services).values(data);
  return await getServiceById(Number(result[0].insertId));
}

export async function updateService(id: number, data: Partial<InsertService>) {
  const db = await getDb();
  if (!db) return null;
  await db.update(services).set(data).where(eq(services.id, id));
  return await getServiceById(id);
}

export async function deleteService(id: number) {
  const db = await getDb();
  if (!db) return false;
  await db.update(services).set({ isActive: false }).where(eq(services.id, id));
  return true;
}

// ==================== ORDER FUNCTIONS ====================

export async function getAllOrders() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(orders).orderBy(desc(orders.createdAt));
}

export async function getOrderById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  return result[0] || null;
}

export async function getOrderWithDetails(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const order = await getOrderById(id);
  if (!order) return null;
  
  const client = await getClientById(order.clientId);
  const items = await db.select({
    id: orderItems.id,
    orderId: orderItems.orderId,
    serviceId: orderItems.serviceId,
    quantity: orderItems.quantity,
    unitPrice: orderItems.unitPrice,
    totalPrice: orderItems.subtotal,
    service: services,
  }).from(orderItems)
    .leftJoin(services, eq(orderItems.serviceId, services.id))
    .where(eq(orderItems.orderId, id));
  
  const attachments = await db.select().from(orderAttachments).where(eq(orderAttachments.orderId, id));
  
  return {
    ...order,
    client,
    items,
    attachments,
  };
}

export async function updateOrderStatus(id: number, status: string) {
  const db = await getDb();
  if (!db) return null;
  
  const updateData: any = { status };
  
  if (status === 'approved') {
    updateData.approvedAt = new Date();
  } else if (status === 'completed') {
    updateData.completedAt = new Date();
  }
  
  await db.update(orders).set(updateData).where(eq(orders.id, id));
  return await getOrderById(id);
}

export async function getOrdersByStatus(status: string) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(orders).where(eq(orders.status, status as any)).orderBy(desc(orders.createdAt));
}

export async function createOrder(data: InsertOrder) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(orders).values(data);
  return await getOrderById(Number(result[0].insertId));
}

export async function updateOrder(id: number, data: Partial<InsertOrder>) {
  const db = await getDb();
  if (!db) return null;
  await db.update(orders).set(data).where(eq(orders.id, id));
  return await getOrderById(id);
}

export async function deleteOrder(id: number) {
  const db = await getDb();
  if (!db) return false;
  await db.delete(orders).where(eq(orders.id, id));
  return true;
}

// ==================== ORDER ITEM FUNCTIONS ====================

export async function getOrderItems(orderId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
}

export async function createOrderItem(data: InsertOrderItem) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(orderItems).values(data);
  const insertId = Number(result[0].insertId);
  const item = await db.select().from(orderItems).where(eq(orderItems.id, insertId)).limit(1);
  return item[0] || null;
}

export async function updateOrderItem(id: number, data: Partial<InsertOrderItem>) {
  const db = await getDb();
  if (!db) return null;
  await db.update(orderItems).set(data).where(eq(orderItems.id, id));
  const item = await db.select().from(orderItems).where(eq(orderItems.id, id)).limit(1);
  return item[0] || null;
}

export async function getOrderItemById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(orderItems).where(eq(orderItems.id, id)).limit(1);
  return result[0] || null;
}

export async function deleteOrderItem(id: number) {
  const db = await getDb();
  if (!db) return false;
  await db.delete(orderItems).where(eq(orderItems.id, id));
  return true;
}

export async function recalculateOrderTotal(orderId: number) {
  const db = await getDb();
  if (!db) return;
  
  const items = await getOrderItems(orderId);
  const totalAmount = items.reduce((sum, item) => sum + parseFloat(item.subtotal), 0);
  
  const order = await getOrderById(orderId);
  if (!order) return;
  
  const discount = parseFloat(order.discount || '0');
  const finalAmount = totalAmount - discount;
  
  await updateOrder(orderId, {
    totalAmount: totalAmount.toFixed(2),
    finalAmount: finalAmount.toFixed(2),
  });
}

// ==================== ORDER ATTACHMENT FUNCTIONS ====================

export async function getOrderAttachments(orderId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(orderAttachments).where(eq(orderAttachments.orderId, orderId));
}

export async function createOrderAttachment(data: InsertOrderAttachment) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(orderAttachments).values(data);
  const insertId = Number(result[0].insertId);
  const attachment = await db.select().from(orderAttachments).where(eq(orderAttachments.id, insertId)).limit(1);
  return attachment[0] || null;
}

export async function deleteOrderAttachment(id: number) {
  const db = await getDb();
  if (!db) return false;
  await db.delete(orderAttachments).where(eq(orderAttachments.id, id));
  return true;
}

// ==================== SYSTEM SETTINGS FUNCTIONS ====================

export async function getSystemSetting(key: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(systemSettings).where(eq(systemSettings.key, key)).limit(1);
  return result[0] || null;
}

export async function getAllSystemSettings() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(systemSettings);
}

export async function upsertSystemSetting(data: InsertSystemSetting) {
  const db = await getDb();
  if (!db) return null;
  await db.insert(systemSettings).values(data).onDuplicateKeyUpdate({
    set: { value: data.value, updatedAt: new Date() }
  });
  return await getSystemSetting(data.key);
}

// ==================== REMARKETING FUNCTIONS ====================

export async function createRemarketingCampaign(data: InsertRemarketingCampaign) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(remarketingCampaigns).values(data);
  const insertId = Number(result[0].insertId);
  const campaign = await db.select().from(remarketingCampaigns).where(eq(remarketingCampaigns.id, insertId)).limit(1);
  return campaign[0] || null;
}

export async function getAllRemarketingCampaigns() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(remarketingCampaigns).orderBy(desc(remarketingCampaigns.sentAt));
}

export async function createRemarketingRecipient(data: InsertRemarketingRecipient) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(remarketingRecipients).values(data);
  const insertId = Number(result[0].insertId);
  const recipient = await db.select().from(remarketingRecipients).where(eq(remarketingRecipients.id, insertId)).limit(1);
  return recipient[0] || null;
}

export async function updateRemarketingRecipient(id: number, data: Partial<InsertRemarketingRecipient>) {
  const db = await getDb();
  if (!db) return null;
  await db.update(remarketingRecipients).set(data).where(eq(remarketingRecipients.id, id));
  const recipient = await db.select().from(remarketingRecipients).where(eq(remarketingRecipients.id, id)).limit(1);
  return recipient[0] || null;
}

export async function getRemarketingRecipients(campaignId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(remarketingRecipients).where(eq(remarketingRecipients.campaignId, campaignId));
}

export async function updateCampaignStats(campaignId: number, successCount: number, failureCount: number) {
  const db = await getDb();
  if (!db) return null;
  await db.update(remarketingCampaigns).set({ successCount, failureCount }).where(eq(remarketingCampaigns.id, campaignId));
  const campaign = await db.select().from(remarketingCampaigns).where(eq(remarketingCampaigns.id, campaignId)).limit(1);
  return campaign[0] || null;
}

// ==================== AUDIT LOG FUNCTIONS ====================

export async function createAuditLog(data: InsertAuditLog) {
  const db = await getDb();
  if (!db) return null;
  await db.insert(auditLogs).values(data);
  return true;
}

export async function getAuditLogs(limit: number = 100) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(limit);
}

export async function getAuditLogsByEntity(entity: string, entityId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(auditLogs).where(
    and(
      eq(auditLogs.entity, entity),
      eq(auditLogs.entityId, entityId)
    )
  ).orderBy(desc(auditLogs.createdAt));
}

// ==================== DASHBOARD FUNCTIONS ====================

export async function getDashboardStats() {
  const db = await getDb();
  if (!db) return null;

  const [clientCount] = await db.select({ count: sql<number>`count(*)` }).from(clients);
  const [orderCount] = await db.select({ count: sql<number>`count(*)` }).from(orders);
  const [quoteCount] = await db.select({ count: sql<number>`count(*)` }).from(orders).where(eq(orders.status, 'quote'));
  const [approvedCount] = await db.select({ count: sql<number>`count(*)` }).from(orders).where(eq(orders.status, 'approved'));
  const [inProgressCount] = await db.select({ count: sql<number>`count(*)` }).from(orders).where(eq(orders.status, 'in_progress'));
  const [completedCount] = await db.select({ count: sql<number>`count(*)` }).from(orders).where(eq(orders.status, 'completed'));

  // Get remarketing threshold
  const remarketingSetting = await getSystemSetting('remarketing_days_threshold');
  const daysThreshold = remarketingSetting ? parseInt(remarketingSetting.value) : 180;
  const inactiveClients = await getInactiveClients(daysThreshold);

  return {
    totalClients: clientCount?.count || 0,
    totalOrders: orderCount?.count || 0,
    quoteOrders: quoteCount?.count || 0,
    approvedOrders: approvedCount?.count || 0,
    inProgressOrders: inProgressCount?.count || 0,
    completedOrders: completedCount?.count || 0,
    remarketingClients: inactiveClients.length,
  };
}
