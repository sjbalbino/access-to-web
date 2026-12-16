/** Identifica compensações: quitam a obrigação, mas não movimentam dinheiro. */
export const CREDITO_FORNECEDOR = 'credito_fornecedor';

export function usaCreditoFornecedor(forma: string | null | undefined): boolean {
  return forma === CREDITO_FORNECEDOR;
}

interface DadosBaixa {
  forma_pagamento: string | null;
  conta_bancaria_id?: string | null;
  conta_bancaria: string | null;
  lancamento_financeiro_id?: string | null;
  juros: number;
  multa: number;
  desconto: number;
}

/**
 * Mantém o valor principal; não transforma crédito em desconto nem saída bancária.
 * Juros, multa e desconto são preservados em qualquer baixa em dinheiro
 * (inclusive nas parcelas vindas de entrada de NF-e), pois o usuário pode
 * precisar registrar acréscimos/abatimentos no momento do pagamento.
 * Somente a compensação "crédito no fornecedor" zera os ajustes.
 */
export function prepararBaixaPagar<T extends DadosBaixa>(dados: T, _vinculadaEntrada: boolean): T {
  const credito = usaCreditoFornecedor(dados.forma_pagamento);
  return {
    ...dados,
    ...(credito ? { juros: 0, multa: 0, desconto: 0 } : {}),
    ...(credito ? { conta_bancaria_id: null, conta_bancaria: null, lancamento_financeiro_id: null } : {}),
  };
}

export function validarValorBaixa(valor: number, saldo: number): boolean {
  return Number.isFinite(valor) && valor > 0 && Math.round(valor * 100) <= Math.round(saldo * 100);
}