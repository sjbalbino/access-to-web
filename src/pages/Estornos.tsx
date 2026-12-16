import { useMemo, useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { TablePagination } from '@/components/ui/table-pagination';
import { RotateCcw, Undo2, Search, ArrowDownCircle, ArrowUpCircle } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';
import { useGranjas } from '@/hooks/useGranjas';
import { usePaginacao } from '@/hooks/usePaginacao';
import { confirmarExclusao } from '@/components/ui/confirm-dialog-provider';
import { EstornoDialog } from '@/components/contas/EstornoDialog';
import {
  totalDaBaixa,
  useBaixasEstorno,
  useReverterEstorno,
  type BaixaEstorno,
  type TipoEstorno,
} from '@/hooks/useEstornos';
import { cn } from '@/lib/utils';

const formatBR = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const dataBR = (d: string | null | undefined) => {
  if (!d) return '-';
  try {
    return format(parseISO(d), 'dd/MM/yyyy');
  } catch {
    return d;
  }
};

export default function Estornos() {
  const { canEdit, user, profile } = useAuth();
  const { data: granjas } = useGranjas();
  const reverter = useReverterEstorno();

  const [tipo, setTipo] = useState<TipoEstorno>('pagar');
  const [granjaId, setGranjaId] = useState<string | undefined>();
  const [dataDe, setDataDe] = useState('');
  const [dataAte, setDataAte] = useState('');
  const [situacao, setSituacao] = useState<'todas' | 'ativas' | 'estornadas'>('todas');
  const [busca, setBusca] = useState('');

  const [openEstorno, setOpenEstorno] = useState(false);
  const [baixaSelecionada, setBaixaSelecionada] = useState<BaixaEstorno | null>(null);

  const { data: baixas, isLoading } = useBaixasEstorno({
    tipo,
    granjaId,
    dataDe: dataDe || undefined,
    dataAte: dataAte || undefined,
    situacao,
  });

  const filtradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return baixas || [];
    return (baixas || []).filter((b) => {
      const pessoa = b.conta?.fornecedor?.nome || b.conta?.cliente?.nome || '';
      const alvo = [
        pessoa,
        b.conta?.documento || '',
        b.conta?.parcela || '',
        b.documento || '',
        b.forma_pagamento || '',
        b.estorno_motivo || '',
      ]
        .join(' ')
        .toLowerCase();
      return alvo.includes(termo);
    });
  }, [baixas, busca]);

  const totais = useMemo(() => {
    let ativo = 0;
    let estornado = 0;
    let qtdEstornadas = 0;
    filtradas.forEach((b) => {
      const v = totalDaBaixa(b);
      if (b.estornada) {
        estornado += v;
        qtdEstornadas += 1;
      } else {
        ativo += v;
      }
    });
    return { ativo, estornado, qtdEstornadas, qtd: filtradas.length };
  }, [filtradas]);

  const paginacao = usePaginacao(filtradas, 20);

  const abrirEstorno = (b: BaixaEstorno) => {
    setBaixaSelecionada(b);
    setOpenEstorno(true);
  };

  const handleReverter = async (b: BaixaEstorno) => {
    const ok = await confirmarExclusao({
      title: 'Reverter estorno',
      description:
        'A baixa voltará a valer e o título será recalculado. Deseja continuar?',
      confirmText: 'Reverter',
    });
    if (!ok) return;
    await reverter.mutateAsync({
      tipo,
      baixa: b,
      usuarioId: user?.id ?? null,
      usuarioNome: profile?.nome || user?.email || null,
    });
  };

  const rotuloPessoa = tipo === 'pagar' ? 'Fornecedor' : 'Cliente';

  return (
    <AppLayout>
      <PageHeader
        title="Estornos"
        description="Estorno de pagamentos e recebimentos com histórico e recálculo automático dos títulos"
        icon={<RotateCcw className="h-6 w-6" />}
        iconColor="bg-amber-100 text-amber-700"
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <Card>
          <CardContent className="pt-4">
            <div className="text-xs text-muted-foreground">Baixas no filtro</div>
            <div className="text-lg font-bold">{totais.qtd}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-xs text-muted-foreground">
              {tipo === 'pagar' ? 'Pago (válido)' : 'Recebido (válido)'}
            </div>
            <div className="text-lg font-bold text-emerald-600">{formatBR(totais.ativo)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-xs text-muted-foreground">Total estornado</div>
            <div className="text-lg font-bold text-amber-600">{formatBR(totais.estornado)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-xs text-muted-foreground">Baixas estornadas</div>
            <div className="text-lg font-bold text-rose-600">{totais.qtdEstornadas}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={tipo} onValueChange={(v) => setTipo(v as TipoEstorno)} className="mb-3">
        <TabsList>
          <TabsTrigger value="pagar" className="gap-2">
            <ArrowUpCircle className="h-4 w-4" /> Pagamentos (Contas a Pagar)
          </TabsTrigger>
          <TabsTrigger value="receber" className="gap-2">
            <ArrowDownCircle className="h-4 w-4" /> Recebimentos (Contas a Receber)
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <Card className="mb-4">
        <CardContent className="pt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 items-end">
          <div>
            <Label>Granja</Label>
            <Select isSearchable value={granjaId ?? 'all'} onValueChange={(v) => setGranjaId(v === 'all' ? undefined : v)}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Todas" /></SelectTrigger>
              <SelectContent className="max-w-[90vw]">
                <SelectItem value="all">Todas</SelectItem>
                {granjas?.map((g) => (
                  <SelectItem key={g.id} value={g.id} className="whitespace-normal break-words">
                    {g.razao_social}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Situação</Label>
            <Select value={situacao} onValueChange={(v) => setSituacao(v as typeof situacao)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas</SelectItem>
                <SelectItem value="ativas">Somente válidas</SelectItem>
                <SelectItem value="estornadas">Somente estornadas</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Data de</Label>
            <Input type="date" value={dataDe} onChange={(e) => setDataDe(e.target.value)} />
          </div>
          <div>
            <Label>Data até</Label>
            <Input type="date" value={dataAte} onChange={(e) => setDataAte(e.target.value)} />
          </div>
          <div>
            <Label>Buscar</Label>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                className="pl-8"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Documento, pessoa, motivo..."
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4">
          <p className="mb-3 text-xs text-muted-foreground">
            O estorno <strong>não exclui</strong> a baixa: ela fica registrada como estornada, com motivo, data e
            usuário. O título é recalculado na hora e volta para <strong>aberto</strong> (ou parcial, se houver outras
            baixas). Use <strong>Reverter</strong> para desfazer um estorno.
          </p>

          {isLoading ? (
            <Skeleton className="h-40" />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[100px]">Data baixa</TableHead>
                    <TableHead className="min-w-[160px]">{rotuloPessoa}</TableHead>
                    <TableHead className="min-w-[120px]">Doc./Parc.</TableHead>
                    <TableHead className="min-w-[110px]">Forma</TableHead>
                    <TableHead className="text-right min-w-[110px]">Valor</TableHead>
                    <TableHead className="text-right min-w-[100px]">Juros/Multa</TableHead>
                    <TableHead className="text-right min-w-[110px]">Total</TableHead>
                    <TableHead className="min-w-[110px]">Situação</TableHead>
                    <TableHead className="min-w-[200px]">Motivo do estorno</TableHead>
                    <TableHead className="text-right min-w-[150px]">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginacao.dadosPaginados.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={10} className="text-center py-6 text-muted-foreground">
                        Nenhuma baixa encontrada com os filtros atuais.
                      </TableCell>
                    </TableRow>
                  )}
                  {paginacao.dadosPaginados.map((b) => {
                    const pessoa = b.conta?.fornecedor?.nome || b.conta?.cliente?.nome || '-';
                    const total = totalDaBaixa(b);
                    return (
                      <TableRow key={b.id} className={cn(b.estornada && 'bg-amber-50/60')}>
                        <TableCell>{dataBR(b.data_pagamento)}</TableCell>
                        <TableCell className="max-w-[200px] truncate">{pessoa}</TableCell>
                        <TableCell className="text-xs">
                          {b.conta?.documento || '-'}
                          {b.conta?.parcela ? ` (${b.conta.parcela})` : ''}
                        </TableCell>
                        <TableCell className="text-xs capitalize">{b.forma_pagamento || '-'}</TableCell>
                        <TableCell className="text-right">{formatBR(Number(b.valor_pago))}</TableCell>
                        <TableCell className="text-right text-xs text-muted-foreground">
                          {formatBR(Number(b.juros) + Number(b.multa))}
                          {Number(b.desconto) > 0 ? ` / -${formatBR(Number(b.desconto))}` : ''}
                        </TableCell>
                        <TableCell className="text-right font-semibold">{formatBR(total)}</TableCell>
                        <TableCell>
                          {b.estornada ? (
                            <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100">Estornada</Badge>
                          ) : (
                            <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Válida</Badge>
                          )}
                        </TableCell>
                        <TableCell className="max-w-[240px] text-xs">
                          {b.estornada ? (
                            <div className="space-y-0.5">
                              <div className="truncate" title={b.estorno_motivo || ''}>
                                {b.estorno_motivo || '-'}
                              </div>
                              <div className="text-muted-foreground">
                                {b.estorno_data ? format(new Date(b.estorno_data), 'dd/MM/yyyy HH:mm') : ''}
                                {b.estorno_usuario_nome ? ` · ${b.estorno_usuario_nome}` : ''}
                              </div>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-1">
                            {canEdit && !b.estornada && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="gap-1 border-amber-300 text-amber-700 hover:bg-amber-50"
                                onClick={() => abrirEstorno(b)}
                              >
                                <RotateCcw className="h-3.5 w-3.5" /> Estornar
                              </Button>
                            )}
                            {canEdit && b.estornada && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="gap-1"
                                disabled={reverter.isPending}
                                onClick={() => handleReverter(b)}
                              >
                                <Undo2 className="h-3.5 w-3.5" /> Reverter
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          {paginacao.totalPaginas > 1 && (
            <TablePagination
              paginaAtual={paginacao.paginaAtual}
              totalPaginas={paginacao.totalPaginas}
              totalRegistros={paginacao.totalRegistros}
              setPaginaAtual={paginacao.setPaginaAtual}
              gerarNumerosPaginas={paginacao.gerarNumerosPaginas}
            />
          )}
        </CardContent>
      </Card>

      <EstornoDialog
        open={openEstorno}
        onOpenChange={(v) => {
          setOpenEstorno(v);
          if (!v) setBaixaSelecionada(null);
        }}
        tipo={tipo}
        baixa={baixaSelecionada}
      />
    </AppLayout>
  );
}
