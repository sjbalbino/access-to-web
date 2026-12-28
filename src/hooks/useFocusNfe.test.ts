import { beforeEach, describe, expect, it, vi } from "vitest";

const { from, invoke } = vi.hoisted(() => ({ from: vi.fn(), invoke: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from, functions: { invoke } } }));
vi.mock("@/lib/focusNfeMapper", () => ({}));
vi.mock("@/lib/sefazRejeicoes", () => ({}));
import { resolverFuncaoPorNota } from "./useFocusNfe";

function resposta(data: unknown, error: unknown = null) {
  const chain = {
    select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(),
    is: vi.fn().mockReturnThis(), update: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue({ data, error }),
    single: vi.fn().mockResolvedValue({ data, error }),
  };
  from.mockReturnValueOnce(chain);
  return chain;
}

const nota = (provider: string) => ({ emitente_id: "emitente", status: "rascunho", emitentes_nfe: { api_provider: provider } });
const semEmitente = { emitente_id: null, inscricao_produtor_id: "inscricao", status: "rascunho", emitentes_nfe: null };

describe("roteamento fiscal seguro", () => {
  beforeEach(() => vi.resetAllMocks());

  it.each([["unimake", "unimake-api-emitir"], ["acbrapi", "acbr-api-emitir"], ["focusnfe", "focus-nfe-emitir"]])("usa o provedor %s cadastrado", async (provider, funcao) => {
    resposta(nota(provider));
    await expect(resolverFuncaoPorNota("nota", "focus-nfe-emitir")).resolves.toBe(funcao);
  });

  it("vincula somente o emitente da inscrição em um rascunho sem vínculo", async () => {
    resposta(semEmitente);
    resposta({ emitente_id: "emitente-unimake" });
    const update = resposta({ emitentes_nfe: { api_provider: "unimake" } });
    await expect(resolverFuncaoPorNota("nota", "focus-nfe-emitir")).resolves.toBe("unimake-api-emitir");
    expect(update.update).toHaveBeenCalledWith({ emitente_id: "emitente-unimake" });
    expect(update.eq).toHaveBeenCalledWith("status", "rascunho");
    expect(update.is).toHaveBeenCalledWith("emitente_id", null);
    expect(invoke).not.toHaveBeenCalled();
  });

  it("não usa Focus se a leitura falhar", async () => {
    resposta(null, { message: "falha" });
    await expect(resolverFuncaoPorNota("nota", "focus-nfe-emitir")).rejects.toThrow("Não foi possível conferir");
    expect(invoke).not.toHaveBeenCalled();
  });

  it("não usa Focus quando a inscrição não possui emitente", async () => {
    resposta(semEmitente); resposta({ emitente_id: null });
    await expect(resolverFuncaoPorNota("nota", "focus-nfe-emitir")).rejects.toThrow("não tem Emitente");
    expect(from).toHaveBeenCalledTimes(2);
  });

  it("não emite se a vinculação falhar ou o status mudar", async () => {
    resposta(semEmitente); resposta({ emitente_id: "emitente" }); resposta(null, { message: "status mudou" });
    await expect(resolverFuncaoPorNota("nota", "focus-nfe-emitir")).rejects.toThrow("Recarregue a nota");
    expect(invoke).not.toHaveBeenCalled();
  });

  it("não altera uma nota autorizada sem emitente", async () => {
    resposta({ ...semEmitente, status: "autorizada" });
    await expect(resolverFuncaoPorNota("nota", "focus-nfe-emitir")).rejects.toThrow("sem Emitente");
    expect(from).toHaveBeenCalledTimes(1);
  });

  it("confere novamente o provedor após uma mudança de cadastro", async () => {
    resposta(nota("focusnfe")); resposta(nota("unimake"));
    expect(await resolverFuncaoPorNota("nota", "focus-nfe-emitir")).toBe("focus-nfe-emitir");
    expect(await resolverFuncaoPorNota("nota", "focus-nfe-emitir")).toBe("unimake-api-emitir");
  });

  it("preserva download pela origem Focus para notas históricas", async () => {
    resposta({ ...nota("unimake"), uuid_api: "nfe_12345678-1234-1234-1234-123456789abc_123456_abc" });
    expect(await resolverFuncaoPorNota("nota", "focus-nfe-download")).toBe("focus-nfe-download");
  });

  it("bloqueia um provedor desconhecido", async () => {
    resposta(nota("desconhecido"));
    await expect(resolverFuncaoPorNota("nota", "focus-nfe-emitir")).rejects.toThrow("Provedor fiscal não configurado");
  });
});
