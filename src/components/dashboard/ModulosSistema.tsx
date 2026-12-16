import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  DatabaseBackup,
  DollarSign,
  FileText,
  GitBranch,
  Landmark,
  Package,
  Search,
  Sparkles,
  Truck,
  Wheat,
  ArrowRightLeft,
  type LucideIcon,
} from "lucide-react";

interface Modulo {
  title: string;
  description: string;
  path: string;
  icon: LucideIcon;
  color: string;
  grupo: string;
  novo?: boolean;
}

const modulos: Modulo[] = [
  {
    title: "Análise da Safra",
    description: "Plantio, colheita, custos e venda em um painel único, com comparativo entre safras.",
    path: "/analise-safra",
    icon: BarChart3,
    color: "bg-emerald-500/10 text-emerald-600",
    grupo: "Produção",
    novo: true,
  },
  {
    title: "Controle Gerencial",
    description: "Conjuntos de controle paralelo com marcações, relatórios e conferência de pesos.",
    path: "/controle-paralelo",
    icon: ClipboardCheck,
    color: "bg-fuchsia-500/10 text-fuchsia-600",
    grupo: "Controle Gerencial",
    novo: true,
  },
  {
    title: "Relatórios Gerenciais",
    description: "Relatórios consolidados dos conjuntos de controle gerencial.",
    path: "/controle-paralelo/relatorios",
    icon: FileText,
    color: "bg-fuchsia-500/10 text-fuchsia-600",
    grupo: "Controle Gerencial",
    novo: true,
  },
  {
    title: "Conciliação Bancária",
    description: "Importe o extrato do banco e concilie lançamentos automaticamente.",
    path: "/conciliacao-bancaria",
    icon: CheckCircle2,
    color: "bg-emerald-500/10 text-emerald-600",
    grupo: "Financeiro",
    novo: true,
  },
  {
    title: "Contas a Receber",
    description: "Títulos, baixas, parcelas e vínculo com contratos de venda.",
    path: "/contas-receber",
    icon: DollarSign,
    color: "bg-emerald-500/10 text-emerald-600",
    grupo: "Financeiro",
  },
  {
    title: "Contas a Pagar",
    description: "Despesas, fornecedores, rateio por sócio e baixas em lote.",
    path: "/contas-pagar",
    icon: DollarSign,
    color: "bg-rose-500/10 text-rose-600",
    grupo: "Financeiro",
  },
  {
    title: "Contas Bancárias",
    description: "Cadastro de bancos, agências e saldos das contas da empresa.",
    path: "/contas-bancarias",
    icon: Landmark,
    color: "bg-emerald-500/10 text-emerald-600",
    grupo: "Financeiro",
  },
  {
    title: "Estrutura DRE",
    description: "Monte a estrutura do resultado gerencial por conta e centro de custo.",
    path: "/dre-estrutura",
    icon: GitBranch,
    color: "bg-blue-500/10 text-blue-600",
    grupo: "Financeiro",
  },
  {
    title: "Relatórios IR (Sócios)",
    description: "Apuração de resultado por sócio para declaração de imposto de renda.",
    path: "/relatorios-ir",
    icon: FileText,
    color: "bg-amber-500/10 text-amber-600",
    grupo: "Financeiro",
    novo: true,
  },
  {
    title: "Entradas NF-e",
    description: "Importação de XML, manifestação do destinatário e vínculo de produtos.",
    path: "/entradas-nfe",
    icon: Package,
    color: "bg-teal-500/10 text-teal-600",
    grupo: "Comercial",
    novo: true,
  },
  {
    title: "Compra de Cereais",
    description: "Compras de grãos com classificação, umidade e saldo do vendedor.",
    path: "/compra-cereais",
    icon: Wheat,
    color: "bg-yellow-500/10 text-yellow-600",
    grupo: "Comercial",
  },
  {
    title: "Notas de Depósito",
    description: "Emissão de notas de depósito com ticket e controle de saldos.",
    path: "/notas-deposito",
    icon: FileText,
    color: "bg-amber-500/10 text-amber-600",
    grupo: "Comercial",
  },
  {
    title: "Devolução de Depósito",
    description: "Devoluções de produto depositado com emissão de NF-e.",
    path: "/devolucao-deposito",
    icon: ArrowRightLeft,
    color: "bg-orange-500/10 text-orange-600",
    grupo: "Comercial",
  },
  {
    title: "Transferências",
    description: "Movimentação de estoque entre silos, granjas e locais de entrega.",
    path: "/transferencias",
    icon: ArrowRightLeft,
    color: "bg-blue-500/10 text-blue-600",
    grupo: "Comercial",
  },
  {
    title: "Emitentes NF-e",
    description: "Certificado A1, séries e integração fiscal por empresa emitente.",
    path: "/emitentes-nfe",
    icon: Building2,
    color: "bg-teal-500/10 text-teal-600",
    grupo: "Fiscal",
    novo: true,
  },
  {
    title: "Entrada Colheita",
    description: "Registro da colheita diária com balança, umidade e rateio por produtor.",
    path: "/entrada-colheita",
    icon: Truck,
    color: "bg-orange-500/10 text-orange-600",
    grupo: "Produção",
  },
  {
    title: "Importar Dados",
    description: "Importação em massa de planilhas de cadastros e movimentos.",
    path: "/importar-dados",
    icon: DatabaseBackup,
    color: "bg-cyan-500/10 text-cyan-600",
    grupo: "Administração",
    novo: true,
  },
];

const grupos = ["Todos", "Produção", "Comercial", "Financeiro", "Controle Gerencial", "Fiscal", "Administração"];

export function ModulosSistema() {
  const [busca, setBusca] = useState("");
  const [grupo, setGrupo] = useState("Todos");

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return modulos.filter((m) => {
      const okGrupo = grupo === "Todos" || m.grupo === grupo;
      const okBusca =
        !termo ||
        m.title.toLowerCase().includes(termo) ||
        m.description.toLowerCase().includes(termo);
      return okGrupo && okBusca;
    });
  }, [busca, grupo]);

  return (
    <Card className="mb-8">
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              <span>Novidades e módulos do sistema</span>
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Recursos implantados recentemente e atalhos para todas as áreas do sistema
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar módulo..."
              className="pl-9"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {grupos.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGrupo(g)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                grupo === g
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted text-muted-foreground hover:bg-muted/70"
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        {filtrados.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            Nenhum módulo encontrado para "{busca}".
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtrados.map((modulo) => {
              const Icon = modulo.icon;
              return (
                <Link key={modulo.path} to={modulo.path} className="group">
                  <div className="h-full rounded-xl border border-border bg-card p-4 transition-all duration-200 hover:border-primary/30 hover:shadow-md hover:-translate-y-0.5">
                    <div className="flex items-start gap-3">
                      <div className={`inline-flex items-center justify-center rounded-xl p-2.5 ${modulo.color}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-foreground text-sm">{modulo.title}</h3>
                          {modulo.novo && (
                            <Badge className="bg-success/15 text-success border-0 text-[10px] px-1.5 py-0">
                              Novo
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                          {modulo.description}
                        </p>
                        <span className="text-[11px] text-muted-foreground/70 mt-2 inline-block">
                          {modulo.grupo}
                        </span>
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground/50 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
