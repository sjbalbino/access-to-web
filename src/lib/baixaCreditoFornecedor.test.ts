import { describe, expect, it } from 'vitest';
import { prepararBaixaPagar, usaCreditoFornecedor, validarValorBaixa } from './baixaCreditoFornecedor';

const dados = {
  forma_pagamento: 'credito_fornecedor', valor_pago: 60000,
  conta_bancaria_id: 'banco-padrao', conta_bancaria: 'Banco padrão',
  lancamento_financeiro_id: 'movimento', juros: 10, multa: 20, desconto: 30,
};

describe('Baixa de parcelas de entrada por crédito no fornecedor', () => {
  it('quita os R$ 60.000 da primeira parcela sem banco ou movimento financeiro', () => {
    const baixa = prepararBaixaPagar(dados, true);
    expect(baixa.valor_pago).toBe(60000);
    expect(baixa.conta_bancaria_id).toBeNull();
    expect(baixa.conta_bancaria).toBeNull();
    expect(baixa.lancamento_financeiro_id).toBeNull();
  });
  it('preserva juros, multa e desconto nas parcelas da entrada pagas em dinheiro', () => {
    expect(prepararBaixaPagar({ ...dados, forma_pagamento: 'pix' }, true)).toMatchObject({ juros: 10, multa: 20, desconto: 30 });
  });
  it('zera os ajustes quando a baixa é por crédito no fornecedor', () => {
    expect(prepararBaixaPagar(dados, false)).toMatchObject({ juros: 0, multa: 0, desconto: 0 });
  });
  it('distingue o crédito das formas com movimento de dinheiro', () => {
    expect(usaCreditoFornecedor('credito_fornecedor')).toBe(true);
    expect(usaCreditoFornecedor('pix')).toBe(false);
    expect(usaCreditoFornecedor(null)).toBe(false);
  });
  it('impede baixar valor acima do saldo de R$ 60.000', () => {
    expect(validarValorBaixa(60000, 60000)).toBe(true);
    expect(validarValorBaixa(60000.01, 60000)).toBe(false);
    expect(validarValorBaixa(NaN, 60000)).toBe(false);
  });
  it('preserva os ajustes de contas não vinculadas à entrada', () => {
    expect(prepararBaixaPagar({ ...dados, forma_pagamento: 'pix' }, false)).toMatchObject({ juros: 10, multa: 20, desconto: 30, conta_bancaria_id: 'banco-padrao' });
  });
});