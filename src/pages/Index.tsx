import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/ui/page-header";
import { DataCard } from "@/components/ui/data-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  Leaf,
  Calendar,
  Users,
  Map,
  ArrowRight,
  TrendingUp,
  Wheat,
  BarChart3,
  Sprout,
  ShoppingCart,
} from "lucide-react";
import { useGranjas } from "@/hooks/useGranjas";
import { useCulturas } from "@/hooks/useCulturas";
import { useSafras, useSafraPrincipal } from "@/hooks/useSafras";
import { useProdutores } from "@/hooks/useProdutores";
import { useControleLavouras } from "@/hooks/useControleLavouras";
import { useAnaliseSafra } from "@/hooks/useAnaliseSafra";
import { ModulosSistema } from "@/components/dashboard/ModulosSistema";

const quickAccessItems = [
  {
    title: "Nova Granja",
    description: "Cadastrar granja",
    icon: Building2,
    path: "/granjas",
    color: "bg-info/10 text-info",
  },
  {
    title: "Nova Cultura",
    description: "Cadastrar tipo de cultura",
    icon: Leaf,
    path: "/culturas",
    color: "bg-success/10 text-success",
  },
  {
    title: "Nova Safra",
    description: "Iniciar nova safra",
    icon: Calendar,
    path: "/safras",
    color: "bg-warning/10 text-warning",
  },
  {
    title: "Novo Produtor",
    description: "Cadastrar produtor/sócio",
    icon: Users,
    path: "/produtores",
    color: "bg-accent/10 text-accent",
  },
];

