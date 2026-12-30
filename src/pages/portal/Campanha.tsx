import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Share2,
  Sprout,
  TrendingUp,
  Wallet,
  Receipt,
  MessageCircle,
  Copy,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PortalLayout } from "@/components/portal/PortalLayout";
import { Seo } from "@/components/portal/Seo";
import { LeadForm } from "@/components/portal/LeadForm";
import { DemoAccessDialog } from "@/components/portal/DemoAccessDialog";
import {
  abrirWhatsapp,
  PORTAL_NOME,
  PORTAL_URL,
  whatsappLink,
} from "@/config/portal";
import { capturarUtm, type UtmData } from "@/lib/utm";

const pilares = [
  {
    icon: Sprout,
    titulo: "Custo real por lavoura",
    texto:
      "Plantio, aplicações, adubação, colheita e despesas lançados no sistema viram custo por hectare e por saca — você enxerga o que dá lucro em cada talhão.",
  },
  {
    icon: TrendingUp,
    titulo: "Produtividade por safra",
    texto:
      "Compare lavouras, variedades e anos. Veja a produtividade e a margem depois dos descontos de umidade e impurezas.",
  },
  {
    icon: Wallet,
    titulo: "Financeiro no controle",
    texto:
      "Contas a pagar e a receber, contratos de venda, fluxo de caixa e rateio entre sócios separados por safra e cultura.",
  },
  {
    icon: Receipt,
    titulo: "NF-e sem retrabalho",
    texto:
      "Emita a nota da venda da produção, importe XML de compras e receba orientação quando a SEFAZ rejeitar.",
  },
];

const provas = [
  "Do plantio à venda da produção em um único sistema",
  "Funciona no celular, na lavoura e no escritório",
  "Entrada de nota por XML gera estoque e contas a pagar",
  "Também atende cerealistas e armazéns de grãos",
];

/** Texto de abertura adaptado à origem da campanha (utm_source). */
function headlinePorOrigem(utm: UtmData): { selo: string; titulo: string; texto: string } {
  const origem = utm.utm_source.toLowerCase();
  if (origem.includes("instagram") || origem.includes("ig")) {
    return {
      selo: "Visto no Instagram",
      titulo: "Você sabe quanto custa cada saca que sai da sua lavoura?",
      texto:
        "O SisAgro mostra o custo por hectare, a produtividade e o lucro de cada talhão — do plantio à NF-e. Teste grátis ou fale com nossa equipe.",
    };
  }
  if (origem.includes("facebook") || origem.includes("fb")) {
    return {
      selo: "Visto no Facebook",
      titulo: "Gestão de lavoura e fazenda feita para o produtor rural",
      texto:
        "Custo por lavoura, produtividade por safra, comercialização e fiscal no mesmo lugar. Conheça o SisAgro com uma demonstração sem compromisso.",
    };
  }
  if (origem.includes("google")) {
    return {
      selo: "Busca no Google",
      titulo: "Sistema de gestão para produtor rural e cerealista",
      texto:
        "Controle custo por hectare, produtividade, depósito, contratos, NF-e e financeiro em uma única base na nuvem.",
    };
  }
  if (origem.includes("whatsapp") || origem.includes("wa")) {
    return {
      selo: "Indicação pelo WhatsApp",
      titulo: "Conheça o sistema que organiza a fazenda do plantio à venda",
      texto:
        "Custo real por lavoura, produtividade por safra, NF-e integrada e financeiro completo. Solicite uma demonstração agora.",
    };
  }
  return {
    selo: "Campanha para produtores rurais",
    titulo: "Do plantio à venda da produção, o sistema feito para o produtor rural",
    texto:
      "O SisAgro reúne lavoura, custos, comercialização, fiscal e financeiro em uma única base — para produtores rurais, cerealistas e armazéns de grãos.",
  };
}

