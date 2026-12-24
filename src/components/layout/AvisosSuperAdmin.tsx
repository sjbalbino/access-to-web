import { Bell, CheckCheck, FlaskConical, UserPlus, MessageSquare, Phone, Mail, Building2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/contexts/AuthContext";
import {
  useAvisosSuperAdmin, useMarcarAvisoLido, useMarcarTodosAvisosLidos,
  type AvisoSuperAdmin, type TipoAviso,
} from "@/hooks/useAvisosSuperAdmin";
import { cn } from "@/lib/utils";

const metaPorTipo: Record<TipoAviso, { label: string; icon: typeof Bell; color: string; acao: string; rota: string }> = {
  demo: { label: "Testando a demonstração", icon: FlaskConical, color: "text-amber-600 bg-amber-500/10", acao: "Entrar em contato", rota: "/usuarios" },
  cadastro: { label: "Novo cadastro", icon: UserPlus, color: "text-primary bg-primary/10", acao: "Liberar acesso", rota: "/usuarios" },
  lead: { label: "Contato pelo portal", icon: MessageSquare, color: "text-info bg-info/10", acao: "Ver contato", rota: "/usuarios" },
};

function formatarQuando(iso: string) {
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function AvisoItem({ aviso, onLido, onAbrir }: {
  aviso: AvisoSuperAdmin;
  onLido: (id: string) => void;
  onAbrir: (rota: string) => void;
}) {
  const meta = metaPorTipo[aviso.tipo] ?? metaPorTipo.lead;
  const Icon = meta.icon;
  return (
    <div className={cn(
      "rounded-lg border p-3 transition-colors",
      aviso.lida ? "border-border bg-background" : "border-primary/30 bg-primary/5"
    )}>
      <div className="flex items-start gap-2.5">
        <div className={cn("p-1.5 rounded-md shrink-0", meta.color)}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground">{meta.label}</span>
            <span className="text-[11px] text-muted-foreground shrink-0">{formatarQuando(aviso.created_at)}</span>
          </div>
          <p className="text-sm font-medium text-foreground truncate mt-0.5">{aviso.nome || "(sem nome)"}</p>
          <div className="mt-1 space-y-0.5 text-xs text-muted-foreground">
            {aviso.email && (
              <p className="flex items-center gap-1 truncate"><Mail className="h-3 w-3 shrink-0" />{aviso.email}</p>
            )}
            {aviso.telefone && (
              <p className="flex items-center gap-1"><Phone className="h-3 w-3 shrink-0" />{aviso.telefone}</p>
            )}
            {aviso.empresa && (
              <p className="flex items-center gap-1 truncate"><Building2 className="h-3 w-3 shrink-0" />{aviso.empresa}</p>
            )}
          </div>
          <div className="flex items-center gap-2 mt-2">
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => onAbrir(meta.rota)}>
              {meta.acao}
            </Button>
            {!aviso.lida && (
              <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => onLido(aviso.id)}>
                Marcar como lido
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Sino de avisos exibido apenas para o super administrador. */
export function AvisosSuperAdmin() {
  const { isSuperAdmin } = useAuth();
  const navigate = useNavigate();
  const { data: avisos = [] } = useAvisosSuperAdmin();
  const marcarLido = useMarcarAvisoLido();
  const marcarTodos = useMarcarTodosAvisosLidos();

  if (!isSuperAdmin) return null;

  const naoLidos = avisos.filter((a) => !a.lida).length;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-9 w-9" title="Avisos">
          <Bell className="h-5 w-5" />
          {naoLidos > 0 && (
            <Badge className="absolute -top-1 -right-1 h-5 min-w-5 px-1 flex items-center justify-center text-[10px] bg-destructive text-destructive-foreground border-0">
              {naoLidos > 99 ? "99+" : naoLidos}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div>
            <p className="text-sm font-semibold">Avisos</p>
            <p className="text-xs text-muted-foreground">
              {naoLidos > 0 ? `${naoLidos} não lido(s)` : "Tudo em dia"}
            </p>
          </div>
          {naoLidos > 0 && (
            <Button size="sm" variant="ghost" className="h-7 text-xs gap-1" onClick={() => marcarTodos.mutate()}>
              <CheckCheck className="h-3.5 w-3.5" /> Marcar todos
            </Button>
          )}
        </div>
        <ScrollArea className="max-h-[420px]">
          <div className="p-3 space-y-2">
            {avisos.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">Nenhum aviso por enquanto.</p>
            ) : (
              avisos.map((a) => (
                <AvisoItem
                  key={a.id}
                  aviso={a}
                  onLido={(id) => marcarLido.mutate(id)}
                  onAbrir={(rota) => {
                    if (!a.lida) marcarLido.mutate(a.id);
                    navigate(rota);
                  }}
                />
              ))
            )}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
