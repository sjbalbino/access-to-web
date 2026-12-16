import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart3, FileText, Wheat, ShoppingCart, PieChart, TrendingUp, Truck, Package, MapPin, Warehouse, Users, ClipboardList, DollarSign, ReceiptText, type LucideIcon } from "lucide-react";
import { RelatorioDialog } from "@/components/relatorios/RelatorioDialog";
import { ControlePlacasDialog } from "@/components/relatorios/ControlePlacasDialog";

type TipoRelatorio =
  | "extrato" | "extrato_movimentacao" | "resumo_produtor" | "colheitas" | "colheita_diaria" | "entrega_variedade" | "resumo_colheita_lavoura" | "custos_lavoura" | "extrato_depositos" | "vendas" | "vendas_sem_contrato"
  | "extrato_venda_producao" | "demonstrativo_gerencial" | "dre" | "bens_moveis"
  | "saldo_disponivel" | "depositos_geral" | "resumo_local" | "extrato_cf" | "controle_placas" | "analise_safra";



type Secao = "producao" | "comercial" | "financeiro" | "todos";

interface RelatorioCard {
  tipo: TipoRelatorio;
  titulo: string;
  descricao: string;
  detalhe: string;
  icon: LucideIcon;
  iconBg: string;
  iconColor: string;
  primario?: boolean;
  /** Quando informado, o card abre uma página do sistema em vez do diálogo de relatório. */
  link?: string;
}

interface Grupo {
  secao: Secao;
  titulo: string;
  cards: RelatorioCard[];
}

