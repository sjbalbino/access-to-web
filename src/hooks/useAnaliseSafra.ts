import { useQuery } from "@tanstack/react-query";
import { carregarAnaliseSafra, carregarComparativoSafras } from "@/lib/analiseSafra";

/** Consolida plantio, colheita, custos e vendas de uma safra para o painel gerencial. */
export function useAnaliseSafra(safraId: string | null) {
  return useQuery({
    queryKey: ["analise-safra", safraId],
    enabled: !!safraId,
    staleTime: 60_000,
    queryFn: () => carregarAnaliseSafra(safraId as string),
  });
}

/** Comparativo entre safras (produção, custo, receita e margem). */
export function useComparativoSafras(safraIds: string[]) {
  const chave = [...safraIds].sort().join(",");
  return useQuery({
    queryKey: ["analise-safra-comparativo", chave],
    enabled: safraIds.length > 0,
    staleTime: 60_000,
    queryFn: () => carregarComparativoSafras(safraIds),
  });
}
