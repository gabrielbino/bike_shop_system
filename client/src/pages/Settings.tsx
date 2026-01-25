import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings as SettingsIcon, Save, Users, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const settingsSchema = z.object({
  shopName: z.string().min(1, "Nome da oficina é obrigatório"),
  shopPhone: z.string().min(1, "Telefone é obrigatório"),
  shopEmail: z.string().email("Email inválido").optional().or(z.literal("")),
  shopAddress: z.string().optional(),
  remarketingDays: z.number().min(1, "Mínimo 1 dia"),
  defaultDiscount: z.number().min(0, "Desconto não pode ser negativo"),
});

type SettingsFormData = z.infer<typeof settingsSchema>;

export default function Settings() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("general");

  const { data: settings, isLoading } = trpc.settings.getAll.useQuery();
  const { data: users } = trpc.users.list.useQuery();
  const utils = trpc.useUtils();

  const upsertSettingMutation = trpc.settings.upsert.useMutation({
    onSuccess: () => {
      toast.success("Configurações salvas com sucesso!");
      utils.settings.getAll.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao salvar configurações");
    },
  });

  const updateUserRoleMutation = trpc.users.updateRole.useMutation({
    onSuccess: () => {
      toast.success("Perfil atualizado com sucesso!");
      utils.users.list.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao atualizar perfil");
    },
  });

  const updateUserStatusMutation = trpc.users.updateStatus.useMutation({
    onSuccess: () => {
      toast.success("Status atualizado com sucesso!");
      utils.users.list.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao atualizar status");
    },
  });

  const form = useForm<SettingsFormData>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      shopName: "",
      shopPhone: "",
      shopEmail: "",
      shopAddress: "",
      remarketingDays: 180,
      defaultDiscount: 0,
    },
  });

  useEffect(() => {
    if (settings) {
      const settingsMap = settings.reduce((acc: any, setting: any) => {
        acc[setting.key] = setting.value;
        return acc;
      }, {});

      form.reset({
        shopName: settingsMap.shop_name || "",
        shopPhone: settingsMap.shop_phone || "",
        shopEmail: settingsMap.shop_email || "",
        shopAddress: settingsMap.shop_address || "",
        remarketingDays: parseInt(settingsMap.remarketing_days_threshold || "180"),
        defaultDiscount: parseFloat(settingsMap.default_discount || "0"),
      });
    }
  }, [settings, form]);

  const onSubmit = async (data: SettingsFormData) => {
    const settingsToUpdate = [
      { key: "shop_name", value: data.shopName, description: "Nome da oficina" },
      { key: "shop_phone", value: data.shopPhone, description: "Telefone da oficina" },
      { key: "shop_email", value: data.shopEmail || "", description: "Email da oficina" },
      { key: "shop_address", value: data.shopAddress || "", description: "Endereço da oficina" },
      {
        key: "remarketing_days_threshold",
        value: data.remarketingDays.toString(),
        description: "Dias para remarketing",
      },
      {
        key: "default_discount",
        value: data.defaultDiscount.toString(),
        description: "Desconto padrão",
      },
    ];

    for (const setting of settingsToUpdate) {
      await upsertSettingMutation.mutateAsync(setting);
    }
  };

  const handleRoleChange = (userId: number, role: "user" | "admin" | "operator") => {
    updateUserRoleMutation.mutate({ userId, role });
  };

  const handleStatusChange = (userId: number, isActive: boolean) => {
    updateUserStatusMutation.mutate({ userId, isActive });
  };

  if (user?.role !== "admin") {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Acesso Restrito</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Apenas administradores podem acessar as configurações.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <SettingsIcon className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold">Configurações</h1>
          <p className="text-muted-foreground">Gerencie as configurações do sistema</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="general">Geral</TabsTrigger>
          <TabsTrigger value="users">Usuários</TabsTrigger>
          <TabsTrigger value="whatsapp">WhatsApp</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Configurações Gerais</CardTitle>
              <CardDescription>
                Configure as informações da oficina e parâmetros do sistema
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8 text-muted-foreground">Carregando...</div>
              ) : (
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold">Dados da Oficina</h3>
                      <div className="grid gap-4 md:grid-cols-2">
                        <FormField
                          control={form.control}
                          name="shopName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Nome da Oficina *</FormLabel>
                              <FormControl>
                                <Input placeholder="Oficina de Bicicletas" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="shopPhone"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Telefone *</FormLabel>
                              <FormControl>
                                <Input placeholder="(11) 99999-9999" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="shopEmail"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Email</FormLabel>
                              <FormControl>
                                <Input type="email" placeholder="contato@oficina.com" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="shopAddress"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Endereço</FormLabel>
                            <FormControl>
                              <Textarea placeholder="Rua, número, bairro, cidade" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="space-y-4 pt-6 border-t">
                      <h3 className="text-lg font-semibold">Parâmetros do Sistema</h3>
                      <div className="grid gap-4 md:grid-cols-2">
                        <FormField
                          control={form.control}
                          name="remarketingDays"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Dias para Remarketing *</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value))}
                                />
                              </FormControl>
                              <FormDescription>
                                Clientes inativos há mais de X dias aparecem no remarketing
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="defaultDiscount"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Desconto Padrão (%)</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  step="0.01"
                                  {...field}
                                  onChange={(e) => field.onChange(parseFloat(e.target.value))}
                                />
                              </FormControl>
                              <FormDescription>
                                Desconto padrão aplicado em novos orçamentos
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    <Button type="submit" disabled={upsertSettingMutation.isPending}>
                      <Save className="mr-2 h-4 w-4" />
                      {upsertSettingMutation.isPending ? "Salvando..." : "Salvar Configurações"}
                    </Button>
                  </form>
                </Form>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Gerenciamento de Usuários
              </CardTitle>
              <CardDescription>Gerencie perfis e status dos usuários do sistema</CardDescription>
            </CardHeader>
            <CardContent>
              {!users || users.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  Nenhum usuário encontrado
                </div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nome</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Perfil</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users.map((u: any) => (
                        <TableRow key={u.id}>
                          <TableCell className="font-medium">{u.name || "Sem nome"}</TableCell>
                          <TableCell>{u.email || "-"}</TableCell>
                          <TableCell>
                            <Select
                              value={u.role}
                              onValueChange={(value) =>
                                handleRoleChange(u.id, value as any)
                              }
                              disabled={u.id === user.id}
                            >
                              <SelectTrigger className="w-32">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="admin">Admin</SelectItem>
                                <SelectItem value="operator">Operador</SelectItem>
                                <SelectItem value="user">Usuário</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell>
                            <Select
                              value={u.isActive ? "active" : "inactive"}
                              onValueChange={(value) =>
                                handleStatusChange(u.id, value === "active")
                              }
                              disabled={u.id === user.id}
                            >
                              <SelectTrigger className="w-28">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="active">Ativo</SelectItem>
                                <SelectItem value="inactive">Inativo</SelectItem>
                              </SelectContent>
                            </Select>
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

        <TabsContent value="whatsapp" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Configuração do WhatsApp
              </CardTitle>
              <CardDescription>
                Configure a integração com WhatsApp via WAHA API
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-muted p-4 rounded-lg space-y-2">
                <p className="text-sm font-medium">Variáveis de Ambiente Necessárias:</p>
                <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                  <li>
                    <code className="bg-background px-1 py-0.5 rounded">WAHA_API_URL</code> - URL da
                    instância WAHA
                  </li>
                  <li>
                    <code className="bg-background px-1 py-0.5 rounded">WAHA_API_KEY</code> - Token
                    de autenticação (opcional)
                  </li>
                  <li>
                    <code className="bg-background px-1 py-0.5 rounded">WAHA_SESSION_NAME</code> -
                    Nome da sessão (padrão: "default")
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">Documentação:</p>
                <p className="text-sm text-muted-foreground">
                  Para mais informações sobre como configurar o WAHA, visite:{" "}
                  <a
                    href="https://waha.devlike.pro/docs/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    https://waha.devlike.pro/docs/
                  </a>
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
