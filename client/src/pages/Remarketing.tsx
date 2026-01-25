import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Send, Calendar, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const campaignSchema = z.object({
  name: z.string().min(1, "Nome da campanha é obrigatório"),
  message: z.string().min(1, "Mensagem é obrigatória"),
  daysThreshold: z.number().min(1, "Mínimo 1 dia"),
});

type CampaignFormData = z.infer<typeof campaignSchema>;

export default function Remarketing() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedClients, setSelectedClients] = useState<number[]>([]);
  const [daysThreshold, setDaysThreshold] = useState(180);

  const { data: inactiveClients, isLoading } = trpc.clients.getInactive.useQuery({
    daysThreshold,
  });

  const { data: campaigns } = trpc.remarketing.listCampaigns.useQuery();
  const utils = trpc.useUtils();

  const createCampaignMutation = trpc.remarketing.createCampaign.useMutation({
    onSuccess: () => {
      toast.success("Campanha criada! Enviando mensagens...");
      setIsDialogOpen(false);
      setSelectedClients([]);
      form.reset();
      utils.remarketing.listCampaigns.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao criar campanha");
    },
  });

  const form = useForm<CampaignFormData>({
    resolver: zodResolver(campaignSchema),
    defaultValues: {
      name: "",
      message: "Olá {nome}! 🚴\n\nFaz tempo que não vemos você por aqui! Que tal uma revisão completa na sua bike com 10% de desconto?\n\nAproveite esta oferta especial e volte a pedalar com segurança!\n\nAguardamos seu contato!",
      daysThreshold: 180,
    },
  });

  const onSubmit = (data: CampaignFormData) => {
    if (selectedClients.length === 0) {
      toast.error("Selecione pelo menos um cliente");
      return;
    }

    createCampaignMutation.mutate({
      name: data.name,
      message: data.message,
      clientIds: selectedClients,
    });
  };

  const toggleClient = (clientId: number) => {
    setSelectedClients(prev =>
      prev.includes(clientId)
        ? prev.filter(id => id !== clientId)
        : [...prev, clientId]
    );
  };

  const toggleAll = () => {
    if (selectedClients.length === inactiveClients?.length) {
      setSelectedClients([]);
    } else {
      setSelectedClients(inactiveClients?.map((c: any) => c.id) || []);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Remarketing</h1>
          <p className="text-muted-foreground">
            Reconquiste clientes inativos com campanhas personalizadas
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button disabled={selectedClients.length === 0}>
              <Send className="mr-2 h-4 w-4" />
              Criar Campanha ({selectedClients.length})
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Nova Campanha de Remarketing</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome da Campanha *</FormLabel>
                      <FormControl>
                        <Input placeholder="Ex: Promoção Revisão 10% OFF" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="message"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mensagem *</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Use {nome} para personalizar..."
                          className="min-h-[150px]"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Use {"{nome}"} para inserir o nome do cliente automaticamente
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="bg-muted p-4 rounded-lg">
                  <p className="text-sm font-medium mb-2">
                    {selectedClients.length} cliente(s) selecionado(s)
                  </p>
                  <p className="text-xs text-muted-foreground">
                    As mensagens serão enviadas via WhatsApp para todos os clientes selecionados
                  </p>
                </div>

                <div className="flex gap-2">
                  <Button
                    type="submit"
                    disabled={createCampaignMutation.isPending}
                  >
                    {createCampaignMutation.isPending ? "Enviando..." : "Enviar Campanha"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsDialogOpen(false)}
                  >
                    Cancelar
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">
                Inativo há mais de (dias):
              </label>
              <Input
                type="number"
                value={daysThreshold}
                onChange={(e) => setDaysThreshold(parseInt(e.target.value) || 180)}
                min={1}
                className="max-w-xs"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Inactive Clients */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Clientes Inativos</CardTitle>
              <CardDescription>
                {inactiveClients?.length || 0} cliente(s) sem serviço há mais de {daysThreshold} dias
              </CardDescription>
            </div>
            {inactiveClients && inactiveClients.length > 0 && (
              <Button variant="outline" size="sm" onClick={toggleAll}>
                {selectedClients.length === inactiveClients.length
                  ? "Desmarcar Todos"
                  : "Selecionar Todos"}
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Carregando...</div>
          ) : !inactiveClients || inactiveClients.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Nenhum cliente inativo encontrado</p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox
                        checked={selectedClients.length === inactiveClients.length}
                        onCheckedChange={toggleAll}
                      />
                    </TableHead>
                    <TableHead>Nome</TableHead>
                    <TableHead>Telefone</TableHead>
                    <TableHead>Último Serviço</TableHead>
                    <TableHead>Dias Inativo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inactiveClients.map((client: any) => {
                    const lastService = client.lastServiceDate
                      ? new Date(client.lastServiceDate)
                      : null;
                    const daysInactive = lastService
                      ? Math.floor(
                          (Date.now() - lastService.getTime()) / (1000 * 60 * 60 * 24)
                        )
                      : null;

                    return (
                      <TableRow key={client.id}>
                        <TableCell>
                          <Checkbox
                            checked={selectedClients.includes(client.id)}
                            onCheckedChange={() => toggleClient(client.id)}
                          />
                        </TableCell>
                        <TableCell className="font-medium">{client.name}</TableCell>
                        <TableCell>{client.phone}</TableCell>
                        <TableCell>
                          {lastService ? (
                            <div className="flex items-center gap-2 text-sm">
                              <Calendar className="h-3 w-3 text-muted-foreground" />
                              {format(lastService, "dd/MM/yyyy", { locale: ptBR })}
                            </div>
                          ) : (
                            <span className="text-muted-foreground text-sm">Nunca</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <span className="text-sm font-medium text-orange-600">
                            {daysInactive ? `${daysInactive} dias` : "N/A"}
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Campaigns */}
      {campaigns && campaigns.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Campanhas Recentes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {campaigns.slice(0, 5).map((campaign: any) => (
                <div
                  key={campaign.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div>
                    <p className="font-medium">{campaign.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(campaign.sentAt), "dd/MM/yyyy 'às' HH:mm", {
                        locale: ptBR,
                      })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">
                      {campaign.recipientCount} destinatários
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {campaign.successCount} enviados
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
