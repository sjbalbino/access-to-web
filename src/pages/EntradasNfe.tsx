import { podeEmitirContraNota, podeEmitirDevolucao } from '@/lib/devolucaoCompra';
import { useState, useEffect } from "react";
import { labelInscricao } from "@/lib/inscricaoLabel";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Upload, Search, Trash2, Eye, CheckCircle, Globe, Undo2, FileOutput, FileInput } from "lucide-react";
import { useEntradasNfe, useDeleteEntradaNfe, useFinalizarEntrada, useEstornarEntrada, useEntradaNfe } from "@/hooks/useEntradasNfe";

import { useGranjas } from "@/hooks/useGranjas";
import { useSafras } from "@/hooks/useSafras";
import { useInscricoesCompletas } from "@/hooks/useInscricoesCompletas";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ComboboxFilter } from "@/components/ui/combobox-filter";
import { formatNumber } from "@/lib/formatters";
import { EntradaNfeFormDialog } from "@/components/entradas-nfe/EntradaNfeFormDialog";
import { ImportarXmlDialog } from "@/components/entradas-nfe/ImportarXmlDialog";
import { MdeDialog } from "@/components/entradas-nfe/MdeDialog";
import { DevolucaoCompraDialog, type DevolucaoCompraOpcoes } from "@/components/entradas-nfe/DevolucaoCompraDialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const statusLabels: Record<string, string> = {
  pendente: 'Pendente',
  conferido: 'Conferido',
  finalizado: 'Finalizado',
};

const statusVariants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  pendente: 'secondary',
  conferido: 'outline',
  finalizado: 'default',
};

const normalizeCfopCode = (cfop?: string | null) => (cfop || '').replace(/\D/g, '').slice(0, 4);

const toEntradaCfop = (cfop?: string | null) => {
  const codigo = normalizeCfopCode(cfop);
  if (!codigo || codigo.length < 4) return codigo;
  const map: Record<string, string> = { '5': '1', '6': '2', '7': '3' };
  return (map[codigo[0]] || codigo[0]) + codigo.slice(1);
};

/**
 * Converte um CFOP de compra (entrada 1.xxx / 2.xxx) no CFOP de SAÍDA
 * correspondente à devolução dessa compra.
 * Interna (mesma UF) → 5.xxx | Interestadual → 6.xxx
 */
const DEVOLUCAO_COMPRA_SUFIXOS: Record<string, string> = {
  '101': '201', // compra p/ industrialização → devolução
  '102': '202', // compra p/ comercialização → devolução
  '111': '201',
  '113': '201',
  '116': '201',
  '117': '202',
  '118': '202',
  '120': '201',
  '121': '202',
  '122': '201',
  '126': '201',
  '128': '202',
  '401': '410', // com substituição tributária
  '403': '411',
  '406': '413',
  '407': '412',
  '551': '553', // ativo imobilizado
  '552': '554',
  '556': '556', // uso e consumo
  '557': '557',
};

const toDevolucaoCfop = (cfop?: string | null, interestadual = false) => {
  const prefixo = interestadual ? '6' : '5';
  const codigo = normalizeCfopCode(cfop);
  const entrada = toEntradaCfop(codigo);
  const sufixo = entrada.length === 4 ? DEVOLUCAO_COMPRA_SUFIXOS[entrada.slice(1)] : undefined;
  return prefixo + (sufixo || '202');
};


const getMostUsedCfop = (cfops: string[]) => {
  const counts = cfops.reduce<Record<string, number>>((acc, cfop) => {
    if (cfop) acc[cfop] = (acc[cfop] || 0) + 1;
    return acc;
  }, {});
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
};

