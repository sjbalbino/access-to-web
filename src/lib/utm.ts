/**
 * Captura de parâmetros de campanha (UTMs) para os leads do portal.
 *
 * Os parâmetros são lidos da URL na primeira visita e guardados em
 * sessionStorage, para que o formulário de contato (em outra página) ainda
 * registre de qual anúncio/post o visitante veio.
 */
export interface UtmData {
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  pagina_origem: string;
}

const STORAGE_KEY = "sisagro_utm";

const vazio: UtmData = {
  utm_source: "",
  utm_medium: "",
  utm_campaign: "",
  pagina_origem: "",
};

function limpar(valor: string | null, max: number): string {
  return (valor ?? "").trim().slice(0, max);
}

/** Lê os UTMs da URL atual e mescla com o que já foi guardado na sessão. */
export function capturarUtm(): UtmData {
  if (typeof window === "undefined") return { ...vazio };

  let salvo: UtmData = { ...vazio };
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UtmData>;
      salvo = {
        utm_source: limpar(parsed.utm_source ?? null, 80),
        utm_medium: limpar(parsed.utm_medium ?? null, 80),
        utm_campaign: limpar(parsed.utm_campaign ?? null, 120),
        pagina_origem: limpar(parsed.pagina_origem ?? null, 200),
      };
    }
  } catch {
    // sessionStorage indisponível: segue só com a URL
  }

  const params = new URLSearchParams(window.location.search);
  const source = limpar(params.get("utm_source"), 80);
  const medium = limpar(params.get("utm_medium"), 80);
  const campaign = limpar(params.get("utm_campaign"), 120);

  const atual: UtmData = {
    utm_source: source || salvo.utm_source,
    utm_medium: medium || salvo.utm_medium,
    utm_campaign: campaign || salvo.utm_campaign,
    pagina_origem: limpar(window.location.pathname, 200) || salvo.pagina_origem,
  };

  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(atual));
  } catch {
    // ignora falha de armazenamento
  }

  return atual;
}

/** Retorna os UTMs já capturados (sem sobrescrever com a página atual). */
export function lerUtm(): UtmData {
  if (typeof window === "undefined") return { ...vazio };
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...vazio };
    const parsed = JSON.parse(raw) as Partial<UtmData>;
    return {
      utm_source: limpar(parsed.utm_source ?? null, 80),
      utm_medium: limpar(parsed.utm_medium ?? null, 80),
      utm_campaign: limpar(parsed.utm_campaign ?? null, 120),
      pagina_origem: limpar(parsed.pagina_origem ?? null, 200),
    };
  } catch {
    return { ...vazio };
  }
}
