import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export type TipoAviso = "demo" | "cadastro" | "lead";

export interface AvisoSuperAdmin {
  id: string;
  tipo: TipoAviso;
  nome: string | null;
  email: string | null;
  telefone: string | null;
  empresa: string | null;
  mensagem: string | null;
  origem: string | null;
  lida: boolean;
  lida_em: string | null;
  created_at: string;
}

/** Lista os avisos (demo, cadastro, contato) — apenas para o super administrador. */
export function useAvisosSuperAdmin() {
  const { isSuperAdmin } = useAuth();

  return useQuery({
    queryKey: ["avisos-superadmin"],
    enabled: isSuperAdmin,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
    queryFn: async (): Promise<AvisoSuperAdmin[]> => {
      const { data, error } = await supabase
        .from("avisos_superadmin" as any)
        .select("*")
        .order("created_at", { ascending: false })
        .limit(60);
      if (error) throw error;
      return (data || []) as unknown as AvisoSuperAdmin[];
    },
  });
}

export function useMarcarAvisoLido() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("avisos_superadmin" as any)
        .update({ lida: true, lida_em: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["avisos-superadmin"] }),
  });
}

export function useMarcarTodosAvisosLidos() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("avisos_superadmin" as any)
        .update({ lida: true, lida_em: new Date().toISOString() })
        .eq("lida", false);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["avisos-superadmin"] }),
  });
}
