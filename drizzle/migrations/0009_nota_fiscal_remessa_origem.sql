ALTER TABLE public.notas_fiscais
  ADD COLUMN IF NOT EXISTS remessa_venda_id uuid REFERENCES public.remessas_venda(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS notas_fiscais_remessa_venda_id_idx
  ON public.notas_fiscais (remessa_venda_id) WHERE remessa_venda_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.trg_sync_remessa_status_nfe()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF lower(NEW.status) IN ('autorizado', 'autorizada') THEN
      -- Reconciliação pela remessa de origem gravada na própria nota: não se
      -- perde quando uma nova tentativa sobrescreve nota_fiscal_tentativa_id.
      IF NEW.remessa_venda_id IS NOT NULL THEN
        UPDATE public.remessas_venda
           SET nota_fiscal_id = NEW.id,
               nota_fiscal_tentativa_id = NEW.id,
               status = 'carregado_nfe',
               updated_at = now()
         WHERE id = NEW.remessa_venda_id
           AND nota_fiscal_id IS NULL
           AND status = 'carregado';
      END IF;

      -- Reconciliação: remessa cujo vínculo foi desfeito por falso timeout
      UPDATE public.remessas_venda
         SET nota_fiscal_id = NEW.id,
             status = 'carregado_nfe',
             updated_at = now()
       WHERE nota_fiscal_tentativa_id = NEW.id
         AND nota_fiscal_id IS NULL
         AND status = 'carregado';

      UPDATE public.remessas_venda
         SET status = 'carregado_nfe',
             updated_at = now()
       WHERE nota_fiscal_id = NEW.id
         AND status <> 'carregado_nfe';
    ELSIF lower(NEW.status) IN ('cancelado', 'cancelada', 'inutilizado', 'inutilizada') THEN
      UPDATE public.remessas_venda
         SET status = 'cancelada',
             updated_at = now()
       WHERE nota_fiscal_id = NEW.id
         AND status <> 'cancelada';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;