const GRUPOS: Grupo[] = [
  {
    secao: "producao",
    titulo: "Produção / Estoque",
    cards: [
      { tipo: "analise_safra", titulo: "Análise da Safra", descricao: "Painel gerencial com gráficos",
        detalhe: "Plantio, colheita, custos e vendas da safra em gráficos e indicadores: produtividade, custo por saca, receita, margem e preço médio. Gera PDF e Excel.",
        icon: BarChart3, iconBg: "bg-emerald-500/10", iconColor: "text-emerald-600", primario: true, link: "/analise-safra" },
      { tipo: "extrato", titulo: "Extrato do Produtor", descricao: "Movimentação completa por produtor",
        detalhe: "Colheitas, transferências, devoluções, notas de depósito e saldo final.",
        icon: FileText, iconBg: "bg-primary/10", iconColor: "text-primary", primario: true },
      { tipo: "extrato_movimentacao", titulo: "Extrato de Movimentação", descricao: "Livro-razão cronológico por IE",
        detalhe: "Compras, vendas, depósitos, transferências e devoluções em ordem cronológica com saldo corrente por inscrição e resumo geral por local.",
        icon: FileText, iconBg: "bg-indigo-500/10", iconColor: "text-indigo-600", primario: true },
      { tipo: "resumo_produtor", titulo: "Resumo do Produtor", descricao: "Resumo geral por local, cultura e safra",
        detalhe: "Uma linha por inscrição com depósitos, compras, vendas, devoluções, transferências e saldo.",
        icon: ClipboardList, iconBg: "bg-primary/10", iconColor: "text-primary", primario: true },
      { tipo: "colheitas", titulo: "Relatório de Colheitas", descricao: "Listagem detalhada de colheitas",
        detalhe: "Dados de pesagem, umidade, impureza, descontos e produção líquida.",
        icon: Wheat, iconBg: "bg-success/10", iconColor: "text-success" },
      { tipo: "colheita_diaria", titulo: "Colheita Diária", descricao: "Recebimento diário por local e data",
        detalhe: "Agrupado por Local de Entrega e Dia, com subtotais, HA, média e resumo por variedade.",
        icon: Wheat, iconBg: "bg-success/10", iconColor: "text-success", primario: true },
      { tipo: "entrega_variedade", titulo: "Entrega por Variedade", descricao: "Entregas agregadas por variedade e produtor",
        detalhe: "Agrupado por Local de Entrega -> Tipo de Entrega -> Produtor -> Variedade, com subtotais em kg e sacos.",
        icon: Wheat, iconBg: "bg-success/10", iconColor: "text-success", primario: true },
      { tipo: "resumo_colheita_lavoura", titulo: "Resumo da Colheita por Lavoura", descricao: "Totais consolidados por lavoura na safra",
        detalhe: "Agrupado por cultura e local de entrega, com médias ponderadas de impureza/umidade/avaria e média em sacos/HA.",
        icon: Wheat, iconBg: "bg-success/10", iconColor: "text-success", primario: true },
      { tipo: "custos_lavoura", titulo: "Custos da Lavoura", descricao: "Custos de produção por lavoura",
        detalhe: "Composição por tipo (sementes, adubos, herbicidas, fungicidas...) com R$ total, R$/ha, R$/saca e resumo geral por lavoura.",
        icon: DollarSign, iconBg: "bg-amber-500/10", iconColor: "text-amber-600", primario: true },
      { tipo: "extrato_depositos", titulo: "Extrato de Depósitos", descricao: "Recebimento detalhado por produtor e IE",
        detalhe: "Agrupado por Local -> Inscrição -> Dia com acumulados, médias ponderadas e totais gerais. Filtro opcional por IE.",
        icon: Wheat, iconBg: "bg-emerald-500/10", iconColor: "text-emerald-600", primario: true },
      { tipo: "controle_placas", titulo: "Controle de Placas", descricao: "Caminhões que transportaram os depósitos",
        detalhe: "Extrato por placa/lavoura/dia, resumo por granja (próprias e terceiros) e resumo geral. PDF e Excel.",
        icon: Truck, iconBg: "bg-primary/10", iconColor: "text-primary", primario: true },


      { tipo: "saldo_disponivel", titulo: "Saldo Disponível", descricao: "Estoque geral por produtor",
        detalhe: "Depósitos, compras, vendas, devoluções, transferências e saldo por produtor.",
        icon: Package, iconBg: "bg-emerald-500/10", iconColor: "text-emerald-600", primario: true },
      { tipo: "depositos_geral", titulo: "Depósitos Geral", descricao: "Notas de depósito emitidas",
        detalhe: "Listagem completa de notas de depósito por produtor, safra e produto.",
        icon: Warehouse, iconBg: "bg-amber-500/10", iconColor: "text-amber-600" },
      { tipo: "resumo_local", titulo: "Resumo por Local", descricao: "Produtores por local de entrega",
        detalhe: "Resumo agrupado por local de entrega com saldos por produtor.",
        icon: MapPin, iconBg: "bg-blue-500/10", iconColor: "text-blue-600" },
    ],
  },
  {
    secao: "comercial",
    titulo: "Comercial",
    cards: [
      { tipo: "vendas", titulo: "Relatório de Vendas (com contrato)", descricao: "Contratos de venda por comprador",
        detalhe: "Contratos, quantidades, valores, carregado e saldo pendente, agrupados por comprador.",
        icon: ShoppingCart, iconBg: "bg-info/10", iconColor: "text-info", primario: true },
      { tipo: "vendas_sem_contrato", titulo: "Relatório de Vendas Sem Contrato", descricao: "Vendas diretas por NF-e",
        detalhe: "Notas fiscais de venda autorizadas sem contrato vinculado, com vendedor/IE, comprador, produto, peso e valor. Somente produtos da cultura da safra selecionada.",
        icon: ReceiptText, iconBg: "bg-info/10", iconColor: "text-info", primario: true },
      { tipo: "extrato_venda_producao", titulo: "Extrato Venda da Produção", descricao: "Vendas por vendedor (sócio/IE)",
        detalhe: "Agrupado por Vendedor -> Comprador -> Tipo, com sacos, tonelada, valor, remessa e saldo. Inclui vendas diretas por NF-e.",
        icon: FileText, iconBg: "bg-info/10", iconColor: "text-info", primario: true },
    ],
  },
  {
    secao: "financeiro",
    titulo: "Gestão Financeira",
    cards: [
      { tipo: "demonstrativo_gerencial", titulo: "Demonstrativo Gerencial", descricao: "Receitas e despesas por centro de custo",
        detalhe: "Agrupado por centro e sub-centro de custo, com percentuais e totais.",
        icon: PieChart, iconBg: "bg-primary/10", iconColor: "text-primary", primario: true },
      { tipo: "dre", titulo: "DRE", descricao: "Demonstrativo de Resultado",
        detalhe: "Estrutura hierárquica com saldo anterior, valor do período e saldo atual.",
        icon: TrendingUp, iconBg: "bg-success/10", iconColor: "text-success" },
      { tipo: "bens_moveis", titulo: "Bens Móveis", descricao: "Despesas com máquinas e implementos",
        detalhe: "Despesas filtradas por grupos classificados como máquinas/implementos.",
        icon: Truck, iconBg: "bg-warning/10", iconColor: "text-warning" },
      { tipo: "extrato_cf", titulo: "Extrato Cliente/Fornecedor", descricao: "Contas a Pagar e Receber por parceiro",
        detalhe: "Lançamentos do cliente/fornecedor no período com valores, pagos, saldo e status.",
        icon: Users, iconBg: "bg-emerald-500/10", iconColor: "text-emerald-600" },
    ],
  },
];