export default function EntradasNfe() {
  const [granjaId, setGranjaId] = useState<string>('all');
  const [safraId, setSafraId] = useState<string>('all');
  const [inscricaoId, setInscricaoId] = useState<string>('all');
  const [busca, setBusca] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [xmlOpen, setXmlOpen] = useState(false);
  const [mdeOpen, setMdeOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: granjas } = useGranjas();
  const { data: safras } = useSafras();
  const { data: inscricoes } = useInscricoesCompletas();
  const { data: entradas, isLoading } = useEntradasNfe(
    granjaId === 'all' ? null : granjaId,
    safraId === 'all' ? null : safraId,
    inscricaoId === 'all' ? null : inscricaoId
  );
  const deleteMutation = useDeleteEntradaNfe();
  const finalizarMutation = useFinalizarEntrada();
  const estornarMutation = useEstornarEntrada();
  const [estornarId, setEstornarId] = useState<string | null>(null);
  const { data: entradaEstorno } = useEntradaNfe(estornarId);
  const navigate = useNavigate();
  const [gerandoContraNota, setGerandoContraNota] = useState(false);
  const [devolucaoEntradaId, setDevolucaoEntradaId] = useState<string | null>(null);

  // IBS/CBS/IS do cadastro do produto; base = valor do item líquido de desconto
  const tributosReformaDoProduto = (prod: any, base: number) => {
    if (!prod) return {};
    const r2 = (n: number) => Math.round(n * 100) / 100;
    const aIbs = Number(prod.aliquota_ibs || 0);
    const aCbs = Number(prod.aliquota_cbs || 0);
    const aIs = Number(prod.aliquota_is || 0);
    return {
      cst_ibs: prod.cst_ibs || null, cclass_trib_ibs: prod.cclass_trib_ibs || null,
      base_ibs: prod.cst_ibs ? base : 0, aliq_ibs: aIbs, valor_ibs: prod.cst_ibs ? r2(base * aIbs / 100) : 0,
      cst_cbs: prod.cst_cbs || null, cclass_trib_cbs: prod.cclass_trib_cbs || null,
      base_cbs: prod.cst_cbs ? base : 0, aliq_cbs: aCbs, valor_cbs: prod.cst_cbs ? r2(base * aCbs / 100) : 0,
      cst_is: prod.cst_is || null,
      base_is: prod.cst_is && aIs ? base : 0, aliq_is: aIs, valor_is: prod.cst_is && aIs ? r2(base * aIs / 100) : 0,
    };
  };

  const handleGerarContraNota = async (entradaId: string, modo: 'contra' | 'devolucao', opcoes?: DevolucaoCompraOpcoes) => {
    if (gerandoContraNota) return;
    setGerandoContraNota(true);
    const { supabase } = await import('@/integrations/supabase/client');
    const { toast } = await import('sonner');
    try {
      const { data: entrada, error } = await supabase
        .from('entradas_nfe')
        .select(`
          *,
          fornecedor:fornecedor_id(id, nome, cpf_cnpj, inscricao_estadual, email, logradouro, numero, complemento, bairro, cidade, uf, cep),
          granja:granja_id(id, tenant_id),
          itens:entradas_nfe_itens(*, produto:produto_id(id, nome, codigo, ncm, cod_fornecedor, cst_ibs, cst_cbs, cst_is, cclass_trib_ibs, cclass_trib_cbs, aliquota_ibs, aliquota_cbs, aliquota_is))
        `)
        .eq('id', entradaId)
        .single();
      // Bloqueio: só emite contra-nota/devolução de nota já lançada no estoque,
      // evitando estoque negativo por devolver o que nunca entrou.
      // Usa o mesmo status exibido na lista (pendente com nota autorizada = finalizado)
      const statusLista = (entradas || []).find((x: any) => x.id === entradaId)?.status ?? entrada?.status;
      if (!error && entrada && statusLista !== 'finalizado') {
        toast.error('Finalize a entrada (dar entrada no estoque) antes de emitir a ' + (modo === 'devolucao' ? 'devolução.' : 'contra-nota.'));
        return;
      }
      if (error || !entrada) {
        toast.error('Erro ao carregar dados da entrada: ' + (error?.message || 'não encontrada'));
        return;
      }
      const e: any = entrada;
      const f: any = e.fornecedor || {};
      const cpfCnpj = (f.cpf_cnpj || '').replace(/\D/g, '');
      const isDevolucao = modo === 'devolucao';
      const linha: any = (entradas || []).find((x: any) => x.id === entradaId);
      if (linha && !isDevolucao && linha.devolucao_nota?.ativa) {
        toast.error('Já existe devolução válida para esta compra. Cancele-a antes de emitir contra-nota.');
        return;
      }
      if (linha && isDevolucao && linha.contra_nota?.ativa) {
        toast.error('Já existe contra-nota válida para esta compra. Cancele-a antes de emitir devolução.');
        return;
      }
      // Na devolução, usa apenas os itens/quantidades escolhidos no diálogo (recalcula valores proporcionalmente)
      const itensSrc: any[] = (e.itens || []).flatMap((it: any) => {
        if (!isDevolucao || !opcoes) return [it];
        const escolha = opcoes.itens.find((x) => x.id === it.id);
        if (!escolha) return [];
        const qOrig = Number(it.quantidade || 0);
        const fator = qOrig > 0 ? Math.min(escolha.quantidade / qOrig, 1) : 1;
        const r = (v: any) => Math.round(Number(v || 0) * fator * 100) / 100;
        return [{
          ...it,
          quantidade: escolha.quantidade,
          valor_total: r(it.valor_total), valor_desconto: r(it.valor_desconto),
          base_icms: r(it.base_icms), valor_icms: r(it.valor_icms),
          base_pis: r(it.base_pis), valor_pis: r(it.valor_pis),
          base_cofins: r(it.base_cofins), valor_cofins: r(it.valor_cofins),
          base_ipi: r(it.base_ipi), valor_ipi: r(it.valor_ipi),
        }];
      });

      // Inscrição do produtor (destinatário da entrada) vira EMITENTE da nota gerada
      let emitenteId: string | null = null;
      let ufEmitente = '';
      if (e.inscricao_produtor_id) {
        const { data: insc } = await supabase
          .from('inscricoes_produtor')
          .select('emitente_id, uf')
          .eq('id', e.inscricao_produtor_id)
          .maybeSingle();
        emitenteId = (insc as any)?.emitente_id || null;
        ufEmitente = ((insc as any)?.uf || '').trim().toUpperCase();
      }
      const ufDestinatario = (f.uf || '').trim().toUpperCase();
      const interestadual = !!ufEmitente && !!ufDestinatario && ufEmitente !== ufDestinatario;

      let cfopHeaderCodigo = '';
      if (e.cfop_id) {
        const { data: cfopHeader } = await supabase
          .from('cfops')
          .select('codigo')
          .eq('id', e.cfop_id)
          .maybeSingle();
        cfopHeaderCodigo = isDevolucao
          ? toDevolucaoCfop((cfopHeader as any)?.codigo, interestadual)
          : toEntradaCfop((cfopHeader as any)?.codigo);
      }

      // Devolução de compra é SAÍDA (5.xxx / 6.xxx); contra-nota é ENTRADA (1.xxx / 2.xxx)
      const itemCfopsEntrada = itensSrc.map((it) => (isDevolucao
        ? toDevolucaoCfop(it.cfop || cfopHeaderCodigo, interestadual)
        : toEntradaCfop(it.cfop || cfopHeaderCodigo)));
      const cfopNotaCodigo = getMostUsedCfop(itemCfopsEntrada) || cfopHeaderCodigo;
      const tipoCfopEsperado = isDevolucao ? 'saida' : 'entrada';
      let cfopNota: any = null;
      if (cfopNotaCodigo) {
        const { data: cfopsTipo } = await supabase
          .from('cfops')
          .select('id, codigo, natureza_operacao')
          .eq('codigo', cfopNotaCodigo)
          .eq('tipo', tipoCfopEsperado)
          .limit(1);
        cfopNota = cfopsTipo?.[0] || null;

        if (!cfopNota) {
          const { data: cfopsFallback } = await supabase
            .from('cfops')
            .select('id, codigo, natureza_operacao')
            .eq('codigo', cfopNotaCodigo)
            .limit(1);
          cfopNota = cfopsFallback?.[0] || null;
        }
      }


      const totals = itensSrc.reduce((acc, it) => {
        acc.totalProdutos += Number(it.valor_total || 0);
        acc.totalIcms += Number(it.valor_icms || 0);
        acc.totalPis += Number(it.valor_pis || 0);
        acc.totalCofins += Number(it.valor_cofins || 0);
        acc.totalIpi += Number(it.valor_ipi || 0);
        return acc;
      }, { totalProdutos: 0, totalIcms: 0, totalPis: 0, totalCofins: 0, totalIpi: 0 });

      // Informações complementares automáticas da devolução
      let infoComplementar: string | null = null;
      if (isDevolucao) {
        const dataEmi = e.data_emissao ? String(e.data_emissao).slice(0, 10).split('-').reverse().join('/') : '';
        const partes = [
          `Devolução ${opcoes && opcoes.itens.length < (e.itens || []).length ? 'parcial' : 'referente'} da NF-e nº ${e.numero_nfe || ''}${e.serie ? ' série ' + e.serie : ''}${dataEmi ? ' de ' + dataEmi : ''}`,
          e.chave_acesso ? `Chave de acesso: ${String(e.chave_acesso).replace(/\D/g, '')}` : '',
          opcoes?.motivo ? `Motivo: ${opcoes.motivo}` : '',
          totals.totalIcms > 0 ? `ICMS devolvido: R$ ${totals.totalIcms.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : '',
          totals.totalIpi > 0 ? `IPI devolvido: R$ ${totals.totalIpi.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : '',
        ].filter(Boolean);
        infoComplementar = partes.join('. ') + '.';
      }
      const totalNota = totals.totalProdutos;

      // Evita rascunhos duplicados: se já existe rascunho do mesmo tipo para esta chave, abre ele
      const chaveRef = (e.chave_acesso || '').replace(/\D/g, '');
      if (chaveRef.length === 44) {
        const { data: refsExist } = await supabase
          .from('notas_fiscais_referenciadas')
          .select('nota_fiscal:notas_fiscais(id, status, natureza_operacao)')
          .eq('chave_nfe', chaveRef);
        const rascunho = (refsExist || []).map((r: any) => r.nota_fiscal).find((nf: any) => {
          const n = String(nf?.natureza_operacao || '').toLowerCase();
          const tipoNf = n.startsWith('contra-nota') ? 'contra' : n.startsWith('devolu') ? 'devolucao' : null;
          return nf?.status === 'rascunho' && tipoNf === modo;
        });
        if (rascunho) {
          toast.info(`Já existe um rascunho de ${isDevolucao ? 'devolução' : 'contra-nota'} para esta compra. Abrindo-o.`);
          setDevolucaoEntradaId(null);
          navigate(`/notas-fiscais/${rascunho.id}`);
          return;
        }
      }

      const notaInsert: any = {
        tenant_id: e.granja?.tenant_id || null,
        granja_id: e.granja_id || null,
        inscricao_produtor_id: e.inscricao_produtor_id || null,
        emitente_id: emitenteId,
        status: 'rascunho',
        // Devolução de compra = SAÍDA (1); contra-nota = ENTRADA (0)
        operacao: isDevolucao ? 1 : 0,
        finalidade: isDevolucao ? 4 : 1,

        cfop_id: cfopNota?.id || null,
        natureza_operacao: (isDevolucao
          ? 'Devolução de ' + (e.natureza_operacao || 'mercadoria')
          : 'Contra-nota de entrada - ' + (e.natureza_operacao || 'compra')
        ).slice(0, 60),
        data_emissao: new Date().toISOString().slice(0, 10),
        dest_tipo: cpfCnpj.length > 11 ? '1' : '0',
        dest_cpf_cnpj: cpfCnpj,
        dest_nome: f.nome || '',
        dest_ie: (f.inscricao_estadual || '').replace(/\D/g, ''),
        dest_email: f.email || '',
        dest_logradouro: f.logradouro || '',
        dest_numero: f.numero || '',
        dest_complemento: f.complemento || '',
        dest_bairro: f.bairro || '',
        dest_cidade: f.cidade || '',
        dest_uf: f.uf || '',
        dest_cep: (f.cep || '').replace(/\D/g, ''),
        total_produtos: totals.totalProdutos,
        total_nota: totalNota,
        total_icms: totals.totalIcms,
        total_pis: totals.totalPis,
        total_cofins: totals.totalCofins,
        valor_pagamento: totalNota,
        ...(infoComplementar ? { info_complementar: infoComplementar } : {}),
      };

      const { data: novaNota, error: errNota } = await supabase
        .from('notas_fiscais')
        .insert(notaInsert)
        .select()
        .single();
      if (errNota || !novaNota) {
        toast.error('Erro ao criar NF-e: ' + (errNota?.message || 'desconhecido'));
        return;
      }

      if (itensSrc.length > 0) {
        const itensInsert = itensSrc.map((it: any, idx: number) => ({
          nota_fiscal_id: novaNota.id,
          numero_item: idx + 1,
          produto_id: it.produto?.id || null,
          // Contra-nota/devolução espelha fielmente o item do XML de origem
          codigo: it.produto_xml_codigo || it.produto?.codigo || '',
          descricao: it.produto_xml_descricao || it.produto?.nome || '',
          ncm: it.produto_xml_ncm || it.produto?.ncm || '',
          cfop: itemCfopsEntrada[idx] || cfopNotaCodigo || '',
          unidade: it.unidade_medida || '',
          quantidade: Number(it.quantidade || 0),
          valor_unitario: Number(it.valor_unitario || 0),
          valor_total: Number(it.valor_total || 0),
          valor_desconto: Number(it.valor_desconto || 0),
          origem: 0,
          cst_icms: it.cst_icms || null, base_icms: Number(it.base_icms || 0), aliq_icms: Number(it.aliq_icms || 0), valor_icms: Number(it.valor_icms || 0),
          cst_pis: it.cst_pis || null, base_pis: Number(it.base_pis || 0), aliq_pis: Number(it.aliq_pis || 0), valor_pis: Number(it.valor_pis || 0),
          cst_cofins: it.cst_cofins || null, base_cofins: Number(it.base_cofins || 0), aliq_cofins: Number(it.aliq_cofins || 0), valor_cofins: Number(it.valor_cofins || 0),
          cst_ipi: it.cst_ipi || null, base_ipi: Number(it.base_ipi || 0), aliq_ipi: Number(it.aliq_ipi || 0), valor_ipi: Number(it.valor_ipi || 0),
          // Reforma Tributária: herda do cadastro do produto vinculado
          ...tributosReformaDoProduto(it.produto, Number(it.valor_total || 0) - Number(it.valor_desconto || 0)),
        }));
        const { error: errItens } = await supabase.from('notas_fiscais_itens').insert(itensInsert);
        if (errItens) {
          toast.error('NF-e criada, mas falhou ao gravar itens: ' + errItens.message);
        }
      }

      const chave = (e.chave_acesso || '').replace(/\D/g, '');
      if (chave.length === 44) {
        await supabase.from('notas_fiscais_referenciadas').insert({
          nota_fiscal_id: novaNota.id,
          tipo: 'nfe',
          chave_nfe: chave,
        });
      }

      setDevolucaoEntradaId(null);
      toast.success(`${isDevolucao ? 'Devolução' : 'Contra-nota'} gerada com sucesso!`);
      navigate(`/notas-fiscais/${novaNota.id}`);
    } catch (err: any) {
      toast.error('Erro: ' + (err?.message || String(err)));
    } finally {
      setGerandoContraNota(false);
    }
  };




  const safraOptions = (safras || []).map((s: any) => ({
    value: s.id,
    label: s.nome,
  }));

  const inscricaoOptions = (inscricoes || []).map((i: any) => ({
    value: i.id,
    label: labelInscricao(i) || `${i.nome || ''} (IE: ${i.inscricao_estadual || '-'})`.trim(),
    sublabel: i.granjas?.razao_social || '',
  }));

  const filtered = (entradas || []).filter((e: any) => {
    if (!busca) return true;
    const term = busca.toLowerCase();
    return (
      e.numero_nfe?.toLowerCase().includes(term) ||
      e.fornecedor?.nome?.toLowerCase().includes(term) ||
      e.chave_acesso?.toLowerCase().includes(term)
    );
  });

  return (
    <AppLayout>
      <div className="space-y-6">
        <PageHeader title="Entradas NF-e" description="Entrada de produtos no estoque via Notas Fiscais de compra"
          actions={
            <div className="flex gap-2">
              <Button data-tour="acao-principal" variant="outline" onClick={() => setMdeOpen(true)}>
                <Globe className="h-4 w-4 mr-2" /> Buscar no SEFAZ
              </Button>
              <Button variant="outline" onClick={() => setXmlOpen(true)}>
                <Upload className="h-4 w-4 mr-2" /> Importar XML
              </Button>
              <Button onClick={() => { setEditId(null); setFormOpen(true); }}>
                <Plus className="h-4 w-4 mr-2" /> Entrada Manual
              </Button>
            </div>
          }
        />

        {formOpen ? (
          <EntradaNfeFormDialog open={formOpen} onOpenChange={setFormOpen} entradaId={editId} />
        ) : (
          <>
        <div className="flex flex-wrap gap-4 items-end">
          <div className="w-48">
            <label className="text-sm font-medium mb-1 block">Granja</label>
            <Select isSearchable value={granjaId} onValueChange={setGranjaId}>
              <SelectTrigger><SelectValue placeholder="Todas" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                {granjas?.map((g: any) => (
                  <SelectItem key={g.id} value={g.id}>{g.razao_social}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="w-56">
            <label className="text-sm font-medium mb-1 block">Safra</label>
            <ComboboxFilter
              value={safraId === 'all' ? '' : safraId}
              onValueChange={(v) => setSafraId(v || 'all')}
              options={safraOptions}
              placeholder="Todas"
              searchPlaceholder="Buscar safra..."
              allLabel="Todas"
            />
          </div>
          <div className="w-72">
            <label className="text-sm font-medium mb-1 block">IE do Produtor</label>
            <ComboboxFilter
              value={inscricaoId === 'all' ? '' : inscricaoId}
              onValueChange={(v) => setInscricaoId(v || 'all')}
              options={inscricaoOptions}
              placeholder="Todas"
              searchPlaceholder="Buscar inscrição..."
              allLabel="Todas"
            />
          </div>
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar por número, fornecedor ou chave..." value={busca} onChange={(e) => setBusca(e.target.value)} className="pl-10" />
          </div>
        </div>

        <div className="rounded-lg border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="whitespace-nowrap">Nº NF-e</TableHead>
                <TableHead className="whitespace-nowrap">Série</TableHead>
                <TableHead className="whitespace-nowrap">Fornecedor</TableHead>
                <TableHead className="whitespace-nowrap">Safra</TableHead>
                <TableHead className="whitespace-nowrap">IE Produtor</TableHead>
                <TableHead className="whitespace-nowrap">Data Emissão</TableHead>
                <TableHead className="whitespace-nowrap">Data Entrada</TableHead>
                <TableHead className="whitespace-nowrap text-right">Valor Total</TableHead>
                <TableHead className="whitespace-nowrap">Modo</TableHead>
                <TableHead className="whitespace-nowrap">Status</TableHead>
                <TableHead className="text-right whitespace-nowrap">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={11} className="text-center py-8">Carregando...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={11} className="text-center py-8 text-muted-foreground">Nenhuma entrada encontrada</TableCell></TableRow>
              ) : (
                filtered.map((e: any) => (
                  <TableRow key={e.id}>
                    <TableCell className="font-medium">{e.numero_nfe || '-'}</TableCell>
                    <TableCell>{e.serie || '-'}</TableCell>
                    <TableCell>{e.fornecedor?.nome || '-'}</TableCell>
                    <TableCell>{e.safra?.nome || '-'}</TableCell>
                    <TableCell>{e.inscricao?.inscricao_estadual ? `IE ${e.inscricao.inscricao_estadual}` : (e.inscricao?.nome || '-')}</TableCell>
                    <TableCell>{e.data_emissao ? new Date(e.data_emissao + 'T00:00:00').toLocaleDateString('pt-BR') : '-'}</TableCell>
                    <TableCell>{e.data_entrada ? new Date(e.data_entrada + 'T00:00:00').toLocaleDateString('pt-BR') : '-'}</TableCell>
                    <TableCell className="text-right">{formatNumber(e.valor_total || 0)}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{e.modo_entrada === 'xml' ? 'XML' : 'Manual'}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariants[e.status] || 'secondary'}>{statusLabels[e.status] || e.status}</Badge>
                      {e.contra_nota && (
                        <button
                          type="button"
                          onClick={() => navigate(`/notas-fiscais/${e.contra_nota.id}`)}
                          className={`ml-1 inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium ${
                            e.contra_nota.ativa
                              ? 'border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'border border-muted bg-muted text-muted-foreground line-through hover:bg-muted/80'
                          }`}
                          title={e.contra_nota.ativa ? 'Ver contra-nota emitida' : 'Contra-nota cancelada — ver histórico'}
                        >
                          CN nº {e.contra_nota.numero}{e.contra_nota.ativa ? '' : ' (Canc.)'}
                        </button>
                      )}
                      {e.devolucao_nota && (
                        <button
                          type="button"
                          onClick={() => navigate(`/notas-fiscais/${e.devolucao_nota.id}`)}
                          className={`ml-1 inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium ${
                            e.devolucao_nota.ativa
                              ? 'border border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100'
                              : 'border border-muted bg-muted text-muted-foreground line-through hover:bg-muted/80'
                          }`}
                          title={e.devolucao_nota.ativa ? 'Ver devolução emitida' : 'Devolução cancelada — ver histórico'}
                        >
                          Dev nº {e.devolucao_nota.numero}{e.devolucao_nota.ativa ? '' : ' (Canc.)'}
                        </button>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        <Button size="icon" variant="ghost" onClick={() => { setEditId(e.id); setFormOpen(true); }}>
                          <Eye className="h-4 w-4" />
                        </Button>
                        {e.status !== 'finalizado' && (
                          <>
                            <Button size="icon" variant="ghost" onClick={() => finalizarMutation.mutate(e.id)} title="Finalizar e dar entrada no estoque">
                              <CheckCircle className="h-4 w-4 text-success" />
                            </Button>
                            <Button size="icon" variant="ghost" onClick={() => setDeleteId(e.id)} title="Excluir">
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </>
                        )}
                        {e.status === 'finalizado' && (
                          <Button size="icon" variant="ghost" disabled={estornarMutation.isPending} onClick={() => setEstornarId(e.id)} title="Estornar e reabrir entrada">
                            <Undo2 className="h-4 w-4 text-amber-600" />
                          </Button>
                        )}
                        {(() => {
                          const cnAtiva = !!e.contra_nota?.ativa;
                          const devAtiva = !!e.devolucao_nota?.ativa;
                          const semEstoque = e.status !== 'finalizado';
                          const estado = { finalizada: !semEstoque, contraNotaAtiva: cnAtiva, devolucaoAtiva: devAtiva, devolucaoCompleta: !!e.devolucao_completa };
                          const cnLiberada = podeEmitirContraNota(estado);
                          const devLiberada = podeEmitirDevolucao(estado);
                          const msgEstoque = 'Bloqueado: finalize a entrada no estoque antes de emitir';
                          return (
                            <>
                              <Button
                                size="icon"
                                variant="ghost"
                                disabled={gerandoContraNota || !cnLiberada}
                                onClick={() => handleGerarContraNota(e.id, 'contra')}
                                title={semEstoque && !cnAtiva ? `${msgEstoque} a contra-nota` : devAtiva && !cnAtiva
                                  ? `Bloqueado: já existe devolução (NF-e nº ${e.devolucao_nota.numero}) para esta compra. Cancele a devolução para emitir contra-nota.`
                                  : cnAtiva
                                  ? `Contra-nota já emitida (NF-e nº ${e.contra_nota.numero}) — clique no selo para abrir`
                                  : e.contra_nota
                                    ? `Contra-nota anterior nº ${e.contra_nota.numero} foi cancelada. Clique para emitir nova contra-nota.`
                                    : 'Emitir Contra-nota de entrada (NF-e do produtor para compra de máquinas/equipamentos)'}
                              >
                                <FileInput className={`h-4 w-4 ${!cnLiberada ? 'text-muted-foreground' : 'text-emerald-600'}`} />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                disabled={gerandoContraNota || !devLiberada}
                                onClick={() => setDevolucaoEntradaId(e.id)}
                                title={semEstoque ? `${msgEstoque} a devolução` : cnAtiva
                                  ? `Bloqueado: já existe contra-nota (NF-e nº ${e.contra_nota.numero}) para esta compra. Cancele a contra-nota para emitir devolução.`
                                  : e.devolucao_completa
                                  ? `Todos os itens já foram devolvidos (última NF-e nº ${e.devolucao_nota?.numero})`
                                  : devAtiva
                                  ? `Devolução parcial emitida (NF-e nº ${e.devolucao_nota.numero}). Clique para devolver o restante.`
                                  : e.devolucao_nota
                                    ? `Devolução anterior nº ${e.devolucao_nota.numero} foi cancelada. Clique para emitir nova devolução.`
                                    : 'Emitir NF-e de Devolução de compra'}
                              >
                                <FileOutput className={`h-4 w-4 ${!devLiberada ? 'text-muted-foreground' : 'text-blue-600'}`} />
                              </Button>
                            </>
                          );
                        })()}



                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
          </>
        )}
      </div>




      <ImportarXmlDialog open={xmlOpen} onOpenChange={setXmlOpen} />
      <MdeDialog open={mdeOpen} onOpenChange={setMdeOpen} />
      <DevolucaoCompraDialog
        entradaId={devolucaoEntradaId}
        onOpenChange={(o) => { if (!o) setDevolucaoEntradaId(null); }}
        onConfirm={(id, op) => handleGerarContraNota(id, 'devolucao', op)}
        gerando={gerandoContraNota}
      />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir entrada?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (deleteId) { deleteMutation.mutate(deleteId); setDeleteId(null); } }}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!estornarId} onOpenChange={() => setEstornarId(null)}>
        <AlertDialogContent className="max-w-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>
              Estornar entrada {entradaEstorno?.numero_nfe ? `Nº ${entradaEstorno.numero_nfe}` : ''}?
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p>
                  O estoque dos itens abaixo será revertido, a entrada voltará para "Pendente" e as contas a pagar sem baixas serão removidas. Contas já pagas serão mantidas.
                </p>
                {(() => {
                  const itens = (entradaEstorno as any)?.itens?.filter((i: any) => i.produto_id && i.vinculado) || [];
                  if (!entradaEstorno) return <p className="text-sm text-muted-foreground">Carregando itens...</p>;
                  if (itens.length === 0) return <p className="text-sm text-amber-600">Nenhum item vinculado a produto será revertido.</p>;
                  return (
                    <div className="rounded-md border max-h-64 overflow-y-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Produto</TableHead>
                            <TableHead className="text-right">Qtd. a reverter</TableHead>
                            <TableHead>Lote</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {itens.map((it: any) => (
                            <TableRow key={it.id}>
                              <TableCell>{it.produto?.nome || it.descricao || '-'}</TableCell>
                              <TableCell className="text-right">
                                {formatNumber(Number(it.quantidade_conferida ?? it.quantidade ?? 0))}
                              </TableCell>
                              <TableCell>{it.lote || '-'}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  );
                })()}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={!entradaEstorno || estornarMutation.isPending}
              onClick={() => { if (estornarId) { estornarMutation.mutate(estornarId); setEstornarId(null); } }}
            >
              Confirmar Estorno
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </AppLayout>
  );
}
