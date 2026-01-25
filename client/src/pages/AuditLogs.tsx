import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { History, User, Calendar } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useAuth } from "@/_core/hooks/useAuth";

const actionLabels: Record<string, string> = {
  CREATE_CLIENT: "Criar Cliente",
  UPDATE_CLIENT: "Atualizar Cliente",
  DELETE_CLIENT: "Deletar Cliente",
  CREATE_SERVICE: "Criar Serviço",
  UPDATE_SERVICE: "Atualizar Serviço",
  DELETE_SERVICE: "Deletar Serviço",
  CREATE_ORDER: "Criar Pedido",
  UPDATE_ORDER: "Atualizar Pedido",
  DELETE_ORDER: "Deletar Pedido",
  ADD_ORDER_ITEM: "Adicionar Item ao Pedido",
  UPDATE_ORDER_ITEM: "Atualizar Item do Pedido",
  REMOVE_ORDER_ITEM: "Remover Item do Pedido",
  UPLOAD_ATTACHMENT: "Upload de Anexo",
  DELETE_ATTACHMENT: "Deletar Anexo",
  SEND_QUOTE_WHATSAPP: "Enviar Orçamento via WhatsApp",
  SEND_REMARKETING_WHATSAPP: "Enviar Remarketing via WhatsApp",
  APPROVE_ORDER_VIA_WHATSAPP: "Aprovar Pedido via WhatsApp",
  UPDATE_SETTING: "Atualizar Configuração",
  UPDATE_USER_STATUS: "Atualizar Status de Usuário",
  UPDATE_USER_ROLE: "Atualizar Perfil de Usuário",
  CREATE_REMARKETING_CAMPAIGN: "Criar Campanha de Remarketing",
};

export default function AuditLogs() {
  const { user } = useAuth();
  const { data: logs, isLoading } = trpc.auditLogs.list.useQuery({ limit: 100 });

  if (user?.role !== "admin") {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Acesso Restrito</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Apenas administradores podem visualizar os logs de auditoria.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <History className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold">Logs de Auditoria</h1>
          <p className="text-muted-foreground">
            Histórico completo de ações realizadas no sistema
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Carregando...</div>
          ) : !logs || logs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <History className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Nenhum log de auditoria encontrado</p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data/Hora</TableHead>
                    <TableHead>Usuário</TableHead>
                    <TableHead>Ação</TableHead>
                    <TableHead>Entidade</TableHead>
                    <TableHead>Detalhes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log: any) => (
                    <TableRow key={log.id}>
                      <TableCell>
                        <div className="flex items-center gap-2 text-sm">
                          <Calendar className="h-3 w-3 text-muted-foreground" />
                          {format(new Date(log.createdAt), "dd/MM/yyyy HH:mm:ss", {
                            locale: ptBR,
                          })}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <User className="h-3 w-3 text-muted-foreground" />
                          <span className="font-medium">{log.userName || "Sistema"}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
                          {actionLabels[log.action] || log.action}
                        </span>
                      </TableCell>
                      <TableCell className="capitalize">
                        {log.entity}
                        {log.entityId && ` #${log.entityId}`}
                      </TableCell>
                      <TableCell className="max-w-xs">
                        <details className="cursor-pointer">
                          <summary className="text-sm text-muted-foreground hover:text-foreground">
                            Ver detalhes
                          </summary>
                          <pre className="mt-2 text-xs bg-muted p-2 rounded overflow-auto max-h-32">
                            {log.changes}
                          </pre>
                        </details>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Informações</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>
            • Os logs de auditoria registram todas as ações importantes realizadas no sistema
          </p>
          <p>
            • Cada log contém informações sobre quem realizou a ação, quando e quais dados foram
            modificados
          </p>
          <p>
            • Os logs são mantidos permanentemente e não podem ser editados ou removidos
          </p>
          <p>• Exibindo os últimos 100 registros</p>
        </CardContent>
      </Card>
    </div>
  );
}
