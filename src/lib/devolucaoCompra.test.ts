import { describe, it, expect } from 'vitest';
import { calcularSaldosDevolucao, devolucaoCompleta, podeEmitirContraNota, podeEmitirDevolucao } from './devolucaoCompra';

const itens = [
  { id: 'a', codigo: '10', descricao: 'Fungicida X', quantidade: 100 },
  { id: 'b', codigo: '20', descricao: 'Herbicida Y', quantidade: 50 },
];
const base = { finalizada: true, contraNotaAtiva: false, devolucaoAtiva: false, devolucaoCompleta: false };

describe('devolução parcial', () => {
  it('desconta o que já foi devolvido e mantém saldo do restante', () => {
    const s = calcularSaldosDevolucao(itens, [{ codigo: '10', descricao: 'fungicida  x', quantidade: 40 }]);
    expect(s.a).toEqual({ devolvido: 40, saldo: 60 });
    expect(s.b).toEqual({ devolvido: 0, saldo: 50 });
    expect(devolucaoCompleta(s)).toBe(false);
  });
  it('soma várias devoluções e marca como completa quando zera tudo', () => {
    const s = calcularSaldosDevolucao(itens, [
      { codigo: '10', descricao: 'Fungicida X', quantidade: 60 },
      { codigo: '10', descricao: 'Fungicida X', quantidade: 40 },
      { codigo: '20', descricao: 'Herbicida Y', quantidade: 50 },
    ]);
    expect(devolucaoCompleta(s)).toBe(true);
  });
  it('permite nova devolução enquanto houver saldo', () => {
    expect(podeEmitirDevolucao({ ...base, devolucaoAtiva: true })).toBe(true);
    expect(podeEmitirDevolucao({ ...base, devolucaoAtiva: true, devolucaoCompleta: true })).toBe(false);
  });
});

describe('contra-nota x devolução', () => {
  it('devolução válida bloqueia contra-nota', () => {
    expect(podeEmitirContraNota({ ...base, devolucaoAtiva: true })).toBe(false);
  });
  it('contra-nota válida bloqueia devolução', () => {
    expect(podeEmitirDevolucao({ ...base, contraNotaAtiva: true })).toBe(false);
  });
  it('sem entrada no estoque nenhuma das duas é liberada', () => {
    expect(podeEmitirContraNota({ ...base, finalizada: false })).toBe(false);
    expect(podeEmitirDevolucao({ ...base, finalizada: false })).toBe(false);
  });
});
