import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Eye } from "lucide-react";
import { useLocation } from "wouter";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const statusLabels: Record<string, string> = {
  quote: "Em Orçamento",
  approved: "Aprovado",
  in_progress: "Em Execução",
  completed: "Concluído",
  cancelled: "Cancelado",
};

export default function Orders() {
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState<string>("all");
  
  const { data: allOrders, isLoading } = trpc.orders.list.useQuery();

  const filteredOrders = activeTab === "all" 
    ? allOrders 
    : allOrders?.filter(order => order.status === activeTab);

  const getStatusBadgeClass = (status: string) => {
    const classes: Record<string, string> = {
      quote: "status-badge status-quote",
      approved: "status-badge status-approved",
      in_progress: "status-badge status-in_progress",
      completed: "status-badge status-completed",
      cancelled: "status-badge status-cancelled",
    };
    return classes[status] || "status-badge";
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Pedidos</h1>
          <p className="text-muted-foreground">Gerencie todos os pedidos e orçamentos</p>
        </div>
        <Button onClick={() => navigate("/orders/new")}>
          <Plus className="mr-2 h-4 w-4" />
          Novo Pedido
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all">Todos</TabsTrigger>
          <TabsTrigger value="quote">Em Orçamento</TabsTrigger>
          <TabsTrigger value="approved">Aprovados</TabsTrigger>
          <TabsTrigger value="in_progress">Em Execução</TabsTrigger>
          <TabsTrigger value="completed">Concluídos</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-6">
          <Card>
            <CardContent className="pt-6">
              {isLoading ? (
                <div className="text-center py-8 text-muted-foreground">Carregando...</div>
              ) : !filteredOrders || filteredOrders.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  Nenhum pedido encontrado
                </div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Pedido</TableHead>
                        <TableHead>Cliente</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Valor Total</TableHead>
                        <TableHead>Data</TableHead>
                        <TableHead className="text-right">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredOrders.map((order: any) => (
                        <TableRow 
                          key={order.id}
                          className="cursor-pointer hover:bg-muted/50"
                          onClick={() => navigate(`/orders/${order.id}`)}
                        >
                          <TableCell className="font-medium">#{order.id}</TableCell>
                          <TableCell>Cliente ID: {order.clientId}</TableCell>
                          <TableCell>
                            <span className={getStatusBadgeClass(order.status)}>
                              {statusLabels[order.status]}
                            </span>
                          </TableCell>
                          <TableCell className="font-semibold">
                            R$ {parseFloat(order.finalAmount).toFixed(2)}
                          </TableCell>
                          <TableCell>
                            {format(new Date(order.createdAt), "dd/MM/yyyy", { locale: ptBR })}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/orders/${order.id}`);
                              }}
                            >
                              <Eye className="h-4 w-4 mr-2" />
                              Ver Detalhes
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
