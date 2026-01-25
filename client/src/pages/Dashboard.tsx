import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, FileText, CheckCircle, Clock, AlertCircle, TrendingUp } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { data: stats, isLoading } = trpc.dashboard.getStats.useQuery();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Visão geral do sistema</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-4 rounded-full" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16 mb-2" />
                <Skeleton className="h-3 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const metrics = [
    {
      title: "Total de Clientes",
      value: stats?.totalClients || 0,
      icon: Users,
      description: "Clientes cadastrados",
      color: "text-blue-600",
      bgColor: "bg-blue-100 dark:bg-blue-900/30",
    },
    {
      title: "Pedidos Totais",
      value: stats?.totalOrders || 0,
      icon: FileText,
      description: "Todos os pedidos",
      color: "text-purple-600",
      bgColor: "bg-purple-100 dark:bg-purple-900/30",
    },
    {
      title: "Em Orçamento",
      value: stats?.quoteOrders || 0,
      icon: Clock,
      description: "Aguardando aprovação",
      color: "text-yellow-600",
      bgColor: "bg-yellow-100 dark:bg-yellow-900/30",
    },
    {
      title: "Concluídos",
      value: stats?.completedOrders || 0,
      icon: CheckCircle,
      description: "Serviços finalizados",
      color: "text-green-600",
      bgColor: "bg-green-100 dark:bg-green-900/30",
    },
  ];

  const secondaryMetrics = [
    {
      title: "Aprovados",
      value: stats?.approvedOrders || 0,
      icon: CheckCircle,
      description: "Aguardando execução",
      color: "text-green-600",
    },
    {
      title: "Em Execução",
      value: stats?.inProgressOrders || 0,
      icon: Clock,
      description: "Sendo executados",
      color: "text-blue-600",
    },
    {
      title: "Remarketing",
      value: stats?.remarketingClients || 0,
      icon: TrendingUp,
      description: "Clientes inativos",
      color: "text-orange-600",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Visão geral do sistema de gerenciamento</p>
      </div>

      {/* Main Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <Card key={metric.title} className="hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{metric.title}</CardTitle>
                <div className={`p-2 rounded-lg ${metric.bgColor}`}>
                  <Icon className={`h-4 w-4 ${metric.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{metric.value}</div>
                <p className="text-xs text-muted-foreground">{metric.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Secondary Metrics */}
      <div className="grid gap-4 md:grid-cols-3">
        {secondaryMetrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <Card key={metric.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{metric.title}</CardTitle>
                <Icon className={`h-4 w-4 ${metric.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{metric.value}</div>
                <p className="text-xs text-muted-foreground">{metric.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Ações Rápidas</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <a
            href="/clients"
            className="flex items-center gap-3 p-4 rounded-lg border hover:bg-accent transition-colors"
          >
            <Users className="h-5 w-5 text-blue-600" />
            <div>
              <div className="font-medium">Clientes</div>
              <div className="text-xs text-muted-foreground">Gerenciar clientes</div>
            </div>
          </a>
          <a
            href="/orders"
            className="flex items-center gap-3 p-4 rounded-lg border hover:bg-accent transition-colors"
          >
            <FileText className="h-5 w-5 text-purple-600" />
            <div>
              <div className="font-medium">Pedidos</div>
              <div className="text-xs text-muted-foreground">Ver todos os pedidos</div>
            </div>
          </a>
          <a
            href="/services"
            className="flex items-center gap-3 p-4 rounded-lg border hover:bg-accent transition-colors"
          >
            <AlertCircle className="h-5 w-5 text-green-600" />
            <div>
              <div className="font-medium">Serviços</div>
              <div className="text-xs text-muted-foreground">Catálogo de serviços</div>
            </div>
          </a>
          <a
            href="/remarketing"
            className="flex items-center gap-3 p-4 rounded-lg border hover:bg-accent transition-colors"
          >
            <TrendingUp className="h-5 w-5 text-orange-600" />
            <div>
              <div className="font-medium">Remarketing</div>
              <div className="text-xs text-muted-foreground">Campanhas ativas</div>
            </div>
          </a>
        </CardContent>
      </Card>
    </div>
  );
}
