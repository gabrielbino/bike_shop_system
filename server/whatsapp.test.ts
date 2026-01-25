import { describe, expect, it } from "vitest";
import { whatsappService } from "./whatsapp";

describe("WhatsApp API Integration", () => {
  it("should successfully connect to WAHA API and check session status", async () => {
    try {
      const result = await whatsappService.checkSession();
      
      // Status deve retornar um objeto com propriedade active
      expect(result).toBeDefined();
      expect(typeof result).toBe("object");
      expect(result).toHaveProperty("active");
      
      // Se chegou aqui, a conexão com WAHA foi bem-sucedida
      console.log("✓ WAHA API connection successful, session active:", result.active);
    } catch (error: any) {
      // Se der erro de conexão, as credenciais podem estar incorretas
      if (error.message.includes("ECONNREFUSED") || error.message.includes("getaddrinfo")) {
        throw new Error(
          "Failed to connect to WAHA API. Please check if WAHA_API_URL is correct and the service is running."
        );
      }
      
      // Se der erro de autenticação
      if (error.message.includes("401") || error.message.includes("403")) {
        throw new Error(
          "Authentication failed. Please check if WAHA_API_KEY is correct."
        );
      }
      
      // Outros erros
      throw error;
    }
  }, 10000); // 10 second timeout for API call
});