const TITULOS_PAGINA: Record<Secao, { title: string; description: string }> = {
  producao: { title: "Relatórios de Produção", description: "Extratos e relatórios de colheitas, estoque e depósitos" },
  comercial: { title: "Relatórios Comerciais", description: "Relatórios de vendas e contratos" },
  financeiro: { title: "Relatórios Financeiros", description: "DRE, demonstrativos e extratos financeiros" },
  todos: { title: "Relatórios Gerenciais", description: "Gere extratos e relatórios em PDF" },
};

function detectarSecao(pathname: string): Secao {
  if (pathname.includes("/relatorios/producao")) return "producao";
  if (pathname.includes("/relatorios/comercial")) return "comercial";
  if (pathname.includes("/relatorios/financeiro")) return "financeiro";
  return "todos";
}

export default function Relatorios() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const secao = detectarSecao(pathname);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [tipoRelatorio, setTipoRelatorio] = useState<TipoRelatorio>("extrato");

  const [placasOpen, setPlacasOpen] = useState(false);
  const abrirRelatorio = (tipo: TipoRelatorio, link?: string) => {
    if (link) { navigate(link); return; }
    if (tipo === "controle_placas") { setPlacasOpen(true); return; }
    setTipoRelatorio(tipo);
    setDialogOpen(true);
  };

  const gruposExibidos = secao === "todos" ? GRUPOS : GRUPOS.filter((g) => g.secao === secao);
  const cabecalho = TITULOS_PAGINA[secao];

  return (
    <AppLayout>
      <PageHeader
        title={cabecalho.title}
        description={cabecalho.description}
        icon={<BarChart3 className="h-6 w-6" />}
      />

      {gruposExibidos.map((grupo, idx) => (
        <div key={grupo.secao}>
          {secao === "todos" && (
            <h3 className={`text-lg font-semibold mb-4 ${idx === 0 ? "mt-6" : "mt-8"}`}>{grupo.titulo}</h3>
          )}
          <div data-tour={idx === 0 ? "acao-principal" : undefined} className={`grid grid-cols-1 md:grid-cols-3 gap-6 ${secao !== "todos" ? "mt-6" : ""}`}>
            {grupo.cards.map((card) => {
              const Icon = card.icon;
              return (
                <Card key={card.tipo} className="hover:shadow-md transition-shadow border-primary/20">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${card.iconBg}`}>
                        <Icon className={`h-5 w-5 ${card.iconColor}`} />
                      </div>
                      <div>
                        <CardTitle className="text-lg">{card.titulo}</CardTitle>
                        <CardDescription>{card.descricao}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">{card.detalhe}</p>
                    <Button
                      onClick={() => abrirRelatorio(card.tipo, card.link)}
                      variant={card.primario ? "default" : "outline"}
                      className="w-full"
                    >
                      {card.link ? "Abrir painel" : "Gerar Relatório"}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      ))}

      {tipoRelatorio !== "controle_placas" && tipoRelatorio !== "analise_safra" && (
        <RelatorioDialog
          tipo={tipoRelatorio as Exclude<TipoRelatorio, "controle_placas" | "analise_safra">}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
        />
      )}
      <ControlePlacasDialog open={placasOpen} onOpenChange={setPlacasOpen} />
    </AppLayout>
  );
}
