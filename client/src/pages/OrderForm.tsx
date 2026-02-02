import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ArrowLeft, Plus, Trash2, Save } from "lucide-react";
import { toast } from "sonner";

/**
 * Página de criação de novo pedido
 * Permite selecionar cliente (ou pré-selecionar via query parameter),
 * adicionar serviços e peças, calcular totais automaticamente
 */
export default function OrderForm() {
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();

  // Obter clientId da query string se existir
  const urlParams = new URLSearchParams(window.location.search);
  const preSelectedClientId = urlParams.get("clientId");

  const [selectedClientId, setSelectedClientId] = useState<string>(preSelectedClientId || "");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<Array<{
    serviceId: number;
    serviceName: string;
    quantity: number;
    unitPrice: string;
    subtotal: number;
  }>>([]);

  // Queries
  const { data: clients } = trpc.clients.list.useQuery();
  const { data: services } = trpc.services.list.useQuery();

  // Mutations
  const createOrder = trpc.orders.create.useMutation({
    onSuccess: async (data) => {
      toast.success("Pedido criado com sucesso!");
      await utils.orders.list.invalidate();
      await utils.dashboard.getStats.invalidate();
      if (data) {
        setLocation(`/orders/${data.id}`);
      }
    },
    onError: (error) => {
      toast.error(`Erro ao criar pedido: ${error.message}`);
    },
  });

  const addOrderItem = trpc.orderItems.add.useMutation();

  // Calcular total
  const total = items.reduce((sum, item) => sum + item.subtotal, 0);

  const handleAddItem = () => {
    if (!services || services.length === 0) {
      toast.error("Nenhum serviço disponível");
      return;
    }

    const firstService = services[0];
    if (!firstService) return;

    const newItem = {
      serviceId: firstService.id,
      serviceName: firstService.name,
      quantity: 1,
      unitPrice: firstService.defaultPrice,
      subtotal: parseFloat(firstService.defaultPrice),
    };

    setItems([...items, newItem]);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleServiceChange = (index: number, serviceId: string) => {
    const service = services?.find(s => s.id === parseInt(serviceId));
    if (!service) return;

    const updatedItems = [...items];
    const item = updatedItems[index];
    if (!item) return;

    item.serviceId = service.id;
    item.serviceName = service.name;
    item.unitPrice = service.defaultPrice;
    item.subtotal = item.quantity * parseFloat(service.defaultPrice);

    setItems(updatedItems);
  };

  const handleQuantityChange = (index: number, quantity: string) => {
    const qty = parseInt(quantity) || 1;
    const updatedItems = [...items];
    const item = updatedItems[index];
    if (!item) return;

    item.quantity = qty;
    item.subtotal = qty * parseFloat(item.unitPrice);

    setItems(updatedItems);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedClientId) {
      toast.error("Selecione um cliente");
      return;
    }

    if (items.length === 0) {
      toast.error("Adicione pelo menos um item ao pedido");
      return;
    }

    try {
      // Criar pedido
      const order = await createOrder.mutateAsync({
        clientId: parseInt(selectedClientId),
        notes: notes || undefined,
      });

      if (!order) {
        toast.error("Erro ao criar pedido");
        return;
      }

      // Criar itens do pedido
      for (const item of items) {
        await addOrderItem.mutateAsync({
          orderId: order.id,
          serviceId: item.serviceId,
          quantity: item.quantity,
          unitPrice: parseFloat(item.unitPrice),
        });
      }
    } catch (error) {
      console.error("Erro ao criar pedido:", error);
    }
  };

  return (
    <div className="container py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setLocation("/orders")}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Novo Pedido</h1>
          <p className="text-muted-foreground">Criar um novo pedido para cliente</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Informações do Pedido */}
        <Card>
          <CardHeader>
            <CardTitle>Informações do Pedido</CardTitle>
            <CardDescription>Selecione o cliente e adicione observações</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="client">Cliente *</Label>
              <Select
                value={selectedClientId}
                onValueChange={setSelectedClientId}
                required
              >
                <SelectTrigger id="client">
                  <SelectValue placeholder="Selecione um cliente" />
                </SelectTrigger>
                <SelectContent>
                  {clients?.map((client) => (
                    <SelectItem key={client.id} value={client.id.toString()}>
                      {client.name} - {client.phone}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Observações</Label>
              <Textarea
                id="notes"
                placeholder="Adicione observações sobre o pedido..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* Itens do Pedido */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Itens do Pedido</CardTitle>
                <CardDescription>Adicione serviços e peças ao pedido</CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddItem}
                disabled={!services || services.length === 0}
              >
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Item
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {items.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p>Nenhum item adicionado</p>
                <p className="text-sm mt-2">Clique em "Adicionar Item" para começar</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[40%]">Serviço/Peça</TableHead>
                      <TableHead className="w-[15%]">Quantidade</TableHead>
                      <TableHead className="w-[20%]">Preço Unit.</TableHead>
                      <TableHead className="w-[20%]">Subtotal</TableHead>
                      <TableHead className="w-[5%]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <Select
                            value={item.serviceId.toString()}
                            onValueChange={(value) => handleServiceChange(index, value)}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {services?.map((service) => (
                                <SelectItem key={service.id} value={service.id.toString()}>
                                  {service.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => handleQuantityChange(index, e.target.value)}
                            className="w-20"
                          />
                        </TableCell>
                        <TableCell>
                          <span className="text-sm">R$ {parseFloat(item.unitPrice).toFixed(2)}</span>
                        </TableCell>
                        <TableCell>
                          <span className="font-semibold">R$ {item.subtotal.toFixed(2)}</span>
                        </TableCell>
                        <TableCell>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemoveItem(index)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            {/* Total */}
            {items.length > 0 && (
              <div className="mt-6 pt-6 border-t">
                <div className="flex items-center justify-between text-lg font-bold">
                  <span>Total do Pedido</span>
                  <span className="text-2xl text-green-600">R$ {total.toFixed(2)}</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Ações */}
        <div className="flex items-center justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => setLocation("/orders")}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={createOrder.isPending || !selectedClientId || items.length === 0}
          >
            {createOrder.isPending ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Salvando...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Criar Pedido
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
