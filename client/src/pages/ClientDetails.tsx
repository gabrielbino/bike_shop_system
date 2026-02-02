import { useParams, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Plus, Phone, Mail, MapPin, Calendar, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

/**
 * Página de detalhes do cliente
 * Exibe informações completas do cliente, histórico de pedidos em timeline visual,
 * gráfico de gastos ao longo do tempo e botão rápido para criar novo pedido
 */
export default function ClientDetails() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const clientId = parseInt(id || "0");

  const { data: client, isLoading: clientLoading } = trpc.clients.getById.useQuery({ id: clientId });
  const { data: orders, isLoading: ordersLoading } = trpc.orders.list.useQuery();

  if (clientLoading || ordersLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="container py-8">
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-muted-foreground">Cliente não encontrado</p>
            <Button onClick={() => setLocation("/clients")} className="mt-4">
              Voltar para Clientes
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Filtrar pedidos do cliente
  const clientOrders = orders?.filter(order => order.clientId === clientId) || [];
  
  // Ordenar pedidos por data (mais recente primeiro)
  const sortedOrders = [...clientOrders].sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  // Preparar dados para o gráfico de gastos ao longo do tempo
  const chartData = clientOrders
    .filter(order => order.status === 'completed')
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .map(order => ({
      date: format(new Date(order.createdAt), 'MMM yyyy', { locale: ptBR }),
      valor: parseFloat(order.finalAmount || '0'),
      pedido: `#${order.id}`,
    }));

  // Calcular estatísticas
  const totalSpent = clientOrders
    .filter(order => order.status === 'completed')
    .reduce((sum, order) => sum + parseFloat(order.finalAmount || '0'), 0);
  
  const averageOrderValue = clientOrders.length > 0 ? totalSpent / clientOrders.length : 0;

  const getStatusBadge = (status: string) => {
    const statusMap = {
      quote: { label: "Em Orçamento", variant: "secondary" as const },
      approved: { label: "Aprovado", variant: "default" as const },
      in_progress: { label: "Em Execução", variant: "default" as const },
      completed: { label: "Finalizado", variant: "default" as const },
      cancelled: { label: "Cancelado", variant: "destructive" as const },
    };
    const config = statusMap[status as keyof typeof statusMap] || statusMap.quote;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const handleCreateOrder = () => {
    // Redirecionar para página de criação de pedido com clientId pré-selecionado
    setLocation(`/orders/new?clientId=${clientId}`);
  };

  return (
    <div className="container py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLocation("/clients")}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">{client.name}</h1>
            <p className="text-muted-foreground">Detalhes do cliente</p>
          </div>
        </div>
        <Button onClick={handleCreateOrder} size="lg">
          <Plus className="h-5 w-5 mr-2" />
          Novo Pedido
        </Button>
      </div>

      {/* Informações do Cliente */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Informações de Contato</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <Phone className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Telefone</p>
                <p className="font-medium">{client.phone}</p>
              </div>
            </div>
            {client.email && (
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="font-medium">{client.email}</p>
                </div>
              </div>
            )}
            {client.address && (
              <div className="flex items-center gap-3">
                <MapPin className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Endereço</p>
                  <p className="font-medium">{client.address}</p>
                </div>
              </div>
            )}
            {client.lastServiceDate && (
              <div className="flex items-center gap-3">
                <Calendar className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Último Serviço</p>
                  <p className="font-medium">
                    {format(new Date(client.lastServiceDate), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Estatísticas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Total de Pedidos</span>
              <span className="text-2xl font-bold">{clientOrders.length}</span>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Total Gasto</span>
              <span className="text-2xl font-bold text-green-600">
                R$ {totalSpent.toFixed(2)}
              </span>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Ticket Médio</span>
              <span className="text-2xl font-bold">
                R$ {averageOrderValue.toFixed(2)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico de Gastos */}
      {chartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Histórico de Gastos
            </CardTitle>
            <CardDescription>
              Evolução dos gastos ao longo do tempo
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip
                  formatter={(value: number) => [`R$ ${value.toFixed(2)}`, 'Valor']}
                  labelFormatter={(label) => `Período: ${label}`}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="valor"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                  name="Valor Gasto"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Timeline de Pedidos */}
      <Card>
        <CardHeader>
          <CardTitle>Histórico de Pedidos</CardTitle>
          <CardDescription>
            {sortedOrders.length > 0
              ? `${sortedOrders.length} pedido(s) registrado(s)`
              : "Nenhum pedido registrado"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sortedOrders.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-4">
                Este cliente ainda não possui pedidos
              </p>
              <Button onClick={handleCreateOrder}>
                <Plus className="h-4 w-4 mr-2" />
                Criar Primeiro Pedido
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {sortedOrders.map((order, index) => (
                <div key={order.id} className="relative">
                  {/* Timeline Line */}
                  {index < sortedOrders.length - 1 && (
                    <div className="absolute left-4 top-12 bottom-0 w-0.5 bg-border" />
                  )}
                  
                  {/* Order Card */}
                  <div className="flex gap-4">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-semibold text-sm">
                      {index + 1}
                    </div>
                    <Card className="flex-1 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setLocation(`/orders/${order.id}`)}>
                      <CardContent className="pt-6">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h4 className="font-semibold">Pedido #{order.id}</h4>
                            <p className="text-sm text-muted-foreground">
                              {format(new Date(order.createdAt), "dd 'de' MMMM 'de' yyyy 'às' HH:mm", { locale: ptBR })}
                            </p>
                          </div>
                          {getStatusBadge(order.status)}
                        </div>
                        <div className="flex items-center justify-between mt-4">
                          <span className="text-sm text-muted-foreground">Valor Total</span>
                          <span className="text-lg font-bold text-green-600">
                            R$ {parseFloat(order.finalAmount || '0').toFixed(2)}
                          </span>
                        </div>
                        {order.notes && (
                          <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                            {order.notes}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