export default function Index() {
  const { data: granjas, isLoading: loadingGranjas } = useGranjas();
  const { data: culturas, isLoading: loadingCulturas } = useCulturas();
  const { data: safras, isLoading: loadingSafras } = useSafras();
  const { data: produtores, isLoading: loadingProdutores } = useProdutores();
  const { data: controlesLavouras, isLoading: loadingLavouras } = useControleLavouras();
  const { data: safraPrincipal } = useSafraPrincipal();
  const { data: analiseSafra } = useAnaliseSafra(safraPrincipal?.id ?? null);

  const safrasAtivas = safras?.filter((s) => s.status === "ativa") || [];
  const totalHectares = controlesLavouras?.reduce((acc, l) => acc + (l.area_total || 0), 0) || 0;

  return (
    <AppLayout>
      <PageHeader
        title="Dashboard"
        description="Visão geral do sistema de gerenciamento agropecuário"
        icon={<LayoutDashboard className="h-6 w-6" />}
        iconColor="bg-primary/10 text-primary"
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <DataCard
          title="Granjas"
          value={loadingGranjas ? "..." : granjas?.length || 0}
          description="Cadastradas no sistema"
          icon={<Building2 className="h-5 w-5" />}
          iconColor="bg-info/10 text-info"
        />
        <DataCard
          title="Culturas"
          value={loadingCulturas ? "..." : culturas?.length || 0}
          description="Tipos de cultivo"
          icon={<Leaf className="h-5 w-5" />}
          iconColor="bg-success/10 text-success"
        />
        <DataCard
          title="Safras Ativas"
          value={loadingSafras ? "..." : safrasAtivas.length}
          description={`De ${safras?.length || 0} safras cadastradas`}
          icon={<Calendar className="h-5 w-5" />}
          iconColor="bg-warning/10 text-warning"
        />
        <DataCard
          title="Total Hectares"
          value={loadingLavouras ? "..." : totalHectares.toLocaleString("pt-BR")}
          description="Área total de lavouras"
          icon={<Map className="h-5 w-5" />}
          iconColor="bg-chart-5/10 text-chart-5"
        />
      </div>

      {/* Análise da safra principal */}
      {analiseSafra && (
        <Card className="mb-8 border-primary/20">
          <CardHeader className="flex flex-row items-center justify-between gap-3 flex-wrap">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                <span>Análise da Safra — {analiseSafra.safra.nome}</span>
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Do plantio à venda: produtividade, custo e resultado da safra principal
              </p>
            </div>
            <Button asChild size="sm" variant="outline">
              <Link to="/analise-safra">
                Ver painel completo <ArrowRight className="h-4 w-4 ml-1" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-lg bg-muted/50 p-3">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Sprout className="h-3.5 w-3.5 text-success" /> Produção
                </div>
                <p className="text-lg font-bold mt-1">
                  {Math.round(analiseSafra.kpis.sacas).toLocaleString("pt-BR")} sc
                </p>
                <p className="text-xs text-muted-foreground">
                  {analiseSafra.kpis.produtividadeScHa
                    ? `${analiseSafra.kpis.produtividadeScHa.toFixed(1)} sc/ha`
                    : "sem produtividade"}
                </p>
              </div>
              <div className="rounded-lg bg-muted/50 p-3">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Wheat className="h-3.5 w-3.5 text-warning" /> Custo/saca
                </div>
                <p className="text-lg font-bold mt-1">
                  {analiseSafra.kpis.custoSaca === null
                    ? "-"
                    : analiseSafra.kpis.custoSaca.toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                        maximumFractionDigits: 0,
                      })}
                </p>
                <p className="text-xs text-muted-foreground">
                  {analiseSafra.kpis.percentualColhido.toFixed(0)}% da área colhida
                </p>
              </div>
              <div className="rounded-lg bg-muted/50 p-3">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <ShoppingCart className="h-3.5 w-3.5 text-info" /> Receita
                </div>
                <p className="text-lg font-bold mt-1">
                  {analiseSafra.kpis.receitaRealizada.toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                    maximumFractionDigits: 0,
                  })}
                </p>
                <p className="text-xs text-muted-foreground">
                  {analiseSafra.kpis.percentualVendido.toFixed(0)}% da produção vendida
                </p>
              </div>
              <div className="rounded-lg bg-muted/50 p-3">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <TrendingUp className="h-3.5 w-3.5 text-primary" /> Margem bruta
                </div>
                <p
                  className={`text-lg font-bold mt-1 ${
                    analiseSafra.kpis.margemBruta >= 0 ? "text-success" : "text-destructive"
                  }`}
                >
                  {analiseSafra.kpis.margemBruta.toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                    maximumFractionDigits: 0,
                  })}
                </p>
                <p className="text-xs text-muted-foreground">
                  {analiseSafra.kpis.precoMedioSaca
                    ? `preço médio ${analiseSafra.kpis.precoMedioSaca.toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                        maximumFractionDigits: 0,
                      })}/sc`
                    : "sem vendas"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Novidades e módulos do sistema */}
      <ModulosSistema />

      {/* Quick Access */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            <span>Acesso Rápido</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {quickAccessItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.path} to={item.path}>
                  <Card className="card-hover border-2 border-transparent hover:border-primary/20 cursor-pointer h-full">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className={`icon-badge ${item.color}`}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-foreground">{item.title}</h3>
                          <p className="text-sm text-muted-foreground">{item.description}</p>
                        </div>
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-accent" />
              Produtores
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loadingProdutores ? (
              <p className="text-muted-foreground">Carregando...</p>
            ) : produtores && produtores.length > 0 ? (
              <div className="space-y-3">
                {produtores.slice(0, 5).map((produtor: any) => (
                  <div
                    key={produtor.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                  >
                    <div>
                      <p className="font-medium">{produtor.nome}</p>
                      <p className="text-sm text-muted-foreground">
                        {produtor.cpf_cnpj || "CPF/CNPJ não informado"}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        produtor.ativo
                          ? "bg-success/10 text-success"
                          : "bg-destructive/10 text-destructive"
                      }`}
                    >
                      {produtor.ativo ? "Ativo" : "Inativo"}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Users className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
                <p className="text-muted-foreground">Nenhum produtor cadastrado</p>
                <Button asChild variant="link" className="mt-2">
                  <Link to="/produtores">Cadastrar produtor</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Map className="h-5 w-5 text-chart-5" />
              Controles de Lavoura
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loadingLavouras ? (
              <p className="text-muted-foreground">Carregando...</p>
            ) : controlesLavouras && controlesLavouras.length > 0 ? (
              <div className="space-y-3">
                {controlesLavouras.slice(0, 5).map((controle: any) => (
                  <div
                    key={controle.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                  >
                    <div>
                      <p className="font-medium">{controle.lavouras?.nome}</p>
                      <p className="text-sm text-muted-foreground">
                        {controle.safras?.nome} • {controle.lavouras?.granjas?.razao_social || "Sem granja vinculada"}
                      </p>
                    </div>
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary">
                      {controle.area_total?.toLocaleString("pt-BR") || 0} ha
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Map className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
                <p className="text-muted-foreground">Nenhum controle de lavoura cadastrado</p>
                <Button asChild variant="link" className="mt-2">
                  <Link to="/controle-lavoura">Gerenciar controles</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}