export default function PortalCampanha() {
  const [utm, setUtm] = useState<UtmData>({
    utm_source: "",
    utm_medium: "",
    utm_campaign: "",
    pagina_origem: "",
  });
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    setUtm(capturarUtm());
  }, []);

  const copy = useMemo(() => headlinePorOrigem(utm), [utm]);

  const linkCampanha = useMemo(() => {
    const params = new URLSearchParams();
    params.set("utm_source", utm.utm_source || "compartilhamento");
    params.set("utm_medium", utm.utm_medium || "social");
    params.set("utm_campaign", utm.utm_campaign || "campanha-produtor-rural");
    return `${PORTAL_URL}/campanha?${params.toString()}`;
  }, [utm]);

  const textoShare = `Conheça o ${PORTAL_NOME}: gestão de lavoura, custos, NF-e e financeiro para produtor rural. ${linkCampanha}`;

  const waShare = whatsappLink(textoShare);

  const copiarLink = async () => {
    try {
      await navigator.clipboard.writeText(linkCampanha);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      // clipboard indisponível
    }
  };

  const compartilharNativo = async () => {
    const nav = navigator as Navigator & {
      share?: (d: { title: string; text: string; url: string }) => Promise<void>;
    };
    if (nav.share) {
      try {
        await nav.share({
          title: `${PORTAL_NOME} — gestão para produtor rural`,
          text: textoShare,
          url: linkCampanha,
        });
        return;
      } catch {
        // usuário cancelou ou não suportado
      }
    }
    await copiarLink();
  };

  return (
    <PortalLayout>
      <Seo
        title={`${PORTAL_NOME} — gestão para produtor rural | ${copy.selo}`}
        description={copy.texto}
        path="/campanha"
      />

      {/* Hero da campanha */}
      <section className="border-b border-border bg-gradient-to-b from-primary/10 via-background to-background">
        <div className="container max-w-6xl px-4 py-16 md:py-24">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold text-primary mb-5">
              <Sprout className="h-3.5 w-3.5" />
              {copy.selo}
            </span>
            <h1 className="text-3xl md:text-5xl font-bold text-foreground leading-tight mb-5">
              {copy.titulo}
            </h1>
            <p className="text-base md:text-lg text-muted-foreground mb-7">
              {copy.texto}
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <DemoAccessDialog
                trigger={
                  <Button size="lg">
                    Testar agora grátis
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                }
              />
              <Button asChild size="lg" variant="outline">
                <a href="#demonstracao">Solicitar demonstração</a>
              </Button>
              {waShare && (
                <Button asChild size="lg" variant="secondary">
                  <a
                    href={waShare}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => abrirWhatsapp(waShare, e)}
                  >
                    <MessageCircle className="mr-2 h-4 w-4" />
                    Falar no WhatsApp
                  </a>
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Pilares */}
      <section className="container max-w-6xl px-4 py-16">
        <div className="max-w-2xl mb-10">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
            O que o produtor resolve com o {PORTAL_NOME}
          </h2>
          <p className="text-muted-foreground">
            Menos planilha solta e mais controle: cada lançamento alimenta o custo, o
            estoque, a nota fiscal e o financeiro.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {pilares.map((p) => {
            const Icon = p.icon;
            return (
              <article
                key={p.titulo}
                className="rounded-xl border border-border bg-card p-5 hover:border-primary/40 transition-colors"
              >
                <span className="inline-flex p-2.5 rounded-xl bg-primary/10 text-primary mb-4">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="font-semibold text-foreground mb-2">{p.titulo}</h3>
                <p className="text-sm text-muted-foreground">{p.texto}</p>
              </article>
            );
          })}
        </div>

        <ul className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {provas.map((b) => (
            <li key={b} className="flex gap-3 text-sm text-foreground">
              <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
              <span>{b}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Compartilhar campanha */}
      <section className="border-y border-border bg-muted/30">
        <div className="container max-w-6xl px-4 py-12">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="text-xl md:text-2xl font-bold text-foreground mb-2 flex items-center gap-2">
                <Share2 className="h-5 w-5 text-primary" />
                Indique para outro produtor
              </h2>
              <p className="text-sm text-muted-foreground">
                Compartilhe este link com quem também precisa organizar a lavoura e a
                fazenda. Cada indicação entra na campanha com a origem registrada.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {waShare && (
                <Button asChild variant="outline">
                  <a
                    href={waShare}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => abrirWhatsapp(waShare, e)}
                  >
                    <MessageCircle className="mr-2 h-4 w-4" />
                    WhatsApp
                  </a>
                </Button>
              )}
              <Button variant="outline" onClick={compartilharNativo}>
                <Share2 className="mr-2 h-4 w-4" />
                Compartilhar
              </Button>
              <Button variant="secondary" onClick={copiarLink}>
                {copiado ? (
                  <Check className="mr-2 h-4 w-4" />
                ) : (
                  <Copy className="mr-2 h-4 w-4" />
                )}
                {copiado ? "Link copiado" : "Copiar link"}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Formulário */}
      <section id="demonstracao" className="container max-w-6xl px-4 py-16">
        <div className="grid gap-10 lg:grid-cols-2 items-start">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
              Agende uma demonstração
            </h2>
            <p className="text-muted-foreground mb-6">
              Mostramos o sistema com dados parecidos com os da sua propriedade e
              explicamos como funciona a implantação e a migração dos seus cadastros.
            </p>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li>• Apresentação online de aproximadamente 40 minutos</li>
              <li>• Análise do fluxo atual da sua fazenda ou cerealista</li>
              <li>• Plano de implantação e importação de dados existentes</li>
            </ul>
            <Button asChild variant="ghost" className="mt-6 px-0">
              <Link to="/">
                Conhecer o site completo
                <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </div>
          <LeadForm />
        </div>
      </section>
    </PortalLayout>
  );
}
