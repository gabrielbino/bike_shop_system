import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAdminContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "admin-user",
    email: "admin@example.com",
    name: "Admin User",
    loginMethod: "manus",
    role: "admin",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
      ip: "127.0.0.1",
      connection: { remoteAddress: "127.0.0.1" },
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

function createOperatorContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 2,
    openId: "operator-user",
    email: "operator@example.com",
    name: "Operator User",
    loginMethod: "manus",
    role: "operator",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
      ip: "127.0.0.1",
      connection: { remoteAddress: "127.0.0.1" },
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("clients API", () => {
  it("should allow operator to list clients", async () => {
    const ctx = createOperatorContext();
    const caller = appRouter.createCaller(ctx);

    const clients = await caller.clients.list();
    expect(Array.isArray(clients)).toBe(true);
  });

  it("should allow operator to create client", async () => {
    const ctx = createOperatorContext();
    const caller = appRouter.createCaller(ctx);

    const clientData = {
      name: "Test Client",
      phone: "11999999999",
      email: "test@example.com",
      address: "Test Address",
    };

    const client = await caller.clients.create(clientData);
    expect(client).toBeDefined();
    expect(client?.name).toBe(clientData.name);
    expect(client?.phone).toBe(clientData.phone);
  });

  it("should allow admin to list clients", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const clients = await caller.clients.list();
    expect(Array.isArray(clients)).toBe(true);
  });
});

describe("services API", () => {
  it("should allow operator to list services", async () => {
    const ctx = createOperatorContext();
    const caller = appRouter.createCaller(ctx);

    const services = await caller.services.list();
    expect(Array.isArray(services)).toBe(true);
  });

  it("should allow admin to create service", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const serviceData = {
      name: "Test Service",
      description: "Test Description",
      type: "service" as const,
      defaultPrice: "100.00",
    };

    const service = await caller.services.create(serviceData);
    expect(service).toBeDefined();
    expect(service?.name).toBe(serviceData.name);
    expect(service?.type).toBe(serviceData.type);
  });

  it("should prevent operator from creating service", async () => {
    const ctx = createOperatorContext();
    const caller = appRouter.createCaller(ctx);

    const serviceData = {
      name: "Test Service",
      type: "service" as const,
      defaultPrice: "100.00",
    };

    await expect(caller.services.create(serviceData)).rejects.toThrow();
  });
});

describe("dashboard API", () => {
  it("should return dashboard stats for operator", async () => {
    const ctx = createOperatorContext();
    const caller = appRouter.createCaller(ctx);

    const stats = await caller.dashboard.getStats();
    expect(stats).toBeDefined();
    expect(typeof stats?.totalClients).toBe("number");
    expect(typeof stats?.totalOrders).toBe("number");
  });

  it("should return dashboard stats for admin", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const stats = await caller.dashboard.getStats();
    expect(stats).toBeDefined();
    expect(typeof stats?.totalClients).toBe("number");
    expect(typeof stats?.totalOrders).toBe("number");
    expect(typeof stats?.remarketingClients).toBe("number");
  });
});
