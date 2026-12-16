import { useQuery } from "@tanstack/react-query";
import { carregarAnaliseSafra } from "@/lib/analiseSafra";

/** Consolida plantio, colheita, custos e vendas de uma safra para o painel gerencial. */
export function useAnaliseSafra(safraId: string | null) {
  return useQuery({
    queryKey: ["analise-safra", safraId],
    enabled: !!safraId,
    staleTime: 60_000,
    queryFn: () => carregarAnaliseSafra(safraId as string),
  });
}
