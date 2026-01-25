import { useEffect, useState } from "react";
import { useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";

export default function ApproveQuote() {
  const [, params] = useRoute("/approve-quote/:orderId");
  const orderId = params?.orderId ? parseInt(params.orderId) : null;
  const [status, setStatus] = useState<"loading" | "success" | "error" | "already_approved">("loading");

  const { data: order, isLoading } = trpc.orders.getById.useQuery(
    { id: orderId! },
    { enabled: !!orderId }
  );

  const updateOrderMutation = trpc.orders.update.useMutation({
    onSuccess: () => {
      setStatus("success");
    },
    onError: () => {
      setStatus("error");
    },
  });

  useEffect(() => {
    if (order) {
      if (order.status !== "quote") {
        setStatus("already_approved");
      } else {
        setStatus("loading");
      }
    }
  }, [order]);

  const handleApprove = () => {
    if (orderId) {
      updateOrderMutation.mutate({
        id: orderId,
        status: "approved",
        approvedAt: new Date(),
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <XCircle className="h-6 w-6" />
              Orçamento não encontrado
            </CardTitle>
            <CardDescription>
              O link de aprovação é inválido ou o orçamento não existe mais.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (status === "already_approved") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-green-600">
              <CheckCircle2 className="h-6 w-6" />
              Orçamento já aprovado
            </CardTitle>
            <CardDescription>
              Este orçamento já foi aprovado anteriormente.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Status atual: <span className="font-semibold capitalize">{order.status}</span>
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-green-600">
              <CheckCircle2 className="h-6 w-6" />
              Orçamento aprovado com sucesso!
            </CardTitle>
            <CardDescription>
              Obrigado por aprovar o orçamento. Entraremos em contato em breve para iniciar o serviço.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <p>
                <span className="font-semibold">Pedido:</span> #{order.id}
              </p>
              <p>
                <span className="font-semibold">Valor total:</span> R$ {order.finalAmount}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <XCircle className="h-6 w-6" />
              Erro ao aprovar orçamento
            </CardTitle>
            <CardDescription>
              Ocorreu um erro ao processar sua aprovação. Por favor, tente novamente ou entre em contato conosco.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={handleApprove} className="w-full">
              Tentar novamente
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <Card className="max-w-md w-full">
        <CardHeader>
          <CardTitle>Aprovar Orçamento</CardTitle>
          <CardDescription>
            Revise os detalhes do orçamento abaixo e confirme a aprovação.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2 text-sm">
            <p>
              <span className="font-semibold">Pedido:</span> #{order.id}
            </p>
            <p>
              <span className="font-semibold">Valor total:</span> R$ {order.totalAmount}
            </p>
            {order.discount && parseFloat(order.discount.toString()) > 0 && (
              <p>
                <span className="font-semibold">Desconto:</span> R$ {order.discount}
              </p>
            )}
            <p className="text-lg font-bold text-primary">
              <span className="font-semibold">Total a pagar:</span> R$ {order.finalAmount}
            </p>
            {order.notes && (
              <div className="pt-2">
                <p className="font-semibold">Observações:</p>
                <p className="text-muted-foreground">{order.notes}</p>
              </div>
            )}
          </div>
          <Button
            onClick={handleApprove}
            disabled={updateOrderMutation.isPending}
            className="w-full"
            size="lg"
          >
            {updateOrderMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Aprovando...
              </>
            ) : (
              "Aprovar Orçamento"
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
