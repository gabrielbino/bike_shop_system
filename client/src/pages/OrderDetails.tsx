import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { format } from "date-fns";
import { ArrowLeft, FileText, Image as ImageIcon, Loader2, MessageSquare, Package, Plus, Send, Trash2, Upload } from "lucide-react";
import { useState } from "react";
import { useLocation, useParams } from "wouter";
import { toast } from "sonner";

export default function OrderDetails() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const utils = trpc.useUtils();

  const [isAddItemDialogOpen, setIsAddItemDialogOpen] = useState(false);
  const [selectedServiceId, setSelectedServiceId] = useState<string>("");
  const [quantity, setQuantity] = useState("1");
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isQuoteDialogOpen, setIsQuoteDialogOpen] = useState(false);

  const orderId = parseInt(id || "0");

  const { data: order, isLoading } = trpc.orders.getWithDetails.useQuery({ id: orderId });
  const { data: services } = trpc.services.list.useQuery();

  const addItemMutation = trpc.orderItems.add.useMutation({
    onSuccess: () => {
      toast.success("Item adicionado ao pedido!");
      utils.orders.getWithDetails.invalidate({ id: orderId });
      setIsAddItemDialogOpen(false);
      setSelectedServiceId("");
      setQuantity("1");
    },
    onError: (error: any) => {
      toast.error(`Erro ao adicionar item: ${error.message}`);
    },
  });

  const removeItemMutation = trpc.orderItems.remove.useMutation({
    onSuccess: () => {
      toast.success("Item removido do pedido!");
      utils.orders.getWithDetails.invalidate({ id: orderId });
    },
    onError: (error: any) => {
      toast.error(`Erro ao remover item: ${error.message}`);
    },
  });

  const uploadMutation = trpc.attachments.upload.useMutation({
    onSuccess: () => {
      toast.success("Foto enviada com sucesso!");
      utils.orders.getWithDetails.invalidate({ id: orderId });
    },
    onError: (error: any) => {
      toast.error(`Erro ao enviar foto: ${error.message}`);
    },
  });

  const deleteAttachmentMutation = trpc.attachments.delete.useMutation({
    onSuccess: () => {
      toast.success("Foto removida!");
      utils.orders.getWithDetails.invalidate({ id: orderId });
    },
    onError: (error: any) => {
      toast.error(`Erro ao remover foto: ${error.message}`);
    },
  });

  const sendQuoteMutation = trpc.whatsapp.sendQuote.useMutation({
    onSuccess: () => {
      toast.success("Orçamento enviado via WhatsApp!");
      utils.orders.getWithDetails.invalidate({ id: orderId });
      setIsQuoteDialogOpen(false);
    },
    onError: (error: any) => {
      toast.error(`Erro ao enviar orçamento: ${error.message}`);
    },
  });

  const updateStatusMutation = trpc.orders.updateStatus.useMutation({
    onSuccess: () => {
      toast.success("Status atualizado!");
      utils.orders.getWithDetails.invalidate({ id: orderId });
    },
    onError: (error: any) => {
      toast.error(`Erro ao atualizar status: ${error.message}`);
    },
  });

  const handleAddItem = () => {
    if (!selectedServiceId) {
      toast.error("Selecione um serviço ou peça");
      return;
    }

    const service = services?.find((s) => s.id === parseInt(selectedServiceId));
    if (!service) return;

    addItemMutation.mutate({
      orderId,
      serviceId: service.id,
      quantity: parseInt(quantity),
      unitPrice: parseFloat(service.defaultPrice),
    });
  };

  const handleRemoveItem = (itemId: number) => {
    if (confirm("Deseja realmente remover este item?")) {
      removeItemMutation.mutate({ id: itemId });
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSelectedFiles(Array.from(e.target.files));
    }
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) {
      toast.error("Selecione pelo menos uma foto");
      return;
    }

    for (const file of selectedFiles) {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64 = e.target?.result as string;
        const buffer = base64.split(",")[1]; // Remove data:image/...;base64,

        uploadMutation.mutate({
          orderId,
          fileName: file.name,
          mimeType: file.type,
          fileSize: file.size,
          fileBuffer: buffer,
        });
      };
      reader.readAsDataURL(file);
    }

    setSelectedFiles([]);
    setIsUploadDialogOpen(false);
  };

  const handleDeleteAttachment = (attachmentId: number) => {
    if (confirm("Deseja realmente remover esta foto?")) {
      deleteAttachmentMutation.mutate({ id: attachmentId });
    }
  };

  const handleSendQuote = () => {
    sendQuoteMutation.mutate({ orderId });
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { label: string; className: string }> = {
      quote: { label: "Em Orçamento", className: "status-badge-quote" },
      approved: { label: "Aprovado", className: "status-badge-approved" },
      in_progress: { label: "Em Execução", className: "status-badge-in-progress" },
      completed: { label: "Concluído", className: "status-badge-completed" },
      cancelled: { label: "Cancelado", className: "status-badge-cancelled" },
    };

    const { label, className } = statusMap[status] || { label: status, className: "" };
    return <span className={`status-badge ${className}`}>{label}</span>;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container py-8">
        <Card>
          <CardHeader>
            <CardTitle>Pedido não encontrado</CardTitle>
            <CardDescription>O pedido solicitado não existe ou foi removido.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => setLocation("/orders")}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar para Pedidos
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const canEdit = order.status === "quote" || order.status === "approved";

  return (
    <div className="container py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={() => setLocation("/orders")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Pedido #{order.id}</h1>
            <p className="text-muted-foreground">
              Criado em {format(new Date(order.createdAt), "dd/MM/yyyy 'às' HH:mm")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {getStatusBadge(order.status)}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Informações do Cliente */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Informações do Cliente</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label className="text-muted-foreground">Nome</Label>
                <p className="font-medium">{order.client?.name}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Telefone</Label>
                <p className="font-medium">{order.client?.phone}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Email</Label>
                <p className="font-medium">{order.client?.email || "Não informado"}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Endereço</Label>
                <p className="font-medium">{order.client?.address || "Não informado"}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Ações Rápidas */}
        <Card>
          <CardHeader>
            <CardTitle>Ações</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Select
              value={order.status}
              onValueChange={(value) => updateStatusMutation.mutate({ id: orderId, status: value as any })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="quote">Em Orçamento</SelectItem>
                <SelectItem value="approved">Aprovado</SelectItem>
                <SelectItem value="in_progress">Em Execução</SelectItem>
                <SelectItem value="completed">Concluído</SelectItem>
                <SelectItem value="cancelled">Cancelado</SelectItem>
              </SelectContent>
            </Select>

            <Button
              className="w-full"
              onClick={() => setIsQuoteDialogOpen(true)}
              disabled={!order.items || order.items.length === 0}
            >
              <Send className="w-4 h-4 mr-2" />
              Enviar Orçamento
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Itens do Pedido */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Itens do Pedido</CardTitle>
              <CardDescription>Serviços e peças incluídos neste pedido</CardDescription>
            </div>
            {canEdit && (
              <Dialog open={isAddItemDialogOpen} onOpenChange={setIsAddItemDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Adicionar Item
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Adicionar Item ao Pedido</DialogTitle>
                    <DialogDescription>Selecione um serviço ou peça e defina a quantidade</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label>Serviço/Peça</Label>
                      <Select value={selectedServiceId} onValueChange={setSelectedServiceId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione..." />
                        </SelectTrigger>
                        <SelectContent>
                          {services?.map((service) => (
                            <SelectItem key={service.id} value={service.id.toString()}>
                              {service.name} - R$ {parseFloat(service.defaultPrice).toFixed(2)} ({service.type === "service" ? "Serviço" : "Peça"})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Quantidade</Label>
                      <Input
                        type="number"
                        min="1"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsAddItemDialogOpen(false)}>
                      Cancelar
                    </Button>
                    <Button onClick={handleAddItem} disabled={addItemMutation.isPending}>
                      {addItemMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                      Adicionar
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {!order.items || order.items.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Nenhum item adicionado ao pedido</p>
            </div>
          ) : (
            <div className="space-y-2">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex-1">
                    <p className="font-medium">{item.service?.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {item.quantity}x R$ {parseFloat(item.unitPrice).toFixed(2)} = R$ {parseFloat(item.totalPrice).toFixed(2)}
                    </p>
                  </div>
                  {canEdit && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveItem(item.id)}
                      disabled={removeItemMutation.isPending}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  )}
                </div>
              ))}

              <div className="pt-4 border-t space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal:</span>
                  <span>R$ {parseFloat(order.totalAmount || '0').toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Desconto:</span>
                  <span className="text-destructive">- R$ {parseFloat(order.discount || '0').toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold">
                  <span>Total:</span>
                  <span>R$ {parseFloat(order.finalAmount || '0').toFixed(2)}</span>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Fotos da Bicicleta */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Fotos da Bicicleta</CardTitle>
              <CardDescription>Imagens anexadas ao pedido</CardDescription>
            </div>
            {canEdit && (
              <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Upload className="w-4 h-4 mr-2" />
                    Adicionar Fotos
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Adicionar Fotos</DialogTitle>
                    <DialogDescription>Selecione uma ou mais fotos da bicicleta</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <Input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleFileSelect}
                    />
                    {selectedFiles.length > 0 && (
                      <p className="text-sm text-muted-foreground">
                        {selectedFiles.length} arquivo(s) selecionado(s)
                      </p>
                    )}
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsUploadDialogOpen(false)}>
                      Cancelar
                    </Button>
                    <Button onClick={handleUpload} disabled={uploadMutation.isPending}>
                      {uploadMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                      Enviar
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {!order.attachments || order.attachments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <ImageIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Nenhuma foto anexada</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {order.attachments.map((attachment: any) => (
                <div key={attachment.id} className="relative group">
                  <img
                    src={attachment.fileUrl}
                    alt={attachment.fileName}
                    className="w-full h-32 object-cover rounded-lg"
                  />
                  {canEdit && (
                    <Button
                      variant="destructive"
                      size="icon"
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => handleDeleteAttachment(attachment.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Observações */}
      <Card>
        <CardHeader>
          <CardTitle>Observações</CardTitle>
        </CardHeader>
        <CardContent>
          {order.notes ? (
            <p className="whitespace-pre-wrap">{order.notes}</p>
          ) : (
            <p className="text-muted-foreground">Nenhuma observação adicionada</p>
          )}
        </CardContent>
      </Card>

      {/* Dialog de Confirmação de Envio */}
      <Dialog open={isQuoteDialogOpen} onOpenChange={setIsQuoteDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Enviar Orçamento via WhatsApp</DialogTitle>
            <DialogDescription>
              Confira os detalhes do orçamento antes de enviar
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-4 bg-muted rounded-lg space-y-2">
              <p className="font-medium">Cliente: {order.client?.name}</p>
              <p className="text-sm text-muted-foreground">Telefone: {order.client?.phone}</p>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium">Itens:</h4>
              {order.items?.map((item: any) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span>
                    {item.service?.name} ({item.quantity}x)
                  </span>
                  <span>R$ {parseFloat(item.totalPrice || '0').toFixed(2)}</span>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t space-y-1">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>R$ {parseFloat(order.totalAmount || '0').toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-destructive">
                <span>Desconto:</span>
                <span>- R$ {parseFloat(order.discount || '0').toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-lg font-bold">
                <span>Total:</span>
                <span>R$ {parseFloat(order.finalAmount || '0').toFixed(2)}</span>
              </div>
            </div>

            {order.notes && (
              <div>
                <h4 className="font-medium mb-2">Observações:</h4>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{order.notes}</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsQuoteDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSendQuote} disabled={sendQuoteMutation.isPending}>
              {sendQuoteMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              <MessageSquare className="w-4 h-4 mr-2" />
              Enviar via WhatsApp
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
