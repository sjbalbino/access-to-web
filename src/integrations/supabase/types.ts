export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      analises_solo: {
        Row: {
          calcio: number | null
          controle_lavoura_id: string
          created_at: string
          data_coleta: string | null
          fosforo: number | null
          id: string
          laboratorio: string | null
          magnesio: number | null
          materia_organica: number | null
          observacoes: string | null
          ph: number | null
          potassio: number | null
          tenant_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          calcio?: number | null
          controle_lavoura_id: string
          created_at?: string
          data_coleta?: string | null
          fosforo?: number | null
          id?: string
          laboratorio?: string | null
          magnesio?: number | null
          materia_organica?: number | null
          observacoes?: string | null
          ph?: number | null
          potassio?: number | null
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          calcio?: number | null
          controle_lavoura_id?: string
          created_at?: string
          data_coleta?: string | null
          fosforo?: number | null
          id?: string
          laboratorio?: string | null
          magnesio?: number | null
          materia_organica?: number | null
          observacoes?: string | null
          ph?: number | null
          potassio?: number | null
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "analises_solo_controle_lavoura_id_fkey"
            columns: ["controle_lavoura_id"]
            isOneToOne: false
            referencedRelation: "controle_lavouras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "analises_solo_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      aplicacoes: {
        Row: {
          aplicador: string | null
          area_aplicada: number | null
          condicao_climatica: string | null
          controle_lavoura_id: string | null
          created_at: string
          data_aplicacao: string | null
          dose_ha: number | null
          equipamento: string | null
          id: string
          lavoura_id: string
          observacoes: string | null
          plantio_id: string | null
          produto_id: string | null
          quantidade_total: number | null
          safra_id: string | null
          tenant_id: string | null
          tipo: string
          unidade_medida_id: string | null
          updated_at: string
          valor_total: number | null
          valor_unitario: number | null
        }
        ComputedFields: never
        Insert: {
          aplicador?: string | null
          area_aplicada?: number | null
          condicao_climatica?: string | null
          controle_lavoura_id?: string | null
          created_at?: string
          data_aplicacao?: string | null
          dose_ha?: number | null
          equipamento?: string | null
          id?: string
          lavoura_id: string
          observacoes?: string | null
          plantio_id?: string | null
          produto_id?: string | null
          quantidade_total?: number | null
          safra_id?: string | null
          tenant_id?: string | null
          tipo: string
          unidade_medida_id?: string | null
          updated_at?: string
          valor_total?: number | null
          valor_unitario?: number | null
        }
        Update: {
          aplicador?: string | null
          area_aplicada?: number | null
          condicao_climatica?: string | null
          controle_lavoura_id?: string | null
          created_at?: string
          data_aplicacao?: string | null
          dose_ha?: number | null
          equipamento?: string | null
          id?: string
          lavoura_id?: string
          observacoes?: string | null
          plantio_id?: string | null
          produto_id?: string | null
          quantidade_total?: number | null
          safra_id?: string | null
          tenant_id?: string | null
          tipo?: string
          unidade_medida_id?: string | null
          updated_at?: string
          valor_total?: number | null
          valor_unitario?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "aplicacoes_controle_lavoura_id_fkey"
            columns: ["controle_lavoura_id"]
            isOneToOne: false
            referencedRelation: "controle_lavouras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aplicacoes_lavoura_id_fkey"
            columns: ["lavoura_id"]
            isOneToOne: false
            referencedRelation: "lavouras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aplicacoes_plantio_id_fkey"
            columns: ["plantio_id"]
            isOneToOne: false
            referencedRelation: "plantios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aplicacoes_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aplicacoes_safra_id_fkey"
            columns: ["safra_id"]
            isOneToOne: false
            referencedRelation: "safras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aplicacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aplicacoes_unidade_medida_id_fkey"
            columns: ["unidade_medida_id"]
            isOneToOne: false
            referencedRelation: "unidades_medida"
            referencedColumns: ["id"]
          },
        ]
      }
      avisos_superadmin: {
        Row: {
          created_at: string
          email: string | null
          empresa: string | null
          id: string
          lida: boolean
          lida_em: string | null
          mensagem: string | null
          nome: string | null
          origem: string | null
          referencia_id: string | null
          telefone: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          empresa?: string | null
          id?: string
          lida?: boolean
          lida_em?: string | null
          mensagem?: string | null
          nome?: string | null
          origem?: string | null
          referencia_id?: string | null
          telefone?: string | null
          tipo: string
        }
        Update: {
          created_at?: string
          email?: string | null
          empresa?: string | null
          id?: string
          lida?: boolean
          lida_em?: string | null
          mensagem?: string | null
          nome?: string | null
          origem?: string | null
          referencia_id?: string | null
          telefone?: string | null
          tipo?: string
        }
        Relationships: []
      }
      bancos: {
        Row: {
          ativo: boolean
          codigo: string
          created_at: string
          id: string
          nome: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          codigo: string
          created_at?: string
          id?: string
          nome: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          codigo?: string
          created_at?: string
          id?: string
          nome?: string
          updated_at?: string
        }
        Relationships: []
      }
      cfops: {
        Row: {
          aplicacao: string | null
          ativo: boolean | null
          codigo: string
          created_at: string
          cst_cbs_padrao: string | null
          cst_cofins_padrao: string | null
          cst_ibs_padrao: string | null
          cst_icms_padrao: string | null
          cst_ipi_padrao: string | null
          cst_is_padrao: string | null
          cst_pis_padrao: string | null
          descricao: string
          id: string
          incidencia_ibs_cbs: boolean | null
          incidencia_icms: boolean | null
          incidencia_pis_cofins: boolean | null
          natureza_operacao: string | null
          tipo: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aplicacao?: string | null
          ativo?: boolean | null
          codigo: string
          created_at?: string
          cst_cbs_padrao?: string | null
          cst_cofins_padrao?: string | null
          cst_ibs_padrao?: string | null
          cst_icms_padrao?: string | null
          cst_ipi_padrao?: string | null
          cst_is_padrao?: string | null
          cst_pis_padrao?: string | null
          descricao: string
          id?: string
          incidencia_ibs_cbs?: boolean | null
          incidencia_icms?: boolean | null
          incidencia_pis_cofins?: boolean | null
          natureza_operacao?: string | null
          tipo?: string | null
          updated_at?: string
        }
        Update: {
          aplicacao?: string | null
          ativo?: boolean | null
          codigo?: string
          created_at?: string
          cst_cbs_padrao?: string | null
          cst_cofins_padrao?: string | null
          cst_ibs_padrao?: string | null
          cst_icms_padrao?: string | null
          cst_ipi_padrao?: string | null
          cst_is_padrao?: string | null
          cst_pis_padrao?: string | null
          descricao?: string
          id?: string
          incidencia_ibs_cbs?: boolean | null
          incidencia_icms?: boolean | null
          incidencia_pis_cofins?: boolean | null
          natureza_operacao?: string | null
          tipo?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      chuvas: {
        Row: {
          controle_lavoura_id: string
          created_at: string
          data_chuva: string | null
          duracao_horas: number | null
          id: string
          observacoes: string | null
          quantidade_mm: number | null
          tenant_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          controle_lavoura_id: string
          created_at?: string
          data_chuva?: string | null
          duracao_horas?: number | null
          id?: string
          observacoes?: string | null
          quantidade_mm?: number | null
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          controle_lavoura_id?: string
          created_at?: string
          data_chuva?: string | null
          duracao_horas?: number | null
          id?: string
          observacoes?: string | null
          quantidade_mm?: number | null
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chuvas_controle_lavoura_id_fkey"
            columns: ["controle_lavoura_id"]
            isOneToOne: false
            referencedRelation: "controle_lavouras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chuvas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes_fornecedores: {
        Row: {
          ativo: boolean | null
          bairro: string | null
          celular: string | null
          cep: string | null
          cidade: string | null
          codigo: string | null
          complemento: string | null
          contato: string | null
          cpf_cnpj: string | null
          created_at: string
          email: string | null
          granja_id: string | null
          id: string
          inscricao_estadual: string | null
          logradouro: string | null
          nome: string
          nome_fantasia: string | null
          numero: string | null
          observacoes: string | null
          telefone: string | null
          tenant_id: string
          tipo: string
          tipo_pessoa: string | null
          uf: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          bairro?: string | null
          celular?: string | null
          cep?: string | null
          cidade?: string | null
          codigo?: string | null
          complemento?: string | null
          contato?: string | null
          cpf_cnpj?: string | null
          created_at?: string
          email?: string | null
          granja_id?: string | null
          id?: string
          inscricao_estadual?: string | null
          logradouro?: string | null
          nome: string
          nome_fantasia?: string | null
          numero?: string | null
          observacoes?: string | null
          telefone?: string | null
          tenant_id: string
          tipo?: string
          tipo_pessoa?: string | null
          uf?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean | null
          bairro?: string | null
          celular?: string | null
          cep?: string | null
          cidade?: string | null
          codigo?: string | null
          complemento?: string | null
          contato?: string | null
          cpf_cnpj?: string | null
          created_at?: string
          email?: string | null
          granja_id?: string | null
          id?: string
          inscricao_estadual?: string | null
          logradouro?: string | null
          nome?: string
          nome_fantasia?: string | null
          numero?: string | null
          observacoes?: string | null
          telefone?: string | null
          tenant_id?: string
          tipo?: string
          tipo_pessoa?: string | null
          uf?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clientes_fornecedores_empresa_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
        ]
      }
      colheitas: {
        Row: {
          area_colhida: number | null
          balanceiro: string | null
          codigo: string | null
          controle_lavoura_id: string | null
          created_at: string
          data_colheita: string | null
          hora_entrada: string | null
          hora_saida: string | null
          id: string
          impureza: number | null
          inscricao_produtor_id: string | null
          kg_avariados: number | null
          kg_desconto_total: number | null
          kg_impureza: number | null
          kg_outros: number | null
          kg_umidade: number | null
          local_entrega_terceiro_id: string | null
          motorista: string | null
          observacoes: string | null
          percentual_avariados: number | null
          percentual_desconto: number | null
          percentual_outros: number | null
          percentual_quebra: number | null
          peso_bruto: number | null
          peso_tara: number | null
          ph: number | null
          ph_corrigido: number | null
          ph_entrada: number | null
          placa_id: string | null
          producao_kg: number | null
          producao_liquida_kg: number | null
          produtividade_sacas_ha: number | null
          romaneio: number | null
          safra_id: string | null
          silo_id: string | null
          tipo_colheita: string | null
          total_sacos: number | null
          umidade: number | null
          updated_at: string
          valor_unitario: number | null
          variedade_id: string | null
        }
        ComputedFields: never
        Insert: {
          area_colhida?: number | null
          balanceiro?: string | null
          codigo?: string | null
          controle_lavoura_id?: string | null
          created_at?: string
          data_colheita?: string | null
          hora_entrada?: string | null
          hora_saida?: string | null
          id?: string
          impureza?: number | null
          inscricao_produtor_id?: string | null
          kg_avariados?: number | null
          kg_desconto_total?: number | null
          kg_impureza?: number | null
          kg_outros?: number | null
          kg_umidade?: number | null
          local_entrega_terceiro_id?: string | null
          motorista?: string | null
          observacoes?: string | null
          percentual_avariados?: number | null
          percentual_desconto?: number | null
          percentual_outros?: number | null
          percentual_quebra?: number | null
          peso_bruto?: number | null
          peso_tara?: number | null
          ph?: number | null
          ph_corrigido?: number | null
          ph_entrada?: number | null
          placa_id?: string | null
          producao_kg?: number | null
          producao_liquida_kg?: number | null
          produtividade_sacas_ha?: number | null
          romaneio?: number | null
          safra_id?: string | null
          silo_id?: string | null
          tipo_colheita?: string | null
          total_sacos?: number | null
          umidade?: number | null
          updated_at?: string
          valor_unitario?: number | null
          variedade_id?: string | null
        }
        Update: {
          area_colhida?: number | null
          balanceiro?: string | null
          codigo?: string | null
          controle_lavoura_id?: string | null
          created_at?: string
          data_colheita?: string | null
          hora_entrada?: string | null
          hora_saida?: string | null
          id?: string
          impureza?: number | null
          inscricao_produtor_id?: string | null
          kg_avariados?: number | null
          kg_desconto_total?: number | null
          kg_impureza?: number | null
          kg_outros?: number | null
          kg_umidade?: number | null
          local_entrega_terceiro_id?: string | null
          motorista?: string | null
          observacoes?: string | null
          percentual_avariados?: number | null
          percentual_desconto?: number | null
          percentual_outros?: number | null
          percentual_quebra?: number | null
          peso_bruto?: number | null
          peso_tara?: number | null
          ph?: number | null
          ph_corrigido?: number | null
          ph_entrada?: number | null
          placa_id?: string | null
          producao_kg?: number | null
          producao_liquida_kg?: number | null
          produtividade_sacas_ha?: number | null
          romaneio?: number | null
          safra_id?: string | null
          silo_id?: string | null
          tipo_colheita?: string | null
          total_sacos?: number | null
          umidade?: number | null
          updated_at?: string
          valor_unitario?: number | null
          variedade_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "colheitas_controle_lavoura_id_fkey"
            columns: ["controle_lavoura_id"]
            isOneToOne: false
            referencedRelation: "controle_lavouras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "colheitas_inscricao_produtor_id_fkey"
            columns: ["inscricao_produtor_id"]
            isOneToOne: false
            referencedRelation: "inscricoes_produtor"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "colheitas_local_entrega_terceiro_id_fkey"
            columns: ["local_entrega_terceiro_id"]
            isOneToOne: false
            referencedRelation: "locais_entrega"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "colheitas_placa_id_fkey"
            columns: ["placa_id"]
            isOneToOne: false
            referencedRelation: "placas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "colheitas_safra_id_fkey"
            columns: ["safra_id"]
            isOneToOne: false
            referencedRelation: "safras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "colheitas_silo_id_fkey"
            columns: ["silo_id"]
            isOneToOne: false
            referencedRelation: "silos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "colheitas_variedade_id_fkey"
            columns: ["variedade_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      compras_cereais: {
        Row: {
          codigo: number
          created_at: string | null
          data_compra: string
          devolucao_id: string | null
          granja_id: string
          id: string
          importado: boolean
          inscricao_comprador_id: string
          inscricao_vendedor_id: string
          local_entrega_id: string | null
          nota_fiscal_id: string | null
          observacao: string | null
          produto_id: string
          quantidade_kg: number
          safra_id: string
          silo_id: string | null
          status: string | null
          tipo_produto: string | null
          updated_at: string | null
          valor_total: number
          valor_unitario_kg: number
        }
        ComputedFields: never
        Insert: {
          codigo?: number
          created_at?: string | null
          data_compra?: string
          devolucao_id?: string | null
          granja_id: string
          id?: string
          importado?: boolean
          inscricao_comprador_id: string
          inscricao_vendedor_id: string
          local_entrega_id?: string | null
          nota_fiscal_id?: string | null
          observacao?: string | null
          produto_id: string
          quantidade_kg?: number
          safra_id: string
          silo_id?: string | null
          status?: string | null
          tipo_produto?: string | null
          updated_at?: string | null
          valor_total?: number
          valor_unitario_kg?: number
        }
        Update: {
          codigo?: number
          created_at?: string | null
          data_compra?: string
          devolucao_id?: string | null
          granja_id?: string
          id?: string
          importado?: boolean
          inscricao_comprador_id?: string
          inscricao_vendedor_id?: string
          local_entrega_id?: string | null
          nota_fiscal_id?: string | null
          observacao?: string | null
          produto_id?: string
          quantidade_kg?: number
          safra_id?: string
          silo_id?: string | null
          status?: string | null
          tipo_produto?: string | null
          updated_at?: string | null
          valor_total?: number
          valor_unitario_kg?: number
        }
        Relationships: [
          {
            foreignKeyName: "compras_cereais_devolucao_id_fkey"
            columns: ["devolucao_id"]
            isOneToOne: false
            referencedRelation: "devolucoes_deposito"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_cereais_granja_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_cereais_inscricao_comprador_id_fkey"
            columns: ["inscricao_comprador_id"]
            isOneToOne: false
            referencedRelation: "inscricoes_produtor"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_cereais_inscricao_vendedor_id_fkey"
            columns: ["inscricao_vendedor_id"]
            isOneToOne: false
            referencedRelation: "inscricoes_produtor"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_cereais_local_entrega_id_fkey"
            columns: ["local_entrega_id"]
            isOneToOne: false
            referencedRelation: "locais_entrega"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_cereais_nota_fiscal_id_fkey"
            columns: ["nota_fiscal_id"]
            isOneToOne: false
            referencedRelation: "notas_fiscais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_cereais_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_cereais_safra_id_fkey"
            columns: ["safra_id"]
            isOneToOne: false
            referencedRelation: "safras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_cereais_silo_id_fkey"
            columns: ["silo_id"]
            isOneToOne: false
            referencedRelation: "silos"
            referencedColumns: ["id"]
          },
        ]
      }
      compras_cereais_notas_referenciadas: {
        Row: {
          chave_nfe: string | null
          compra_id: string
          created_at: string | null
          id: string
          nfp_aamm: string | null
          nfp_cnpj: string | null
          nfp_cpf: string | null
          nfp_ie: string | null
          nfp_modelo: string | null
          nfp_numero: string | null
          nfp_serie: string | null
          nfp_uf: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          chave_nfe?: string | null
          compra_id: string
          created_at?: string | null
          id?: string
          nfp_aamm?: string | null
          nfp_cnpj?: string | null
          nfp_cpf?: string | null
          nfp_ie?: string | null
          nfp_modelo?: string | null
          nfp_numero?: string | null
          nfp_serie?: string | null
          nfp_uf?: string | null
          tipo: string
        }
        Update: {
          chave_nfe?: string | null
          compra_id?: string
          created_at?: string | null
          id?: string
          nfp_aamm?: string | null
          nfp_cnpj?: string | null
          nfp_cpf?: string | null
          nfp_ie?: string | null
          nfp_modelo?: string | null
          nfp_numero?: string | null
          nfp_serie?: string | null
          nfp_uf?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "compras_cereais_notas_referenciadas_compra_id_fkey"
            columns: ["compra_id"]
            isOneToOne: false
            referencedRelation: "compras_cereais"
            referencedColumns: ["id"]
          },
        ]
      }
      configuracoes_balanca: {
        Row: {
          caminho_hint: string
          created_at: string
          decimal: string
          id: string
          poll_ms: number
          regex: string | null
          tenant_id: string
          unidade: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          caminho_hint?: string
          created_at?: string
          decimal?: string
          id?: string
          poll_ms?: number
          regex?: string | null
          tenant_id: string
          unidade?: string
          updated_at?: string
        }
        Update: {
          caminho_hint?: string
          created_at?: string
          decimal?: string
          id?: string
          poll_ms?: number
          regex?: string | null
          tenant_id?: string
          unidade?: string
          updated_at?: string
        }
        Relationships: []
      }
      contas_bancarias: {
        Row: {
          agencia: string | null
          agencia_dv: string | null
          ativo: boolean
          banco_id: string | null
          codigo_legado: string | null
          conta: string | null
          conta_dv: string | null
          cpf_cnpj_titular: string | null
          created_at: string
          data_saldo_inicial: string | null
          granja_id: string | null
          id: string
          is_padrao_granja: boolean
          nome: string
          observacoes: string | null
          pix_chave: string | null
          pix_tipo: string | null
          saldo_inicial: number
          socio_produtor_id: string | null
          tenant_id: string
          tipo: string
          titular: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agencia?: string | null
          agencia_dv?: string | null
          ativo?: boolean
          banco_id?: string | null
          codigo_legado?: string | null
          conta?: string | null
          conta_dv?: string | null
          cpf_cnpj_titular?: string | null
          created_at?: string
          data_saldo_inicial?: string | null
          granja_id?: string | null
          id?: string
          is_padrao_granja?: boolean
          nome: string
          observacoes?: string | null
          pix_chave?: string | null
          pix_tipo?: string | null
          saldo_inicial?: number
          socio_produtor_id?: string | null
          tenant_id: string
          tipo?: string
          titular?: string | null
          updated_at?: string
        }
        Update: {
          agencia?: string | null
          agencia_dv?: string | null
          ativo?: boolean
          banco_id?: string | null
          codigo_legado?: string | null
          conta?: string | null
          conta_dv?: string | null
          cpf_cnpj_titular?: string | null
          created_at?: string
          data_saldo_inicial?: string | null
          granja_id?: string | null
          id?: string
          is_padrao_granja?: boolean
          nome?: string
          observacoes?: string | null
          pix_chave?: string | null
          pix_tipo?: string | null
          saldo_inicial?: number
          socio_produtor_id?: string | null
          tenant_id?: string
          tipo?: string
          titular?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contas_bancarias_banco_id_fkey"
            columns: ["banco_id"]
            isOneToOne: false
            referencedRelation: "bancos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_bancarias_granja_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_bancarias_socio_produtor_id_fkey"
            columns: ["socio_produtor_id"]
            isOneToOne: false
            referencedRelation: "produtores"
            referencedColumns: ["id"]
          },
        ]
      }
      contas_pagar: {
        Row: {
          codigo_legado: string | null
          compra_cereais_id: string | null
          created_at: string
          data_emissao: string
          data_vencimento: string
          desconto: number
          documento: string | null
          dre_conta_id: string | null
          entrada_nfe_id: string | null
          fornecedor_id: string | null
          granja_id: string
          id: string
          juros: number
          multa: number
          observacoes: string | null
          parcela: string | null
          produto_id: string | null
          rateio_modo: string
          safra_id: string | null
          socio_produtor_id: string | null
          status: string
          sub_centro_custo_id: string | null
          tenant_id: string | null
          updated_at: string
          valor_original: number
          valor_pago: number
        }
        ComputedFields: never
        Insert: {
          codigo_legado?: string | null
          compra_cereais_id?: string | null
          created_at?: string
          data_emissao?: string
          data_vencimento: string
          desconto?: number
          documento?: string | null
          dre_conta_id?: string | null
          entrada_nfe_id?: string | null
          fornecedor_id?: string | null
          granja_id: string
          id?: string
          juros?: number
          multa?: number
          observacoes?: string | null
          parcela?: string | null
          produto_id?: string | null
          rateio_modo?: string
          safra_id?: string | null
          socio_produtor_id?: string | null
          status?: string
          sub_centro_custo_id?: string | null
          tenant_id?: string | null
          updated_at?: string
          valor_original: number
          valor_pago?: number
        }
        Update: {
          codigo_legado?: string | null
          compra_cereais_id?: string | null
          created_at?: string
          data_emissao?: string
          data_vencimento?: string
          desconto?: number
          documento?: string | null
          dre_conta_id?: string | null
          entrada_nfe_id?: string | null
          fornecedor_id?: string | null
          granja_id?: string
          id?: string
          juros?: number
          multa?: number
          observacoes?: string | null
          parcela?: string | null
          produto_id?: string | null
          rateio_modo?: string
          safra_id?: string | null
          socio_produtor_id?: string | null
          status?: string
          sub_centro_custo_id?: string | null
          tenant_id?: string | null
          updated_at?: string
          valor_original?: number
          valor_pago?: number
        }
        Relationships: [
          {
            foreignKeyName: "contas_pagar_compra_cereais_id_fkey"
            columns: ["compra_cereais_id"]
            isOneToOne: false
            referencedRelation: "compras_cereais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_dre_conta_id_fkey"
            columns: ["dre_conta_id"]
            isOneToOne: false
            referencedRelation: "dre_contas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_entrada_nfe_id_fkey"
            columns: ["entrada_nfe_id"]
            isOneToOne: false
            referencedRelation: "entradas_nfe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "clientes_fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_granja_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_safra_id_fkey"
            columns: ["safra_id"]
            isOneToOne: false
            referencedRelation: "safras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_socio_produtor_id_fkey"
            columns: ["socio_produtor_id"]
            isOneToOne: false
            referencedRelation: "produtores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_sub_centro_custo_id_fkey"
            columns: ["sub_centro_custo_id"]
            isOneToOne: false
            referencedRelation: "sub_centros_custo"
            referencedColumns: ["id"]
          },
        ]
      }
      contas_pagar_baixas: {
        Row: {
          conciliado: boolean | null
          conta_bancaria: string | null
          conta_bancaria_id: string | null
          conta_id: string
          created_at: string
          data_pagamento: string
          desconto: number
          documento: string | null
          estornada: boolean
          estorno_data: string | null
          estorno_motivo: string | null
          estorno_usuario: string | null
          estorno_usuario_nome: string | null
          extrato_id: string | null
          forma_pagamento: string | null
          id: string
          juros: number
          lancamento_financeiro_id: string | null
          multa: number
          observacoes: string | null
          rateio_modo: string | null
          socio_produtor_id: string | null
          tenant_id: string | null
          updated_at: string
          valor_pago: number
        }
        ComputedFields: never
        Insert: {
          conciliado?: boolean | null
          conta_bancaria?: string | null
          conta_bancaria_id?: string | null
          conta_id: string
          created_at?: string
          data_pagamento?: string
          desconto?: number
          documento?: string | null
          estornada?: boolean
          estorno_data?: string | null
          estorno_motivo?: string | null
          estorno_usuario?: string | null
          estorno_usuario_nome?: string | null
          extrato_id?: string | null
          forma_pagamento?: string | null
          id?: string
          juros?: number
          lancamento_financeiro_id?: string | null
          multa?: number
          observacoes?: string | null
          rateio_modo?: string | null
          socio_produtor_id?: string | null
          tenant_id?: string | null
          updated_at?: string
          valor_pago: number
        }
        Update: {
          conciliado?: boolean | null
          conta_bancaria?: string | null
          conta_bancaria_id?: string | null
          conta_id?: string
          created_at?: string
          data_pagamento?: string
          desconto?: number
          documento?: string | null
          estornada?: boolean
          estorno_data?: string | null
          estorno_motivo?: string | null
          estorno_usuario?: string | null
          estorno_usuario_nome?: string | null
          extrato_id?: string | null
          forma_pagamento?: string | null
          id?: string
          juros?: number
          lancamento_financeiro_id?: string | null
          multa?: number
          observacoes?: string | null
          rateio_modo?: string | null
          socio_produtor_id?: string | null
          tenant_id?: string | null
          updated_at?: string
          valor_pago?: number
        }
        Relationships: [
          {
            foreignKeyName: "contas_pagar_baixas_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_baixas_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "contas_pagar"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_baixas_extrato_id_fkey"
            columns: ["extrato_id"]
            isOneToOne: false
            referencedRelation: "extratos_bancarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_baixas_lancamento_financeiro_id_fkey"
            columns: ["lancamento_financeiro_id"]
            isOneToOne: false
            referencedRelation: "lancamentos_financeiros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_baixas_socio_produtor_id_fkey"
            columns: ["socio_produtor_id"]
            isOneToOne: false
            referencedRelation: "produtores"
            referencedColumns: ["id"]
          },
        ]
      }
      contas_receber: {
        Row: {
          cliente_id: string | null
          codigo_legado: string | null
          contrato_venda_id: string | null
          created_at: string
          data_emissao: string
          data_vencimento: string
          desconto: number
          documento: string | null
          dre_conta_id: string | null
          granja_id: string
          id: string
          juros: number
          multa: number
          nota_fiscal_id: string | null
          observacoes: string | null
          parcela: string | null
          produto_id: string | null
          rateio_modo: string
          safra_id: string | null
          socio_produtor_id: string | null
          status: string
          sub_centro_custo_id: string | null
          tenant_id: string | null
          updated_at: string
          valor_original: number
          valor_pago: number
          valor_receita_ir: number | null
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          codigo_legado?: string | null
          contrato_venda_id?: string | null
          created_at?: string
          data_emissao?: string
          data_vencimento: string
          desconto?: number
          documento?: string | null
          dre_conta_id?: string | null
          granja_id: string
          id?: string
          juros?: number
          multa?: number
          nota_fiscal_id?: string | null
          observacoes?: string | null
          parcela?: string | null
          produto_id?: string | null
          rateio_modo?: string
          safra_id?: string | null
          socio_produtor_id?: string | null
          status?: string
          sub_centro_custo_id?: string | null
          tenant_id?: string | null
          updated_at?: string
          valor_original: number
          valor_pago?: number
          valor_receita_ir?: number | null
        }
        Update: {
          cliente_id?: string | null
          codigo_legado?: string | null
          contrato_venda_id?: string | null
          created_at?: string
          data_emissao?: string
          data_vencimento?: string
          desconto?: number
          documento?: string | null
          dre_conta_id?: string | null
          granja_id?: string
          id?: string
          juros?: number
          multa?: number
          nota_fiscal_id?: string | null
          observacoes?: string | null
          parcela?: string | null
          produto_id?: string | null
          rateio_modo?: string
          safra_id?: string | null
          socio_produtor_id?: string | null
          status?: string
          sub_centro_custo_id?: string | null
          tenant_id?: string | null
          updated_at?: string
          valor_original?: number
          valor_pago?: number
          valor_receita_ir?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "contas_receber_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes_fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_contrato_venda_id_fkey"
            columns: ["contrato_venda_id"]
            isOneToOne: false
            referencedRelation: "contratos_venda"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_dre_conta_id_fkey"
            columns: ["dre_conta_id"]
            isOneToOne: false
            referencedRelation: "dre_contas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_granja_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_nota_fiscal_id_fkey"
            columns: ["nota_fiscal_id"]
            isOneToOne: false
            referencedRelation: "notas_fiscais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_safra_id_fkey"
            columns: ["safra_id"]
            isOneToOne: false
            referencedRelation: "safras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_socio_produtor_id_fkey"
            columns: ["socio_produtor_id"]
            isOneToOne: false
            referencedRelation: "produtores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_sub_centro_custo_id_fkey"
            columns: ["sub_centro_custo_id"]
            isOneToOne: false
            referencedRelation: "sub_centros_custo"
            referencedColumns: ["id"]
          },
        ]
      }
      contas_receber_baixas: {
        Row: {
          conciliado: boolean | null
          conta_bancaria: string | null
          conta_bancaria_id: string | null
          conta_id: string
          created_at: string
          data_pagamento: string
          desconto: number
          documento: string | null
          estornada: boolean
          estorno_data: string | null
          estorno_motivo: string | null
          estorno_usuario: string | null
          estorno_usuario_nome: string | null
          extrato_id: string | null
          forma_pagamento: string | null
          id: string
          juros: number
          lancamento_financeiro_id: string | null
          multa: number
          numero_recibo: string | null
          observacoes: string | null
          rateio_modo: string | null
          socio_produtor_id: string | null
          tenant_id: string | null
          updated_at: string
          valor_pago: number
        }
        ComputedFields: never
        Insert: {
          conciliado?: boolean | null
          conta_bancaria?: string | null
          conta_bancaria_id?: string | null
          conta_id: string
          created_at?: string
          data_pagamento?: string
          desconto?: number
          documento?: string | null
          estornada?: boolean
          estorno_data?: string | null
          estorno_motivo?: string | null
          estorno_usuario?: string | null
          estorno_usuario_nome?: string | null
          extrato_id?: string | null
          forma_pagamento?: string | null
          id?: string
          juros?: number
          lancamento_financeiro_id?: string | null
          multa?: number
          numero_recibo?: string | null
          observacoes?: string | null
          rateio_modo?: string | null
          socio_produtor_id?: string | null
          tenant_id?: string | null
          updated_at?: string
          valor_pago: number
        }
        Update: {
          conciliado?: boolean | null
          conta_bancaria?: string | null
          conta_bancaria_id?: string | null
          conta_id?: string
          created_at?: string
          data_pagamento?: string
          desconto?: number
          documento?: string | null
          estornada?: boolean
          estorno_data?: string | null
          estorno_motivo?: string | null
          estorno_usuario?: string | null
          estorno_usuario_nome?: string | null
          extrato_id?: string | null
          forma_pagamento?: string | null
          id?: string
          juros?: number
          lancamento_financeiro_id?: string | null
          multa?: number
          numero_recibo?: string | null
          observacoes?: string | null
          rateio_modo?: string | null
          socio_produtor_id?: string | null
          tenant_id?: string | null
          updated_at?: string
          valor_pago?: number
        }
        Relationships: [
          {
            foreignKeyName: "contas_receber_baixas_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_baixas_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "contas_receber"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_baixas_extrato_id_fkey"
            columns: ["extrato_id"]
            isOneToOne: false
            referencedRelation: "extratos_bancarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_baixas_lancamento_financeiro_id_fkey"
            columns: ["lancamento_financeiro_id"]
            isOneToOne: false
            referencedRelation: "lancamentos_financeiros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_baixas_socio_produtor_id_fkey"
            columns: ["socio_produtor_id"]
            isOneToOne: false
            referencedRelation: "produtores"
            referencedColumns: ["id"]
          },
        ]
      }
      contratos_venda: {
        Row: {
          a_fixar: boolean | null
          comprador_id: string | null
          contra_nota_entrada_id: string | null
          corretor: string | null
          created_at: string
          data_contrato: string
          data_pagamento_comissao: string | null
          data_recebimento: string | null
          exportacao: boolean | null
          fechada: boolean | null
          granja_id: string | null
          id: string
          inscricao_produtor_id: string | null
          local_entrega_bairro: string | null
          local_entrega_cep: string | null
          local_entrega_cidade: string | null
          local_entrega_cnpj_cpf: string | null
          local_entrega_codigo_ibge: string | null
          local_entrega_complemento: string | null
          local_entrega_ie: string | null
          local_entrega_logradouro: string | null
          local_entrega_nome: string | null
          local_entrega_numero: string | null
          local_entrega_uf: string | null
          modalidade_frete: number | null
          nota_venda: string | null
          numero: string
          numero_contrato_comprador: string | null
          observacoes: string | null
          percentual_comissao: number | null
          preco_kg: number | null
          produto_id: string | null
          quantidade_kg: number | null
          quantidade_sacos: number | null
          remessa_deposito: boolean | null
          retorno_deposito: boolean | null
          safra_id: string | null
          tenant_id: string | null
          tipo_venda: string | null
          updated_at: string
          valor_comissao: number | null
          valor_contra_nota: number | null
          valor_total: number | null
          venda_entrega_futura: boolean | null
        }
        ComputedFields: never
        Insert: {
          a_fixar?: boolean | null
          comprador_id?: string | null
          contra_nota_entrada_id?: string | null
          corretor?: string | null
          created_at?: string
          data_contrato: string
          data_pagamento_comissao?: string | null
          data_recebimento?: string | null
          exportacao?: boolean | null
          fechada?: boolean | null
          granja_id?: string | null
          id?: string
          inscricao_produtor_id?: string | null
          local_entrega_bairro?: string | null
          local_entrega_cep?: string | null
          local_entrega_cidade?: string | null
          local_entrega_cnpj_cpf?: string | null
          local_entrega_codigo_ibge?: string | null
          local_entrega_complemento?: string | null
          local_entrega_ie?: string | null
          local_entrega_logradouro?: string | null
          local_entrega_nome?: string | null
          local_entrega_numero?: string | null
          local_entrega_uf?: string | null
          modalidade_frete?: number | null
          nota_venda?: string | null
          numero: string
          numero_contrato_comprador?: string | null
          observacoes?: string | null
          percentual_comissao?: number | null
          preco_kg?: number | null
          produto_id?: string | null
          quantidade_kg?: number | null
          quantidade_sacos?: number | null
          remessa_deposito?: boolean | null
          retorno_deposito?: boolean | null
          safra_id?: string | null
          tenant_id?: string | null
          tipo_venda?: string | null
          updated_at?: string
          valor_comissao?: number | null
          valor_contra_nota?: number | null
          valor_total?: number | null
          venda_entrega_futura?: boolean | null
        }
        Update: {
          a_fixar?: boolean | null
          comprador_id?: string | null
          contra_nota_entrada_id?: string | null
          corretor?: string | null
          created_at?: string
          data_contrato?: string
          data_pagamento_comissao?: string | null
          data_recebimento?: string | null
          exportacao?: boolean | null
          fechada?: boolean | null
          granja_id?: string | null
          id?: string
          inscricao_produtor_id?: string | null
          local_entrega_bairro?: string | null
          local_entrega_cep?: string | null
          local_entrega_cidade?: string | null
          local_entrega_cnpj_cpf?: string | null
          local_entrega_codigo_ibge?: string | null
          local_entrega_complemento?: string | null
          local_entrega_ie?: string | null
          local_entrega_logradouro?: string | null
          local_entrega_nome?: string | null
          local_entrega_numero?: string | null
          local_entrega_uf?: string | null
          modalidade_frete?: number | null
          nota_venda?: string | null
          numero?: string
          numero_contrato_comprador?: string | null
          observacoes?: string | null
          percentual_comissao?: number | null
          preco_kg?: number | null
          produto_id?: string | null
          quantidade_kg?: number | null
          quantidade_sacos?: number | null
          remessa_deposito?: boolean | null
          retorno_deposito?: boolean | null
          safra_id?: string | null
          tenant_id?: string | null
          tipo_venda?: string | null
          updated_at?: string
          valor_comissao?: number | null
          valor_contra_nota?: number | null
          valor_total?: number | null
          venda_entrega_futura?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "contratos_venda_comprador_id_fkey"
            columns: ["comprador_id"]
            isOneToOne: false
            referencedRelation: "clientes_fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_venda_contra_nota_entrada_id_fkey"
            columns: ["contra_nota_entrada_id"]
            isOneToOne: false
            referencedRelation: "entradas_nfe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_venda_granja_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_venda_inscricao_produtor_id_fkey"
            columns: ["inscricao_produtor_id"]
            isOneToOne: false
            referencedRelation: "inscricoes_produtor"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_venda_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_venda_safra_id_fkey"
            columns: ["safra_id"]
            isOneToOne: false
            referencedRelation: "safras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_venda_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      controle_conjuntos: {
        Row: {
          ativo: boolean
          created_at: string
          descricao: string | null
          id: string
          nome: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          nome: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          nome?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      controle_lavouras: {
        Row: {
          area_total: number | null
          cobertura_solo: string | null
          codigo: string | null
          created_at: string
          granja_id: string | null
          ha_plantado: number | null
          id: string
          lavoura_id: string
          safra_id: string
          tenant_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_total?: number | null
          cobertura_solo?: string | null
          codigo?: string | null
          created_at?: string
          granja_id?: string | null
          ha_plantado?: number | null
          id?: string
          lavoura_id: string
          safra_id: string
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          area_total?: number | null
          cobertura_solo?: string | null
          codigo?: string | null
          created_at?: string
          granja_id?: string | null
          ha_plantado?: number | null
          id?: string
          lavoura_id?: string
          safra_id?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "controle_lavouras_granja_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "controle_lavouras_lavoura_id_fkey"
            columns: ["lavoura_id"]
            isOneToOne: false
            referencedRelation: "lavouras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "controle_lavouras_safra_id_fkey"
            columns: ["safra_id"]
            isOneToOne: false
            referencedRelation: "safras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "controle_lavouras_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      controle_marcacoes: {
        Row: {
          conjunto_id: string
          created_at: string
          documento_id: string
          documento_tipo: string
          id: string
          observacao: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          conjunto_id: string
          created_at?: string
          documento_id: string
          documento_tipo: string
          id?: string
          observacao?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          conjunto_id?: string
          created_at?: string
          documento_id?: string
          documento_tipo?: string
          id?: string
          observacao?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "controle_marcacoes_conjunto_id_fkey"
            columns: ["conjunto_id"]
            isOneToOne: false
            referencedRelation: "controle_conjuntos"
            referencedColumns: ["id"]
          },
        ]
      }
      cotacoes_mercado: {
        Row: {
          categoria: string
          created_at: string
          data_referencia: string
          fonte: string
          fonte_url: string | null
          id: string
          nome: string
          regiao: string | null
          slug: string
          unidade: string
          updated_at: string
          valor: number
          variacao_percentual: number | null
        }
        ComputedFields: never
        Insert: {
          categoria?: string
          created_at?: string
          data_referencia: string
          fonte: string
          fonte_url?: string | null
          id?: string
          nome: string
          regiao?: string | null
          slug: string
          unidade: string
          updated_at?: string
          valor: number
          variacao_percentual?: number | null
        }
        Update: {
          categoria?: string
          created_at?: string
          data_referencia?: string
          fonte?: string
          fonte_url?: string | null
          id?: string
          nome?: string
          regiao?: string | null
          slug?: string
          unidade?: string
          updated_at?: string
          valor?: number
          variacao_percentual?: number | null
        }
        Relationships: []
      }
      cotacoes_status_coleta: {
        Row: {
          created_at: string
          detalhe: string | null
          fonte: string
          id: string
          itens_gravados: number
          sucesso: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detalhe?: string | null
          fonte: string
          id?: string
          itens_gravados?: number
          sucesso: boolean
        }
        Update: {
          created_at?: string
          detalhe?: string | null
          fonte?: string
          id?: string
          itens_gravados?: number
          sucesso?: boolean
        }
        Relationships: []
      }
      culturas: {
        Row: {
          ativa: boolean | null
          codigo: string | null
          created_at: string
          id: string
          informar_ph: boolean | null
          nome: string
          peso_saco_industria: number | null
          peso_saco_semente: number | null
          tenant_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean | null
          codigo?: string | null
          created_at?: string
          id?: string
          informar_ph?: boolean | null
          nome: string
          peso_saco_industria?: number | null
          peso_saco_semente?: number | null
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          ativa?: boolean | null
          codigo?: string | null
          created_at?: string
          id?: string
          informar_ph?: boolean | null
          nome?: string
          peso_saco_industria?: number | null
          peso_saco_semente?: number | null
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "culturas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      devolucoes_deposito: {
        Row: {
          codigo: number
          created_at: string | null
          data_devolucao: string
          granja_id: string
          id: string
          importado: boolean
          inscricao_emitente_id: string
          inscricao_produtor_id: string
          inscricao_recebe_taxa_id: string | null
          kg_taxa_armazenagem: number | null
          local_entrega_id: string | null
          nfe_referenciada: string | null
          nota_fiscal_id: string | null
          observacao: string | null
          produto_id: string
          quantidade_kg: number
          safra_id: string
          silo_id: string | null
          status: string | null
          taxa_armazenagem: number | null
          updated_at: string | null
          valor_total: number | null
          valor_unitario: number | null
        }
        ComputedFields: never
        Insert: {
          codigo?: number
          created_at?: string | null
          data_devolucao?: string
          granja_id: string
          id?: string
          importado?: boolean
          inscricao_emitente_id: string
          inscricao_produtor_id: string
          inscricao_recebe_taxa_id?: string | null
          kg_taxa_armazenagem?: number | null
          local_entrega_id?: string | null
          nfe_referenciada?: string | null
          nota_fiscal_id?: string | null
          observacao?: string | null
          produto_id: string
          quantidade_kg?: number
          safra_id: string
          silo_id?: string | null
          status?: string | null
          taxa_armazenagem?: number | null
          updated_at?: string | null
          valor_total?: number | null
          valor_unitario?: number | null
        }
        Update: {
          codigo?: number
          created_at?: string | null
          data_devolucao?: string
          granja_id?: string
          id?: string
          importado?: boolean
          inscricao_emitente_id?: string
          inscricao_produtor_id?: string
          inscricao_recebe_taxa_id?: string | null
          kg_taxa_armazenagem?: number | null
          local_entrega_id?: string | null
          nfe_referenciada?: string | null
          nota_fiscal_id?: string | null
          observacao?: string | null
          produto_id?: string
          quantidade_kg?: number
          safra_id?: string
          silo_id?: string | null
          status?: string | null
          taxa_armazenagem?: number | null
          updated_at?: string | null
          valor_total?: number | null
          valor_unitario?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "devolucoes_deposito_granja_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devolucoes_deposito_inscricao_emitente_id_fkey"
            columns: ["inscricao_emitente_id"]
            isOneToOne: false
            referencedRelation: "inscricoes_produtor"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devolucoes_deposito_inscricao_produtor_id_fkey"
            columns: ["inscricao_produtor_id"]
            isOneToOne: false
            referencedRelation: "inscricoes_produtor"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devolucoes_deposito_inscricao_recebe_taxa_id_fkey"
            columns: ["inscricao_recebe_taxa_id"]
            isOneToOne: false
            referencedRelation: "inscricoes_produtor"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devolucoes_deposito_local_entrega_id_fkey"
            columns: ["local_entrega_id"]
            isOneToOne: false
            referencedRelation: "locais_entrega"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devolucoes_deposito_nota_fiscal_id_fkey"
            columns: ["nota_fiscal_id"]
            isOneToOne: false
            referencedRelation: "notas_fiscais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devolucoes_deposito_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devolucoes_deposito_safra_id_fkey"
            columns: ["safra_id"]
            isOneToOne: false
            referencedRelation: "safras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devolucoes_deposito_silo_id_fkey"
            columns: ["silo_id"]
            isOneToOne: false
            referencedRelation: "silos"
            referencedColumns: ["id"]
          },
        ]
      }
      dfe_nfes_cache: {
        Row: {
          chave: string
          cnpj: string | null
          created_at: string
          data_emissao: string | null
          id: string
          inscricao_id: string
          manifestacao_destinatario: string | null
          nome: string | null
          numero: string | null
          raw: Json | null
          serie: string | null
          situacao: string | null
          tenant_id: string
          tipo_nfe: string | null
          updated_at: string
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          chave: string
          cnpj?: string | null
          created_at?: string
          data_emissao?: string | null
          id?: string
          inscricao_id: string
          manifestacao_destinatario?: string | null
          nome?: string | null
          numero?: string | null
          raw?: Json | null
          serie?: string | null
          situacao?: string | null
          tenant_id: string
          tipo_nfe?: string | null
          updated_at?: string
          valor?: number | null
        }
        Update: {
          chave?: string
          cnpj?: string | null
          created_at?: string
          data_emissao?: string | null
          id?: string
          inscricao_id?: string
          manifestacao_destinatario?: string | null
          nome?: string | null
          numero?: string | null
          raw?: Json | null
          serie?: string | null
          situacao?: string | null
          tenant_id?: string
          tipo_nfe?: string | null
          updated_at?: string
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "dfe_nfes_cache_inscricao_id_fkey"
            columns: ["inscricao_id"]
            isOneToOne: false
            referencedRelation: "inscricoes_produtor"
            referencedColumns: ["id"]
          },
        ]
      }
      dre_contas: {
        Row: {
          ativo: boolean | null
          codigo: string
          created_at: string | null
          descricao: string
          id: string
          nivel: number
          ordem: number | null
          parent_id: string | null
          tenant_id: string | null
          tipo_saldo: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          codigo: string
          created_at?: string | null
          descricao: string
          id?: string
          nivel?: number
          ordem?: number | null
          parent_id?: string | null
          tenant_id?: string | null
          tipo_saldo?: string | null
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          codigo?: string
          created_at?: string | null
          descricao?: string
          id?: string
          nivel?: number
          ordem?: number | null
          parent_id?: string | null
          tenant_id?: string | null
          tipo_saldo?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dre_contas_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "dre_contas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dre_contas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      emitentes_nfe: {
        Row: {
          aliq_cbs_padrao: number | null
          aliq_cofins_padrao: number | null
          aliq_ibs_padrao: number | null
          aliq_icms_padrao: number | null
          aliq_is_padrao: number | null
          aliq_pis_padrao: number | null
          ambiente: number | null
          api_configurada: boolean | null
          api_provider: string | null
          ativo: boolean | null
          certificado_nome: string | null
          certificado_validade: string | null
          created_at: string
          crt: number | null
          cst_cbs_padrao: string | null
          cst_cofins_padrao: string | null
          cst_ibs_padrao: string | null
          cst_icms_padrao: string | null
          cst_ipi_padrao: string | null
          cst_is_padrao: string | null
          cst_pis_padrao: string | null
          email_auto_copia_contador: boolean
          email_auto_copia_emitente: boolean
          email_auto_envio: boolean
          email_contador: string | null
          email_emitente: string | null
          granja_id: string | null
          id: string
          inscricao_produtor_id: string | null
          numero_atual_nfce: number | null
          numero_atual_nfe: number | null
          serie_nfce: number | null
          serie_nfe: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aliq_cbs_padrao?: number | null
          aliq_cofins_padrao?: number | null
          aliq_ibs_padrao?: number | null
          aliq_icms_padrao?: number | null
          aliq_is_padrao?: number | null
          aliq_pis_padrao?: number | null
          ambiente?: number | null
          api_configurada?: boolean | null
          api_provider?: string | null
          ativo?: boolean | null
          certificado_nome?: string | null
          certificado_validade?: string | null
          created_at?: string
          crt?: number | null
          cst_cbs_padrao?: string | null
          cst_cofins_padrao?: string | null
          cst_ibs_padrao?: string | null
          cst_icms_padrao?: string | null
          cst_ipi_padrao?: string | null
          cst_is_padrao?: string | null
          cst_pis_padrao?: string | null
          email_auto_copia_contador?: boolean
          email_auto_copia_emitente?: boolean
          email_auto_envio?: boolean
          email_contador?: string | null
          email_emitente?: string | null
          granja_id?: string | null
          id?: string
          inscricao_produtor_id?: string | null
          numero_atual_nfce?: number | null
          numero_atual_nfe?: number | null
          serie_nfce?: number | null
          serie_nfe?: number | null
          updated_at?: string
        }
        Update: {
          aliq_cbs_padrao?: number | null
          aliq_cofins_padrao?: number | null
          aliq_ibs_padrao?: number | null
          aliq_icms_padrao?: number | null
          aliq_is_padrao?: number | null
          aliq_pis_padrao?: number | null
          ambiente?: number | null
          api_configurada?: boolean | null
          api_provider?: string | null
          ativo?: boolean | null
          certificado_nome?: string | null
          certificado_validade?: string | null
          created_at?: string
          crt?: number | null
          cst_cbs_padrao?: string | null
          cst_cofins_padrao?: string | null
          cst_ibs_padrao?: string | null
          cst_icms_padrao?: string | null
          cst_ipi_padrao?: string | null
          cst_is_padrao?: string | null
          cst_pis_padrao?: string | null
          email_auto_copia_contador?: boolean
          email_auto_copia_emitente?: boolean
          email_auto_envio?: boolean
          email_contador?: string | null
          email_emitente?: string | null
          granja_id?: string | null
          id?: string
          inscricao_produtor_id?: string | null
          numero_atual_nfce?: number | null
          numero_atual_nfe?: number | null
          serie_nfce?: number | null
          serie_nfe?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "emitentes_nfe_granja_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "emitentes_nfe_inscricao_produtor_id_fkey"
            columns: ["inscricao_produtor_id"]
            isOneToOne: false
            referencedRelation: "inscricoes_produtor"
            referencedColumns: ["id"]
          },
        ]
      }
      emitentes_nfe_credentials: {
        Row: {
          api_access_token: string | null
          api_access_token_homologacao: string | null
          api_access_token_principal_producao: string | null
          api_access_token_secret: string | null
          api_consumer_key: string | null
          api_consumer_secret: string | null
          created_at: string
          emitente_id: string
          granja_id: string | null
          id: string
          tenant_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          api_access_token?: string | null
          api_access_token_homologacao?: string | null
          api_access_token_principal_producao?: string | null
          api_access_token_secret?: string | null
          api_consumer_key?: string | null
          api_consumer_secret?: string | null
          created_at?: string
          emitente_id: string
          granja_id?: string | null
          id?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          api_access_token?: string | null
          api_access_token_homologacao?: string | null
          api_access_token_principal_producao?: string | null
          api_access_token_secret?: string | null
          api_consumer_key?: string | null
          api_consumer_secret?: string | null
          created_at?: string
          emitente_id?: string
          granja_id?: string | null
          id?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "emitentes_nfe_credentials_emitente_id_fkey"
            columns: ["emitente_id"]
            isOneToOne: true
            referencedRelation: "emitentes_nfe"
            referencedColumns: ["id"]
          },
        ]
      }
      entradas_nfe: {
        Row: {
          cfop_id: string | null
          chave_acesso: string | null
          conta_bancaria_id: string | null
          contrato_venda_id: string | null
          created_at: string
          data_emissao: string | null
          data_entrada: string
          eh_contra_nota: boolean
          forma_pagamento: string | null
          fornecedor_id: string | null
          granja_id: string
          id: string
          inscricao_produtor_id: string | null
          modo_entrada: string
          natureza_operacao: string | null
          numero_cheque: string | null
          numero_nfe: string | null
          observacoes: string | null
          safra_id: string | null
          serie: string | null
          status: string
          updated_at: string
          valor_cofins: number | null
          valor_desconto: number | null
          valor_frete: number | null
          valor_icms: number | null
          valor_icms_st: number | null
          valor_ipi: number | null
          valor_outras_despesas: number | null
          valor_pis: number | null
          valor_produtos: number | null
          valor_seguro: number | null
          valor_total: number | null
          xml_content: string | null
        }
        ComputedFields: never
        Insert: {
          cfop_id?: string | null
          chave_acesso?: string | null
          conta_bancaria_id?: string | null
          contrato_venda_id?: string | null
          created_at?: string
          data_emissao?: string | null
          data_entrada?: string
          eh_contra_nota?: boolean
          forma_pagamento?: string | null
          fornecedor_id?: string | null
          granja_id: string
          id?: string
          inscricao_produtor_id?: string | null
          modo_entrada?: string
          natureza_operacao?: string | null
          numero_cheque?: string | null
          numero_nfe?: string | null
          observacoes?: string | null
          safra_id?: string | null
          serie?: string | null
          status?: string
          updated_at?: string
          valor_cofins?: number | null
          valor_desconto?: number | null
          valor_frete?: number | null
          valor_icms?: number | null
          valor_icms_st?: number | null
          valor_ipi?: number | null
          valor_outras_despesas?: number | null
          valor_pis?: number | null
          valor_produtos?: number | null
          valor_seguro?: number | null
          valor_total?: number | null
          xml_content?: string | null
        }
        Update: {
          cfop_id?: string | null
          chave_acesso?: string | null
          conta_bancaria_id?: string | null
          contrato_venda_id?: string | null
          created_at?: string
          data_emissao?: string | null
          data_entrada?: string
          eh_contra_nota?: boolean
          forma_pagamento?: string | null
          fornecedor_id?: string | null
          granja_id?: string
          id?: string
          inscricao_produtor_id?: string | null
          modo_entrada?: string
          natureza_operacao?: string | null
          numero_cheque?: string | null
          numero_nfe?: string | null
          observacoes?: string | null
          safra_id?: string | null
          serie?: string | null
          status?: string
          updated_at?: string
          valor_cofins?: number | null
          valor_desconto?: number | null
          valor_frete?: number | null
          valor_icms?: number | null
          valor_icms_st?: number | null
          valor_ipi?: number | null
          valor_outras_despesas?: number | null
          valor_pis?: number | null
          valor_produtos?: number | null
          valor_seguro?: number | null
          valor_total?: number | null
          xml_content?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "entradas_nfe_cfop_id_fkey"
            columns: ["cfop_id"]
            isOneToOne: false
            referencedRelation: "cfops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entradas_nfe_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entradas_nfe_contrato_venda_id_fkey"
            columns: ["contrato_venda_id"]
            isOneToOne: false
            referencedRelation: "contratos_venda"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entradas_nfe_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "clientes_fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entradas_nfe_granja_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entradas_nfe_inscricao_produtor_id_fkey"
            columns: ["inscricao_produtor_id"]
            isOneToOne: false
            referencedRelation: "inscricoes_produtor"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entradas_nfe_safra_id_fkey"
            columns: ["safra_id"]
            isOneToOne: false
            referencedRelation: "safras"
            referencedColumns: ["id"]
          },
        ]
      }
      entradas_nfe_itens: {
        Row: {
          aliq_cofins: number | null
          aliq_icms: number | null
          aliq_ipi: number | null
          aliq_pis: number | null
          base_cofins: number | null
          base_icms: number | null
          base_ipi: number | null
          base_pis: number | null
          cfop: string | null
          created_at: string
          cst_cofins: string | null
          cst_icms: string | null
          cst_ipi: string | null
          cst_pis: string | null
          data_validade: string | null
          entrada_nfe_id: string
          id: string
          lote: string | null
          produto_id: string | null
          produto_xml_codigo: string | null
          produto_xml_descricao: string | null
          produto_xml_ncm: string | null
          quantidade: number | null
          quantidade_conferida: number | null
          unidade_medida: string | null
          updated_at: string
          valor_cofins: number | null
          valor_desconto: number | null
          valor_frete_rateio: number | null
          valor_icms: number | null
          valor_ipi: number | null
          valor_pis: number | null
          valor_total: number | null
          valor_unitario: number | null
          vinculado: boolean | null
        }
        ComputedFields: never
        Insert: {
          aliq_cofins?: number | null
          aliq_icms?: number | null
          aliq_ipi?: number | null
          aliq_pis?: number | null
          base_cofins?: number | null
          base_icms?: number | null
          base_ipi?: number | null
          base_pis?: number | null
          cfop?: string | null
          created_at?: string
          cst_cofins?: string | null
          cst_icms?: string | null
          cst_ipi?: string | null
          cst_pis?: string | null
          data_validade?: string | null
          entrada_nfe_id: string
          id?: string
          lote?: string | null
          produto_id?: string | null
          produto_xml_codigo?: string | null
          produto_xml_descricao?: string | null
          produto_xml_ncm?: string | null
          quantidade?: number | null
          quantidade_conferida?: number | null
          unidade_medida?: string | null
          updated_at?: string
          valor_cofins?: number | null
          valor_desconto?: number | null
          valor_frete_rateio?: number | null
          valor_icms?: number | null
          valor_ipi?: number | null
          valor_pis?: number | null
          valor_total?: number | null
          valor_unitario?: number | null
          vinculado?: boolean | null
        }
        Update: {
          aliq_cofins?: number | null
          aliq_icms?: number | null
          aliq_ipi?: number | null
          aliq_pis?: number | null
          base_cofins?: number | null
          base_icms?: number | null
          base_ipi?: number | null
          base_pis?: number | null
          cfop?: string | null
          created_at?: string
          cst_cofins?: string | null
          cst_icms?: string | null
          cst_ipi?: string | null
          cst_pis?: string | null
          data_validade?: string | null
          entrada_nfe_id?: string
          id?: string
          lote?: string | null
          produto_id?: string | null
          produto_xml_codigo?: string | null
          produto_xml_descricao?: string | null
          produto_xml_ncm?: string | null
          quantidade?: number | null
          quantidade_conferida?: number | null
          unidade_medida?: string | null
          updated_at?: string
          valor_cofins?: number | null
          valor_desconto?: number | null
          valor_frete_rateio?: number | null
          valor_icms?: number | null
          valor_ipi?: number | null
          valor_pis?: number | null
          valor_total?: number | null
          valor_unitario?: number | null
          vinculado?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "entradas_nfe_itens_entrada_nfe_id_fkey"
            columns: ["entrada_nfe_id"]
            isOneToOne: false
            referencedRelation: "entradas_nfe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entradas_nfe_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      estoque_produtos: {
        Row: {
          created_at: string | null
          custo_unitario: number | null
          data_validade: string | null
          granja_id: string
          id: string
          localizacao: string | null
          lote: string | null
          produto_id: string
          quantidade: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          custo_unitario?: number | null
          data_validade?: string | null
          granja_id: string
          id?: string
          localizacao?: string | null
          lote?: string | null
          produto_id: string
          quantidade?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          custo_unitario?: number | null
          data_validade?: string | null
          granja_id?: string
          id?: string
          localizacao?: string | null
          lote?: string | null
          produto_id?: string
          quantidade?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "estoque_produtos_granja_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_produtos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      estornos_financeiros: {
        Row: {
          baixa_id: string
          conta_id: string
          created_at: string
          data_estorno: string
          granja_id: string | null
          id: string
          motivo: string
          revertido_em: string | null
          revertido_por: string | null
          revertido_por_nome: string | null
          tipo: string
          usuario_id: string | null
          usuario_nome: string | null
          valor_estornado: number
        }
        ComputedFields: never
        Insert: {
          baixa_id: string
          conta_id: string
          created_at?: string
          data_estorno?: string
          granja_id?: string | null
          id?: string
          motivo: string
          revertido_em?: string | null
          revertido_por?: string | null
          revertido_por_nome?: string | null
          tipo: string
          usuario_id?: string | null
          usuario_nome?: string | null
          valor_estornado?: number
        }
        Update: {
          baixa_id?: string
          conta_id?: string
          created_at?: string
          data_estorno?: string
          granja_id?: string | null
          id?: string
          motivo?: string
          revertido_em?: string | null
          revertido_por?: string | null
          revertido_por_nome?: string | null
          tipo?: string
          usuario_id?: string | null
          usuario_nome?: string | null
          valor_estornado?: number
        }
        Relationships: [
          {
            foreignKeyName: "estornos_financeiros_granja_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
        ]
      }
      extratos_bancarios: {
        Row: {
          conciliado: boolean | null
          conta_bancaria_id: string
          created_at: string | null
          data_transacao: string
          descricao: string
          documento: string | null
          fitid: string | null
          id: string
          tipo: string
          updated_at: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          conciliado?: boolean | null
          conta_bancaria_id: string
          created_at?: string | null
          data_transacao: string
          descricao: string
          documento?: string | null
          fitid?: string | null
          id?: string
          tipo: string
          updated_at?: string | null
          valor: number
        }
        Update: {
          conciliado?: boolean | null
          conta_bancaria_id?: string
          created_at?: string | null
          data_transacao?: string
          descricao?: string
          documento?: string | null
          fitid?: string | null
          id?: string
          tipo?: string
          updated_at?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "extratos_bancarios_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "contas_bancarias"
            referencedColumns: ["id"]
          },
        ]
      }
      floracoes: {
        Row: {
          controle_lavoura_id: string
          created_at: string
          data_fim: string | null
          data_inicio: string | null
          id: string
          observacoes: string | null
          percentual_floracao: number | null
          tenant_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          controle_lavoura_id: string
          created_at?: string
          data_fim?: string | null
          data_inicio?: string | null
          id?: string
          observacoes?: string | null
          percentual_floracao?: number | null
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          controle_lavoura_id?: string
          created_at?: string
          data_fim?: string | null
          data_inicio?: string | null
          id?: string
          observacoes?: string | null
          percentual_floracao?: number | null
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "floracoes_controle_lavoura_id_fkey"
            columns: ["controle_lavoura_id"]
            isOneToOne: false
            referencedRelation: "controle_lavouras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "floracoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      granjas: {
        Row: {
          ativa: boolean | null
          bairro: string | null
          cep: string | null
          cidade: string | null
          codigo: string | null
          complemento: string | null
          created_at: string
          email: string | null
          id: string
          is_principal: boolean | null
          logradouro: string | null
          nome_fantasia: string | null
          numero: string | null
          razao_social: string
          telefone: string | null
          tenant_id: string | null
          total_hectares: number | null
          uf: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean | null
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          codigo?: string | null
          complemento?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_principal?: boolean | null
          logradouro?: string | null
          nome_fantasia?: string | null
          numero?: string | null
          razao_social: string
          telefone?: string | null
          tenant_id?: string | null
          total_hectares?: number | null
          uf?: string | null
          updated_at?: string
        }
        Update: {
          ativa?: boolean | null
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          codigo?: string | null
          complemento?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_principal?: boolean | null
          logradouro?: string | null
          nome_fantasia?: string | null
          numero?: string | null
          razao_social?: string
          telefone?: string | null
          tenant_id?: string | null
          total_hectares?: number | null
          uf?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "granjas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      grupos_produtos: {
        Row: {
          ativo: boolean | null
          bens_benfeitorias: boolean | null
          cereais: boolean
          codigo_dre: string | null
          conta_gerencial_id: string | null
          created_at: string | null
          descricao: string | null
          id: string
          insumos: boolean | null
          maquinas_implementos: boolean | null
          nome: string
          tenant_id: string | null
          updated_at: string | null
          venda_producao: boolean | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          bens_benfeitorias?: boolean | null
          cereais?: boolean
          codigo_dre?: string | null
          conta_gerencial_id?: string | null
          created_at?: string | null
          descricao?: string | null
          id?: string
          insumos?: boolean | null
          maquinas_implementos?: boolean | null
          nome: string
          tenant_id?: string | null
          updated_at?: string | null
          venda_producao?: boolean | null
        }
        Update: {
          ativo?: boolean | null
          bens_benfeitorias?: boolean | null
          cereais?: boolean
          codigo_dre?: string | null
          conta_gerencial_id?: string | null
          created_at?: string | null
          descricao?: string | null
          id?: string
          insumos?: boolean | null
          maquinas_implementos?: boolean | null
          nome?: string
          tenant_id?: string | null
          updated_at?: string | null
          venda_producao?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "grupos_produtos_conta_gerencial_id_fkey"
            columns: ["conta_gerencial_id"]
            isOneToOne: false
            referencedRelation: "sub_centros_custo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grupos_produtos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      ibge_municipios: {
        Row: {
          codigo_ibge: string
          id: string
          nome: string
          uf: string
        }
        ComputedFields: never
        Insert: {
          codigo_ibge: string
          id?: string
          nome: string
          uf: string
        }
        Update: {
          codigo_ibge?: string
          id?: string
          nome?: string
          uf?: string
        }
        Relationships: []
      }
      import_colheita_placa: {
        Row: {
          codigo: number
          placa: string
        }
        ComputedFields: never
        Insert: {
          codigo: number
          placa: string
        }
        Update: {
          codigo?: number
          placa?: string
        }
        Relationships: []
      }
      inscricoes_produtor: {
        Row: {
          ativa: boolean | null
          bairro: string | null
          cep: string | null
          cidade: string | null
          codigo: string | null
          complemento: string | null
          conta_bancaria: string | null
          cpf_cnpj: string | null
          created_at: string
          email: string | null
          emitente_id: string | null
          granja: string | null
          granja_id: string | null
          id: string
          inscricao_estadual: string | null
          is_emitente_principal: boolean | null
          logradouro: string | null
          nome: string | null
          nome_fantasia: string | null
          nome_inscricao: string | null
          numero: string | null
          produtor_id: string | null
          telefone: string | null
          tipo: string | null
          uf: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean | null
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          codigo?: string | null
          complemento?: string | null
          conta_bancaria?: string | null
          cpf_cnpj?: string | null
          created_at?: string
          email?: string | null
          emitente_id?: string | null
          granja?: string | null
          granja_id?: string | null
          id?: string
          inscricao_estadual?: string | null
          is_emitente_principal?: boolean | null
          logradouro?: string | null
          nome?: string | null
          nome_fantasia?: string | null
          nome_inscricao?: string | null
          numero?: string | null
          produtor_id?: string | null
          telefone?: string | null
          tipo?: string | null
          uf?: string | null
          updated_at?: string
        }
        Update: {
          ativa?: boolean | null
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          codigo?: string | null
          complemento?: string | null
          conta_bancaria?: string | null
          cpf_cnpj?: string | null
          created_at?: string
          email?: string | null
          emitente_id?: string | null
          granja?: string | null
          granja_id?: string | null
          id?: string
          inscricao_estadual?: string | null
          is_emitente_principal?: boolean | null
          logradouro?: string | null
          nome?: string | null
          nome_fantasia?: string | null
          nome_inscricao?: string | null
          numero?: string | null
          produtor_id?: string | null
          telefone?: string | null
          tipo?: string | null
          uf?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inscricoes_produtor_emitente_id_fkey"
            columns: ["emitente_id"]
            isOneToOne: false
            referencedRelation: "emitentes_nfe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inscricoes_produtor_empresa_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inscricoes_produtor_produtor_id_fkey"
            columns: ["produtor_id"]
            isOneToOne: false
            referencedRelation: "produtores"
            referencedColumns: ["id"]
          },
        ]
      }
      insetos: {
        Row: {
          area_afetada: number | null
          controle_lavoura_id: string
          created_at: string
          data_registro: string | null
          id: string
          nivel_infestacao: string | null
          observacoes: string | null
          tenant_id: string | null
          tipo_inseto: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_afetada?: number | null
          controle_lavoura_id: string
          created_at?: string
          data_registro?: string | null
          id?: string
          nivel_infestacao?: string | null
          observacoes?: string | null
          tenant_id?: string | null
          tipo_inseto?: string | null
          updated_at?: string
        }
        Update: {
          area_afetada?: number | null
          controle_lavoura_id?: string
          created_at?: string
          data_registro?: string | null
          id?: string
          nivel_infestacao?: string | null
          observacoes?: string | null
          tenant_id?: string | null
          tipo_inseto?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "insetos_controle_lavoura_id_fkey"
            columns: ["controle_lavoura_id"]
            isOneToOne: false
            referencedRelation: "controle_lavouras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "insetos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lancamento_rateio_socios: {
        Row: {
          created_at: string
          id: string
          origem_id: string
          origem_tipo: string
          percentual: number
          socio_produtor_id: string
          tenant_id: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          origem_id: string
          origem_tipo: string
          percentual: number
          socio_produtor_id: string
          tenant_id?: string | null
          valor: number
        }
        Update: {
          created_at?: string
          id?: string
          origem_id?: string
          origem_tipo?: string
          percentual?: number
          socio_produtor_id?: string
          tenant_id?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "lancamento_rateio_socios_socio_produtor_id_fkey"
            columns: ["socio_produtor_id"]
            isOneToOne: false
            referencedRelation: "produtores"
            referencedColumns: ["id"]
          },
        ]
      }
      lancamentos_financeiros: {
        Row: {
          conciliado: boolean | null
          created_at: string | null
          data_lancamento: string
          descricao: string
          documento: string | null
          dre_conta_id: string | null
          extrato_id: string | null
          fornecedor_id: string | null
          granja_id: string
          id: string
          observacoes: string | null
          produto_id: string | null
          rateio_modo: string
          safra_id: string | null
          socio_produtor_id: string | null
          sub_centro_custo_id: string | null
          tipo: string
          updated_at: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          conciliado?: boolean | null
          created_at?: string | null
          data_lancamento?: string
          descricao: string
          documento?: string | null
          dre_conta_id?: string | null
          extrato_id?: string | null
          fornecedor_id?: string | null
          granja_id: string
          id?: string
          observacoes?: string | null
          produto_id?: string | null
          rateio_modo?: string
          safra_id?: string | null
          socio_produtor_id?: string | null
          sub_centro_custo_id?: string | null
          tipo?: string
          updated_at?: string | null
          valor?: number
        }
        Update: {
          conciliado?: boolean | null
          created_at?: string | null
          data_lancamento?: string
          descricao?: string
          documento?: string | null
          dre_conta_id?: string | null
          extrato_id?: string | null
          fornecedor_id?: string | null
          granja_id?: string
          id?: string
          observacoes?: string | null
          produto_id?: string | null
          rateio_modo?: string
          safra_id?: string | null
          socio_produtor_id?: string | null
          sub_centro_custo_id?: string | null
          tipo?: string
          updated_at?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "lancamentos_financeiros_dre_conta_id_fkey"
            columns: ["dre_conta_id"]
            isOneToOne: false
            referencedRelation: "dre_contas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lancamentos_financeiros_extrato_id_fkey"
            columns: ["extrato_id"]
            isOneToOne: false
            referencedRelation: "extratos_bancarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lancamentos_financeiros_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "clientes_fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lancamentos_financeiros_granja_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lancamentos_financeiros_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lancamentos_financeiros_safra_id_fkey"
            columns: ["safra_id"]
            isOneToOne: false
            referencedRelation: "safras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lancamentos_financeiros_socio_produtor_id_fkey"
            columns: ["socio_produtor_id"]
            isOneToOne: false
            referencedRelation: "produtores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lancamentos_financeiros_sub_centro_custo_id_fkey"
            columns: ["sub_centro_custo_id"]
            isOneToOne: false
            referencedRelation: "sub_centros_custo"
            referencedColumns: ["id"]
          },
        ]
      }
      lavouras: {
        Row: {
          area_nao_aproveitavel: number | null
          area_plantio: number | null
          ativa: boolean | null
          codigo: number
          created_at: string
          granja_id: string | null
          id: string
          latitude: number | null
          longitude: number | null
          nome: string
          observacoes: string | null
          recebe_terceiros: boolean | null
          tenant_id: string | null
          total_hectares: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_nao_aproveitavel?: number | null
          area_plantio?: number | null
          ativa?: boolean | null
          codigo?: number
          created_at?: string
          granja_id?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          nome: string
          observacoes?: string | null
          recebe_terceiros?: boolean | null
          tenant_id?: string | null
          total_hectares?: number | null
          updated_at?: string
        }
        Update: {
          area_nao_aproveitavel?: number | null
          area_plantio?: number | null
          ativa?: boolean | null
          codigo?: number
          created_at?: string
          granja_id?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          nome?: string
          observacoes?: string | null
          recebe_terceiros?: boolean | null
          tenant_id?: string | null
          total_hectares?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lavouras_empresa_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lavouras_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      leads_portal: {
        Row: {
          cidade: string | null
          created_at: string
          email: string
          empresa: string | null
          id: string
          mensagem: string | null
          nome: string
          origem: string
          pagina_origem: string | null
          qtd_produtores: string | null
          status: string
          telefone: string | null
          uf: string | null
          updated_at: string
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
        }
        ComputedFields: never
        Insert: {
          cidade?: string | null
          created_at?: string
          email: string
          empresa?: string | null
          id?: string
          mensagem?: string | null
          nome: string
          origem?: string
          pagina_origem?: string | null
          qtd_produtores?: string | null
          status?: string
          telefone?: string | null
          uf?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Update: {
          cidade?: string | null
          created_at?: string
          email?: string
          empresa?: string | null
          id?: string
          mensagem?: string | null
          nome?: string
          origem?: string
          pagina_origem?: string | null
          qtd_produtores?: string | null
          status?: string
          telefone?: string | null
          uf?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Relationships: []
      }
      locais_entrega: {
        Row: {
          ativo: boolean | null
          bairro: string | null
          cep: string | null
          cidade: string | null
          codigo: string | null
          complemento: string | null
          cpf_cnpj: string | null
          created_at: string
          email: string | null
          granja_id: string | null
          id: string
          inscricao_estadual: string | null
          is_sede: boolean | null
          logradouro: string | null
          nome: string
          nome_fantasia: string | null
          numero: string | null
          observacoes: string | null
          telefone: string | null
          tenant_id: string | null
          tipo_pessoa: string | null
          uf: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          codigo?: string | null
          complemento?: string | null
          cpf_cnpj?: string | null
          created_at?: string
          email?: string | null
          granja_id?: string | null
          id?: string
          inscricao_estadual?: string | null
          is_sede?: boolean | null
          logradouro?: string | null
          nome: string
          nome_fantasia?: string | null
          numero?: string | null
          observacoes?: string | null
          telefone?: string | null
          tenant_id?: string | null
          tipo_pessoa?: string | null
          uf?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean | null
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          codigo?: string | null
          complemento?: string | null
          cpf_cnpj?: string | null
          created_at?: string
          email?: string | null
          granja_id?: string | null
          id?: string
          inscricao_estadual?: string | null
          is_sede?: boolean | null
          logradouro?: string | null
          nome?: string
          nome_fantasia?: string | null
          numero?: string | null
          observacoes?: string | null
          telefone?: string | null
          tenant_id?: string | null
          tipo_pessoa?: string | null
          uf?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "locais_entrega_granja_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locais_entrega_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      ncm: {
        Row: {
          ativo: boolean | null
          codigo: string
          created_at: string
          descricao: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          codigo: string
          created_at?: string
          descricao: string
          id?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean | null
          codigo?: string
          created_at?: string
          descricao?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      notas_deposito_emitidas: {
        Row: {
          created_at: string
          data_emissao: string | null
          granja_id: string | null
          id: string
          importado: boolean
          inscricao_produtor_id: string | null
          local_entrega_id: string | null
          nota_fiscal_id: string | null
          produto_id: string | null
          quantidade_kg: number
          safra_id: string | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_emissao?: string | null
          granja_id?: string | null
          id?: string
          importado?: boolean
          inscricao_produtor_id?: string | null
          local_entrega_id?: string | null
          nota_fiscal_id?: string | null
          produto_id?: string | null
          quantidade_kg?: number
          safra_id?: string | null
          status?: string | null
        }
        Update: {
          created_at?: string
          data_emissao?: string | null
          granja_id?: string | null
          id?: string
          importado?: boolean
          inscricao_produtor_id?: string | null
          local_entrega_id?: string | null
          nota_fiscal_id?: string | null
          produto_id?: string | null
          quantidade_kg?: number
          safra_id?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notas_deposito_emitidas_granja_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_deposito_emitidas_inscricao_produtor_id_fkey"
            columns: ["inscricao_produtor_id"]
            isOneToOne: false
            referencedRelation: "inscricoes_produtor"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_deposito_emitidas_local_entrega_id_fkey"
            columns: ["local_entrega_id"]
            isOneToOne: false
            referencedRelation: "locais_entrega"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_deposito_emitidas_nota_fiscal_id_fkey"
            columns: ["nota_fiscal_id"]
            isOneToOne: false
            referencedRelation: "notas_fiscais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_deposito_emitidas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_deposito_emitidas_safra_id_fkey"
            columns: ["safra_id"]
            isOneToOne: false
            referencedRelation: "safras"
            referencedColumns: ["id"]
          },
        ]
      }
      notas_fiscais: {
        Row: {
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          cancelado_por_nome: string | null
          cfop_id: string | null
          chave_acesso: string | null
          cliente_fornecedor_id: string | null
          colheita_id: string | null
          created_at: string
          danfe_url: string | null
          data_autorizacao: string | null
          data_emissao: string | null
          data_saida_entrada: string | null
          dest_bairro: string | null
          dest_cep: string | null
          dest_cidade: string | null
          dest_codigo_municipio: string | null
          dest_codigo_pais: string | null
          dest_complemento: string | null
          dest_cpf_cnpj: string | null
          dest_email: string | null
          dest_ie: string | null
          dest_im: string | null
          dest_isuf: string | null
          dest_logradouro: string | null
          dest_nome: string | null
          dest_nome_pais: string | null
          dest_numero: string | null
          dest_telefone: string | null
          dest_tipo: string | null
          dest_uf: string | null
          editando_desde: string | null
          editando_por: string | null
          editando_por_nome: string | null
          emitente_id: string | null
          erros_api: Json | null
          finalidade: number | null
          forma_pagamento: number | null
          granja_id: string | null
          id: string
          ind_consumidor_final: number | null
          ind_presenca: number | null
          info_complementar: string | null
          info_fisco: string | null
          inscricao_produtor_id: string | null
          inscricao_remetente_id: string | null
          modalidade_frete: number | null
          modelo: string | null
          motivo_status: string | null
          natureza_operacao: string
          nfe_referenciada: string | null
          numero: number | null
          numero_fatura: string | null
          observacoes: string | null
          operacao: number | null
          produtor_id: string | null
          protocolo: string | null
          remessa_venda_id: string | null
          safra_id: string | null
          serie: number | null
          status: string | null
          tenant_id: string | null
          tipo_pagamento: string | null
          total_bc_cbs: number | null
          total_bc_cofins: number | null
          total_bc_ibs: number | null
          total_bc_icms: number | null
          total_bc_icms_st: number | null
          total_bc_ipi: number | null
          total_bc_is: number | null
          total_bc_pis: number | null
          total_cbs: number | null
          total_cofins: number | null
          total_desconto: number | null
          total_fcp: number | null
          total_frete: number | null
          total_ibs: number | null
          total_icms: number | null
          total_icms_st: number | null
          total_ii: number | null
          total_ipi: number | null
          total_is: number | null
          total_nota: number | null
          total_outros: number | null
          total_pis: number | null
          total_produtos: number | null
          total_seguro: number | null
          transp_cidade: string | null
          transp_cpf_cnpj: string | null
          transp_endereco: string | null
          transp_ie: string | null
          transp_nome: string | null
          transp_uf: string | null
          updated_at: string
          uuid_api: string | null
          valor_desconto_fatura: number | null
          valor_liquido_fatura: number | null
          valor_original: number | null
          valor_pagamento: number | null
          veiculo_placa: string | null
          veiculo_rntc: string | null
          veiculo_uf: string | null
          volumes_especie: string | null
          volumes_marca: string | null
          volumes_numeracao: string | null
          volumes_peso_bruto: number | null
          volumes_peso_liquido: number | null
          volumes_quantidade: number | null
          xml_cancelamento_url: string | null
          xml_url: string | null
        }
        ComputedFields: never
        Insert: {
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cancelado_por_nome?: string | null
          cfop_id?: string | null
          chave_acesso?: string | null
          cliente_fornecedor_id?: string | null
          colheita_id?: string | null
          created_at?: string
          danfe_url?: string | null
          data_autorizacao?: string | null
          data_emissao?: string | null
          data_saida_entrada?: string | null
          dest_bairro?: string | null
          dest_cep?: string | null
          dest_cidade?: string | null
          dest_codigo_municipio?: string | null
          dest_codigo_pais?: string | null
          dest_complemento?: string | null
          dest_cpf_cnpj?: string | null
          dest_email?: string | null
          dest_ie?: string | null
          dest_im?: string | null
          dest_isuf?: string | null
          dest_logradouro?: string | null
          dest_nome?: string | null
          dest_nome_pais?: string | null
          dest_numero?: string | null
          dest_telefone?: string | null
          dest_tipo?: string | null
          dest_uf?: string | null
          editando_desde?: string | null
          editando_por?: string | null
          editando_por_nome?: string | null
          emitente_id?: string | null
          erros_api?: Json | null
          finalidade?: number | null
          forma_pagamento?: number | null
          granja_id?: string | null
          id?: string
          ind_consumidor_final?: number | null
          ind_presenca?: number | null
          info_complementar?: string | null
          info_fisco?: string | null
          inscricao_produtor_id?: string | null
          inscricao_remetente_id?: string | null
          modalidade_frete?: number | null
          modelo?: string | null
          motivo_status?: string | null
          natureza_operacao: string
          nfe_referenciada?: string | null
          numero?: number | null
          numero_fatura?: string | null
          observacoes?: string | null
          operacao?: number | null
          produtor_id?: string | null
          protocolo?: string | null
          remessa_venda_id?: string | null
          safra_id?: string | null
          serie?: number | null
          status?: string | null
          tenant_id?: string | null
          tipo_pagamento?: string | null
          total_bc_cbs?: number | null
          total_bc_cofins?: number | null
          total_bc_ibs?: number | null
          total_bc_icms?: number | null
          total_bc_icms_st?: number | null
          total_bc_ipi?: number | null
          total_bc_is?: number | null
          total_bc_pis?: number | null
          total_cbs?: number | null
          total_cofins?: number | null
          total_desconto?: number | null
          total_fcp?: number | null
          total_frete?: number | null
          total_ibs?: number | null
          total_icms?: number | null
          total_icms_st?: number | null
          total_ii?: number | null
          total_ipi?: number | null
          total_is?: number | null
          total_nota?: number | null
          total_outros?: number | null
          total_pis?: number | null
          total_produtos?: number | null
          total_seguro?: number | null
          transp_cidade?: string | null
          transp_cpf_cnpj?: string | null
          transp_endereco?: string | null
          transp_ie?: string | null
          transp_nome?: string | null
          transp_uf?: string | null
          updated_at?: string
          uuid_api?: string | null
          valor_desconto_fatura?: number | null
          valor_liquido_fatura?: number | null
          valor_original?: number | null
          valor_pagamento?: number | null
          veiculo_placa?: string | null
          veiculo_rntc?: string | null
          veiculo_uf?: string | null
          volumes_especie?: string | null
          volumes_marca?: string | null
          volumes_numeracao?: string | null
          volumes_peso_bruto?: number | null
          volumes_peso_liquido?: number | null
          volumes_quantidade?: number | null
          xml_cancelamento_url?: string | null
          xml_url?: string | null
        }
        Update: {
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cancelado_por_nome?: string | null
          cfop_id?: string | null
          chave_acesso?: string | null
          cliente_fornecedor_id?: string | null
          colheita_id?: string | null
          created_at?: string
          danfe_url?: string | null
          data_autorizacao?: string | null
          data_emissao?: string | null
          data_saida_entrada?: string | null
          dest_bairro?: string | null
          dest_cep?: string | null
          dest_cidade?: string | null
          dest_codigo_municipio?: string | null
          dest_codigo_pais?: string | null
          dest_complemento?: string | null
          dest_cpf_cnpj?: string | null
          dest_email?: string | null
          dest_ie?: string | null
          dest_im?: string | null
          dest_isuf?: string | null
          dest_logradouro?: string | null
          dest_nome?: string | null
          dest_nome_pais?: string | null
          dest_numero?: string | null
          dest_telefone?: string | null
          dest_tipo?: string | null
          dest_uf?: string | null
          editando_desde?: string | null
          editando_por?: string | null
          editando_por_nome?: string | null
          emitente_id?: string | null
          erros_api?: Json | null
          finalidade?: number | null
          forma_pagamento?: number | null
          granja_id?: string | null
          id?: string
          ind_consumidor_final?: number | null
          ind_presenca?: number | null
          info_complementar?: string | null
          info_fisco?: string | null
          inscricao_produtor_id?: string | null
          inscricao_remetente_id?: string | null
          modalidade_frete?: number | null
          modelo?: string | null
          motivo_status?: string | null
          natureza_operacao?: string
          nfe_referenciada?: string | null
          numero?: number | null
          numero_fatura?: string | null
          observacoes?: string | null
          operacao?: number | null
          produtor_id?: string | null
          protocolo?: string | null
          remessa_venda_id?: string | null
          safra_id?: string | null
          serie?: number | null
          status?: string | null
          tenant_id?: string | null
          tipo_pagamento?: string | null
          total_bc_cbs?: number | null
          total_bc_cofins?: number | null
          total_bc_ibs?: number | null
          total_bc_icms?: number | null
          total_bc_icms_st?: number | null
          total_bc_ipi?: number | null
          total_bc_is?: number | null
          total_bc_pis?: number | null
          total_cbs?: number | null
          total_cofins?: number | null
          total_desconto?: number | null
          total_fcp?: number | null
          total_frete?: number | null
          total_ibs?: number | null
          total_icms?: number | null
          total_icms_st?: number | null
          total_ii?: number | null
          total_ipi?: number | null
          total_is?: number | null
          total_nota?: number | null
          total_outros?: number | null
          total_pis?: number | null
          total_produtos?: number | null
          total_seguro?: number | null
          transp_cidade?: string | null
          transp_cpf_cnpj?: string | null
          transp_endereco?: string | null
          transp_ie?: string | null
          transp_nome?: string | null
          transp_uf?: string | null
          updated_at?: string
          uuid_api?: string | null
          valor_desconto_fatura?: number | null
          valor_liquido_fatura?: number | null
          valor_original?: number | null
          valor_pagamento?: number | null
          veiculo_placa?: string | null
          veiculo_rntc?: string | null
          veiculo_uf?: string | null
          volumes_especie?: string | null
          volumes_marca?: string | null
          volumes_numeracao?: string | null
          volumes_peso_bruto?: number | null
          volumes_peso_liquido?: number | null
          volumes_quantidade?: number | null
          xml_cancelamento_url?: string | null
          xml_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notas_fiscais_cfop_id_fkey"
            columns: ["cfop_id"]
            isOneToOne: false
            referencedRelation: "cfops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_fiscais_cliente_fornecedor_id_fkey"
            columns: ["cliente_fornecedor_id"]
            isOneToOne: false
            referencedRelation: "clientes_fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_fiscais_colheita_id_fkey"
            columns: ["colheita_id"]
            isOneToOne: false
            referencedRelation: "colheitas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_fiscais_emitente_id_fkey"
            columns: ["emitente_id"]
            isOneToOne: false
            referencedRelation: "emitentes_nfe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_fiscais_granja_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_fiscais_inscricao_produtor_id_fkey"
            columns: ["inscricao_produtor_id"]
            isOneToOne: false
            referencedRelation: "inscricoes_produtor"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_fiscais_inscricao_remetente_id_fkey"
            columns: ["inscricao_remetente_id"]
            isOneToOne: false
            referencedRelation: "inscricoes_produtor"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_fiscais_produtor_id_fkey"
            columns: ["produtor_id"]
            isOneToOne: false
            referencedRelation: "produtores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_fiscais_safra_id_fkey"
            columns: ["safra_id"]
            isOneToOne: false
            referencedRelation: "safras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_fiscais_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      notas_fiscais_duplicatas: {
        Row: {
          created_at: string
          data_vencimento: string | null
          id: string
          nota_fiscal_id: string
          numero: string | null
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_vencimento?: string | null
          id?: string
          nota_fiscal_id: string
          numero?: string | null
          valor?: number | null
        }
        Update: {
          created_at?: string
          data_vencimento?: string | null
          id?: string
          nota_fiscal_id?: string
          numero?: string | null
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "notas_fiscais_duplicatas_nota_fiscal_id_fkey"
            columns: ["nota_fiscal_id"]
            isOneToOne: false
            referencedRelation: "notas_fiscais"
            referencedColumns: ["id"]
          },
        ]
      }
      notas_fiscais_itens: {
        Row: {
          aliq_cbs: number | null
          aliq_cofins: number | null
          aliq_fcp: number | null
          aliq_ibs: number | null
          aliq_icms: number | null
          aliq_icms_st: number | null
          aliq_ipi: number | null
          aliq_is: number | null
          aliq_pis: number | null
          base_cbs: number | null
          base_cofins: number | null
          base_fcp: number | null
          base_ibs: number | null
          base_icms: number | null
          base_icms_st: number | null
          base_ipi: number | null
          base_is: number | null
          base_pis: number | null
          cclass_trib_cbs: string | null
          cclass_trib_ibs: string | null
          cest: string | null
          cfop: string | null
          codigo: string | null
          created_at: string
          cst_cbs: string | null
          cst_cofins: string | null
          cst_ibs: string | null
          cst_icms: string | null
          cst_ipi: string | null
          cst_is: string | null
          cst_pis: string | null
          descricao: string
          id: string
          info_adicional: string | null
          modalidade_bc_icms: number | null
          modalidade_bc_icms_st: number | null
          mva_icms_st: number | null
          ncm: string | null
          nota_fiscal_id: string
          numero_item: number
          origem: number | null
          produto_id: string | null
          quantidade: number
          reducao_bc_icms: number | null
          reducao_bc_icms_st: number | null
          unidade: string
          valor_cbs: number | null
          valor_cofins: number | null
          valor_desconto: number | null
          valor_fcp: number | null
          valor_frete: number | null
          valor_ibs: number | null
          valor_icms: number | null
          valor_icms_st: number | null
          valor_ipi: number | null
          valor_is: number | null
          valor_outros: number | null
          valor_pis: number | null
          valor_seguro: number | null
          valor_total: number
          valor_unitario: number
        }
        ComputedFields: never
        Insert: {
          aliq_cbs?: number | null
          aliq_cofins?: number | null
          aliq_fcp?: number | null
          aliq_ibs?: number | null
          aliq_icms?: number | null
          aliq_icms_st?: number | null
          aliq_ipi?: number | null
          aliq_is?: number | null
          aliq_pis?: number | null
          base_cbs?: number | null
          base_cofins?: number | null
          base_fcp?: number | null
          base_ibs?: number | null
          base_icms?: number | null
          base_icms_st?: number | null
          base_ipi?: number | null
          base_is?: number | null
          base_pis?: number | null
          cclass_trib_cbs?: string | null
          cclass_trib_ibs?: string | null
          cest?: string | null
          cfop?: string | null
          codigo?: string | null
          created_at?: string
          cst_cbs?: string | null
          cst_cofins?: string | null
          cst_ibs?: string | null
          cst_icms?: string | null
          cst_ipi?: string | null
          cst_is?: string | null
          cst_pis?: string | null
          descricao: string
          id?: string
          info_adicional?: string | null
          modalidade_bc_icms?: number | null
          modalidade_bc_icms_st?: number | null
          mva_icms_st?: number | null
          ncm?: string | null
          nota_fiscal_id: string
          numero_item: number
          origem?: number | null
          produto_id?: string | null
          quantidade: number
          reducao_bc_icms?: number | null
          reducao_bc_icms_st?: number | null
          unidade: string
          valor_cbs?: number | null
          valor_cofins?: number | null
          valor_desconto?: number | null
          valor_fcp?: number | null
          valor_frete?: number | null
          valor_ibs?: number | null
          valor_icms?: number | null
          valor_icms_st?: number | null
          valor_ipi?: number | null
          valor_is?: number | null
          valor_outros?: number | null
          valor_pis?: number | null
          valor_seguro?: number | null
          valor_total: number
          valor_unitario: number
        }
        Update: {
          aliq_cbs?: number | null
          aliq_cofins?: number | null
          aliq_fcp?: number | null
          aliq_ibs?: number | null
          aliq_icms?: number | null
          aliq_icms_st?: number | null
          aliq_ipi?: number | null
          aliq_is?: number | null
          aliq_pis?: number | null
          base_cbs?: number | null
          base_cofins?: number | null
          base_fcp?: number | null
          base_ibs?: number | null
          base_icms?: number | null
          base_icms_st?: number | null
          base_ipi?: number | null
          base_is?: number | null
          base_pis?: number | null
          cclass_trib_cbs?: string | null
          cclass_trib_ibs?: string | null
          cest?: string | null
          cfop?: string | null
          codigo?: string | null
          created_at?: string
          cst_cbs?: string | null
          cst_cofins?: string | null
          cst_ibs?: string | null
          cst_icms?: string | null
          cst_ipi?: string | null
          cst_is?: string | null
          cst_pis?: string | null
          descricao?: string
          id?: string
          info_adicional?: string | null
          modalidade_bc_icms?: number | null
          modalidade_bc_icms_st?: number | null
          mva_icms_st?: number | null
          ncm?: string | null
          nota_fiscal_id?: string
          numero_item?: number
          origem?: number | null
          produto_id?: string | null
          quantidade?: number
          reducao_bc_icms?: number | null
          reducao_bc_icms_st?: number | null
          unidade?: string
          valor_cbs?: number | null
          valor_cofins?: number | null
          valor_desconto?: number | null
          valor_fcp?: number | null
          valor_frete?: number | null
          valor_ibs?: number | null
          valor_icms?: number | null
          valor_icms_st?: number | null
          valor_ipi?: number | null
          valor_is?: number | null
          valor_outros?: number | null
          valor_pis?: number | null
          valor_seguro?: number | null
          valor_total?: number
          valor_unitario?: number
        }
        Relationships: [
          {
            foreignKeyName: "notas_fiscais_itens_nota_fiscal_id_fkey"
            columns: ["nota_fiscal_id"]
            isOneToOne: false
            referencedRelation: "notas_fiscais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_fiscais_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      notas_fiscais_referenciadas: {
        Row: {
          chave_nfe: string | null
          created_at: string
          id: string
          nfp_aamm: string | null
          nfp_cnpj: string | null
          nfp_cpf: string | null
          nfp_ie: string | null
          nfp_modelo: string | null
          nfp_numero: number | null
          nfp_serie: number | null
          nfp_uf: string | null
          nota_fiscal_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          chave_nfe?: string | null
          created_at?: string
          id?: string
          nfp_aamm?: string | null
          nfp_cnpj?: string | null
          nfp_cpf?: string | null
          nfp_ie?: string | null
          nfp_modelo?: string | null
          nfp_numero?: number | null
          nfp_serie?: number | null
          nfp_uf?: string | null
          nota_fiscal_id: string
          tipo?: string
        }
        Update: {
          chave_nfe?: string | null
          created_at?: string
          id?: string
          nfp_aamm?: string | null
          nfp_cnpj?: string | null
          nfp_cpf?: string | null
          nfp_ie?: string | null
          nfp_modelo?: string | null
          nfp_numero?: number | null
          nfp_serie?: number | null
          nfp_uf?: string | null
          nota_fiscal_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "notas_fiscais_referenciadas_nota_fiscal_id_fkey"
            columns: ["nota_fiscal_id"]
            isOneToOne: false
            referencedRelation: "notas_fiscais"
            referencedColumns: ["id"]
          },
        ]
      }
      pivos: {
        Row: {
          controle_lavoura_id: string
          created_at: string
          data_irrigacao: string | null
          duracao_horas: number | null
          energia_kwh: number | null
          id: string
          lamina_mm: number | null
          observacoes: string | null
          tenant_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          controle_lavoura_id: string
          created_at?: string
          data_irrigacao?: string | null
          duracao_horas?: number | null
          energia_kwh?: number | null
          id?: string
          lamina_mm?: number | null
          observacoes?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          controle_lavoura_id?: string
          created_at?: string
          data_irrigacao?: string | null
          duracao_horas?: number | null
          energia_kwh?: number | null
          id?: string
          lamina_mm?: number | null
          observacoes?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pivos_controle_lavoura_id_fkey"
            columns: ["controle_lavoura_id"]
            isOneToOne: false
            referencedRelation: "controle_lavouras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pivos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      placas: {
        Row: {
          ano: number | null
          ativa: boolean | null
          capacidade_kg: number | null
          cor: string | null
          created_at: string
          granja_id: string | null
          id: string
          marca: string | null
          modelo: string | null
          motorista: string | null
          observacoes: string | null
          peso_tara: number | null
          placa: string
          propriedade: string | null
          proprietario: string | null
          tenant_id: string | null
          tipo: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ano?: number | null
          ativa?: boolean | null
          capacidade_kg?: number | null
          cor?: string | null
          created_at?: string
          granja_id?: string | null
          id?: string
          marca?: string | null
          modelo?: string | null
          motorista?: string | null
          observacoes?: string | null
          peso_tara?: number | null
          placa: string
          propriedade?: string | null
          proprietario?: string | null
          tenant_id?: string | null
          tipo?: string | null
          updated_at?: string
        }
        Update: {
          ano?: number | null
          ativa?: boolean | null
          capacidade_kg?: number | null
          cor?: string | null
          created_at?: string
          granja_id?: string | null
          id?: string
          marca?: string | null
          modelo?: string | null
          motorista?: string | null
          observacoes?: string | null
          peso_tara?: number | null
          placa?: string
          propriedade?: string | null
          proprietario?: string | null
          tenant_id?: string | null
          tipo?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "placas_empresa_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "placas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      plano_contas_gerencial: {
        Row: {
          ativo: boolean | null
          codigo: string
          created_at: string | null
          descricao: string
          id: string
          imprimir: boolean | null
          ordem: number | null
          tenant_id: string | null
          tipo: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          codigo: string
          created_at?: string | null
          descricao: string
          id?: string
          imprimir?: boolean | null
          ordem?: number | null
          tenant_id?: string | null
          tipo?: string | null
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          codigo?: string
          created_at?: string | null
          descricao?: string
          id?: string
          imprimir?: boolean | null
          ordem?: number | null
          tenant_id?: string | null
          tipo?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "plano_contas_gerencial_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      plantas_invasoras: {
        Row: {
          area_afetada: number | null
          controle_lavoura_id: string
          created_at: string
          data_registro: string | null
          id: string
          nivel_infestacao: string | null
          observacoes: string | null
          tenant_id: string | null
          tipo_planta: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_afetada?: number | null
          controle_lavoura_id: string
          created_at?: string
          data_registro?: string | null
          id?: string
          nivel_infestacao?: string | null
          observacoes?: string | null
          tenant_id?: string | null
          tipo_planta?: string | null
          updated_at?: string
        }
        Update: {
          area_afetada?: number | null
          controle_lavoura_id?: string
          created_at?: string
          data_registro?: string | null
          id?: string
          nivel_infestacao?: string | null
          observacoes?: string | null
          tenant_id?: string | null
          tipo_planta?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "plantas_invasoras_controle_lavoura_id_fkey"
            columns: ["controle_lavoura_id"]
            isOneToOne: false
            referencedRelation: "controle_lavouras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plantas_invasoras_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      plantios: {
        Row: {
          area_plantada: number | null
          controle_lavoura_id: string | null
          created_at: string
          cultura_id: string | null
          data_plantio: string | null
          espacamento_linha: number | null
          id: string
          lavoura_id: string
          observacoes: string | null
          populacao_ha: number | null
          quantidade_semente: number | null
          safra_id: string | null
          tenant_id: string | null
          updated_at: string
          valor_total: number | null
          valor_unitario: number | null
          variedade_id: string | null
        }
        ComputedFields: never
        Insert: {
          area_plantada?: number | null
          controle_lavoura_id?: string | null
          created_at?: string
          cultura_id?: string | null
          data_plantio?: string | null
          espacamento_linha?: number | null
          id?: string
          lavoura_id: string
          observacoes?: string | null
          populacao_ha?: number | null
          quantidade_semente?: number | null
          safra_id?: string | null
          tenant_id?: string | null
          updated_at?: string
          valor_total?: number | null
          valor_unitario?: number | null
          variedade_id?: string | null
        }
        Update: {
          area_plantada?: number | null
          controle_lavoura_id?: string | null
          created_at?: string
          cultura_id?: string | null
          data_plantio?: string | null
          espacamento_linha?: number | null
          id?: string
          lavoura_id?: string
          observacoes?: string | null
          populacao_ha?: number | null
          quantidade_semente?: number | null
          safra_id?: string | null
          tenant_id?: string | null
          updated_at?: string
          valor_total?: number | null
          valor_unitario?: number | null
          variedade_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "plantios_controle_lavoura_id_fkey"
            columns: ["controle_lavoura_id"]
            isOneToOne: false
            referencedRelation: "controle_lavouras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plantios_cultura_id_fkey"
            columns: ["cultura_id"]
            isOneToOne: false
            referencedRelation: "culturas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plantios_lavoura_id_fkey"
            columns: ["lavoura_id"]
            isOneToOne: false
            referencedRelation: "lavouras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plantios_safra_id_fkey"
            columns: ["safra_id"]
            isOneToOne: false
            referencedRelation: "safras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plantios_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plantios_variedade_id_fkey"
            columns: ["variedade_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      produtores: {
        Row: {
          ativo: boolean | null
          bairro: string | null
          celular: string | null
          cep: string | null
          cidade: string | null
          codigo: string | null
          complemento: string | null
          cpf_cnpj: string | null
          created_at: string
          email: string | null
          granja_id: string | null
          id: string
          identidade: string | null
          logradouro: string | null
          nome: string
          numero: string | null
          percentual_participacao: number
          telefone: string | null
          tipo_pessoa: string | null
          tipo_produtor: string | null
          uf: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          bairro?: string | null
          celular?: string | null
          cep?: string | null
          cidade?: string | null
          codigo?: string | null
          complemento?: string | null
          cpf_cnpj?: string | null
          created_at?: string
          email?: string | null
          granja_id?: string | null
          id?: string
          identidade?: string | null
          logradouro?: string | null
          nome: string
          numero?: string | null
          percentual_participacao?: number
          telefone?: string | null
          tipo_pessoa?: string | null
          tipo_produtor?: string | null
          uf?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean | null
          bairro?: string | null
          celular?: string | null
          cep?: string | null
          cidade?: string | null
          codigo?: string | null
          complemento?: string | null
          cpf_cnpj?: string | null
          created_at?: string
          email?: string | null
          granja_id?: string | null
          id?: string
          identidade?: string | null
          logradouro?: string | null
          nome?: string
          numero?: string | null
          percentual_participacao?: number
          telefone?: string | null
          tipo_pessoa?: string | null
          tipo_produtor?: string | null
          uf?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "produtores_empresa_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
        ]
      }
      produtos: {
        Row: {
          aliquota_cbs: number | null
          aliquota_cofins: number | null
          aliquota_ibs: number | null
          aliquota_icms: number | null
          aliquota_ipi: number | null
          aliquota_is: number | null
          aliquota_pis: number | null
          artigo_nfe: string | null
          ativo: boolean | null
          cclass_trib_cbs: string | null
          cclass_trib_ibs: string | null
          cod_fornecedor: string | null
          codigo: string | null
          codigo_barras: string | null
          conta_gerencial_id: string | null
          created_at: string
          cst_cbs: string | null
          cst_cofins: string | null
          cst_ibs: string | null
          cst_icms: string | null
          cst_ipi: string | null
          cst_is: string | null
          cst_pis: string | null
          descricao: string | null
          estoque_atual: number | null
          estoque_maximo: number | null
          estoque_minimo: number | null
          fornecedor_id: string | null
          granja_id: string | null
          grupo: string | null
          grupo_id: string | null
          id: string
          natureza_receita: string | null
          ncm: string | null
          nome: string
          observacao_tributaria: string | null
          peso_saco: number | null
          preco_custo: number | null
          preco_prazo: number | null
          preco_venda: number | null
          produto_residuo_id: string | null
          qtd_venda: number | null
          tempo_maximo: number | null
          tenant_id: string | null
          tipo: string
          unidade_medida_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aliquota_cbs?: number | null
          aliquota_cofins?: number | null
          aliquota_ibs?: number | null
          aliquota_icms?: number | null
          aliquota_ipi?: number | null
          aliquota_is?: number | null
          aliquota_pis?: number | null
          artigo_nfe?: string | null
          ativo?: boolean | null
          cclass_trib_cbs?: string | null
          cclass_trib_ibs?: string | null
          cod_fornecedor?: string | null
          codigo?: string | null
          codigo_barras?: string | null
          conta_gerencial_id?: string | null
          created_at?: string
          cst_cbs?: string | null
          cst_cofins?: string | null
          cst_ibs?: string | null
          cst_icms?: string | null
          cst_ipi?: string | null
          cst_is?: string | null
          cst_pis?: string | null
          descricao?: string | null
          estoque_atual?: number | null
          estoque_maximo?: number | null
          estoque_minimo?: number | null
          fornecedor_id?: string | null
          granja_id?: string | null
          grupo?: string | null
          grupo_id?: string | null
          id?: string
          natureza_receita?: string | null
          ncm?: string | null
          nome: string
          observacao_tributaria?: string | null
          peso_saco?: number | null
          preco_custo?: number | null
          preco_prazo?: number | null
          preco_venda?: number | null
          produto_residuo_id?: string | null
          qtd_venda?: number | null
          tempo_maximo?: number | null
          tenant_id?: string | null
          tipo?: string
          unidade_medida_id?: string | null
          updated_at?: string
        }
        Update: {
          aliquota_cbs?: number | null
          aliquota_cofins?: number | null
          aliquota_ibs?: number | null
          aliquota_icms?: number | null
          aliquota_ipi?: number | null
          aliquota_is?: number | null
          aliquota_pis?: number | null
          artigo_nfe?: string | null
          ativo?: boolean | null
          cclass_trib_cbs?: string | null
          cclass_trib_ibs?: string | null
          cod_fornecedor?: string | null
          codigo?: string | null
          codigo_barras?: string | null
          conta_gerencial_id?: string | null
          created_at?: string
          cst_cbs?: string | null
          cst_cofins?: string | null
          cst_ibs?: string | null
          cst_icms?: string | null
          cst_ipi?: string | null
          cst_is?: string | null
          cst_pis?: string | null
          descricao?: string | null
          estoque_atual?: number | null
          estoque_maximo?: number | null
          estoque_minimo?: number | null
          fornecedor_id?: string | null
          granja_id?: string | null
          grupo?: string | null
          grupo_id?: string | null
          id?: string
          natureza_receita?: string | null
          ncm?: string | null
          nome?: string
          observacao_tributaria?: string | null
          peso_saco?: number | null
          preco_custo?: number | null
          preco_prazo?: number | null
          preco_venda?: number | null
          produto_residuo_id?: string | null
          qtd_venda?: number | null
          tempo_maximo?: number | null
          tenant_id?: string | null
          tipo?: string
          unidade_medida_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "produtos_conta_gerencial_id_fkey"
            columns: ["conta_gerencial_id"]
            isOneToOne: false
            referencedRelation: "sub_centros_custo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_empresa_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "clientes_fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "grupos_produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_produto_residuo_id_fkey"
            columns: ["produto_residuo_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_unidade_medida_id_fkey"
            columns: ["unidade_medida_id"]
            isOneToOne: false
            referencedRelation: "unidades_medida"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          ativo: boolean | null
          avatar_url: string | null
          created_at: string
          email: string | null
          granja_id: string | null
          id: string
          is_super_admin_original: boolean
          nome: string | null
          tenant_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          granja_id?: string | null
          id: string
          is_super_admin_original?: boolean
          nome?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean | null
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          granja_id?: string | null
          id?: string
          is_super_admin_original?: boolean
          nome?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_granja_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      rateio_recalculo_logs: {
        Row: {
          backup_data: Json | null
          created_at: string
          data_final: string
          data_inicial: string
          granja_id: string
          id: string
          observacoes: string | null
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          backup_data?: Json | null
          created_at?: string
          data_final: string
          data_inicial: string
          granja_id: string
          id?: string
          observacoes?: string | null
          status?: string
          user_id?: string | null
        }
        Update: {
          backup_data?: Json | null
          created_at?: string
          data_final?: string
          data_inicial?: string
          granja_id?: string
          id?: string
          observacoes?: string | null
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rateio_recalculo_logs_granja_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
        ]
      }
      reatribuicoes_inscricao_log: {
        Row: {
          campo: string
          created_at: string
          descricao: string | null
          desfeito_em: string | null
          id: string
          lote_id: string
          registro_id: string
          tabela: string
          tenant_id: string | null
          usuario_id: string | null
          valor_anterior: string | null
          valor_novo: string | null
        }
        ComputedFields: never
        Insert: {
          campo: string
          created_at?: string
          descricao?: string | null
          desfeito_em?: string | null
          id?: string
          lote_id: string
          registro_id: string
          tabela: string
          tenant_id?: string | null
          usuario_id?: string | null
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Update: {
          campo?: string
          created_at?: string
          descricao?: string | null
          desfeito_em?: string | null
          id?: string
          lote_id?: string
          registro_id?: string
          tabela?: string
          tenant_id?: string | null
          usuario_id?: string | null
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Relationships: []
      }
      remessas_venda: {
        Row: {
          balanceiro: string | null
          codigo: number | null
          contrato_venda_id: string
          created_at: string
          data_remessa: string
          hora_remessa: string | null
          id: string
          impureza: number | null
          kg_desconto_impureza: number | null
          kg_desconto_umidade: number | null
          kg_nota: number | null
          kg_remessa: number | null
          local_entrega_bairro: string | null
          local_entrega_cep: string | null
          local_entrega_cidade: string | null
          local_entrega_cnpj_cpf: string | null
          local_entrega_complemento: string | null
          local_entrega_ie: string | null
          local_entrega_logradouro: string | null
          local_entrega_nome: string | null
          local_entrega_numero: string | null
          local_entrega_uf: string | null
          motorista: string | null
          motorista_cpf: string | null
          nota_fiscal_id: string | null
          nota_fiscal_tentativa_id: string | null
          numero_nota_legado: string | null
          observacoes: string | null
          peso_bruto: number | null
          peso_liquido: number | null
          peso_tara: number | null
          ph: number | null
          placa: string | null
          placa_id: string | null
          preco_kg: number | null
          romaneio: number | null
          sacos: number | null
          sacos_nota: number | null
          sacos_remessa: number | null
          silo_id: string | null
          status: string | null
          tenant_id: string | null
          transportadora_id: string | null
          uf_placa: string | null
          umidade: number | null
          updated_at: string
          valor_nota: number | null
          valor_remessa: number | null
          variedade_id: string | null
        }
        ComputedFields: never
        Insert: {
          balanceiro?: string | null
          codigo?: number | null
          contrato_venda_id: string
          created_at?: string
          data_remessa: string
          hora_remessa?: string | null
          id?: string
          impureza?: number | null
          kg_desconto_impureza?: number | null
          kg_desconto_umidade?: number | null
          kg_nota?: number | null
          kg_remessa?: number | null
          local_entrega_bairro?: string | null
          local_entrega_cep?: string | null
          local_entrega_cidade?: string | null
          local_entrega_cnpj_cpf?: string | null
          local_entrega_complemento?: string | null
          local_entrega_ie?: string | null
          local_entrega_logradouro?: string | null
          local_entrega_nome?: string | null
          local_entrega_numero?: string | null
          local_entrega_uf?: string | null
          motorista?: string | null
          motorista_cpf?: string | null
          nota_fiscal_id?: string | null
          nota_fiscal_tentativa_id?: string | null
          numero_nota_legado?: string | null
          observacoes?: string | null
          peso_bruto?: number | null
          peso_liquido?: number | null
          peso_tara?: number | null
          ph?: number | null
          placa?: string | null
          placa_id?: string | null
          preco_kg?: number | null
          romaneio?: number | null
          sacos?: number | null
          sacos_nota?: number | null
          sacos_remessa?: number | null
          silo_id?: string | null
          status?: string | null
          tenant_id?: string | null
          transportadora_id?: string | null
          uf_placa?: string | null
          umidade?: number | null
          updated_at?: string
          valor_nota?: number | null
          valor_remessa?: number | null
          variedade_id?: string | null
        }
        Update: {
          balanceiro?: string | null
          codigo?: number | null
          contrato_venda_id?: string
          created_at?: string
          data_remessa?: string
          hora_remessa?: string | null
          id?: string
          impureza?: number | null
          kg_desconto_impureza?: number | null
          kg_desconto_umidade?: number | null
          kg_nota?: number | null
          kg_remessa?: number | null
          local_entrega_bairro?: string | null
          local_entrega_cep?: string | null
          local_entrega_cidade?: string | null
          local_entrega_cnpj_cpf?: string | null
          local_entrega_complemento?: string | null
          local_entrega_ie?: string | null
          local_entrega_logradouro?: string | null
          local_entrega_nome?: string | null
          local_entrega_numero?: string | null
          local_entrega_uf?: string | null
          motorista?: string | null
          motorista_cpf?: string | null
          nota_fiscal_id?: string | null
          nota_fiscal_tentativa_id?: string | null
          numero_nota_legado?: string | null
          observacoes?: string | null
          peso_bruto?: number | null
          peso_liquido?: number | null
          peso_tara?: number | null
          ph?: number | null
          placa?: string | null
          placa_id?: string | null
          preco_kg?: number | null
          romaneio?: number | null
          sacos?: number | null
          sacos_nota?: number | null
          sacos_remessa?: number | null
          silo_id?: string | null
          status?: string | null
          tenant_id?: string | null
          transportadora_id?: string | null
          uf_placa?: string | null
          umidade?: number | null
          updated_at?: string
          valor_nota?: number | null
          valor_remessa?: number | null
          variedade_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "remessas_venda_contrato_venda_id_fkey"
            columns: ["contrato_venda_id"]
            isOneToOne: false
            referencedRelation: "contratos_venda"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remessas_venda_nota_fiscal_id_fkey"
            columns: ["nota_fiscal_id"]
            isOneToOne: false
            referencedRelation: "notas_fiscais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remessas_venda_placa_id_fkey"
            columns: ["placa_id"]
            isOneToOne: false
            referencedRelation: "placas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remessas_venda_silo_id_fkey"
            columns: ["silo_id"]
            isOneToOne: false
            referencedRelation: "silos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remessas_venda_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remessas_venda_transportadora_id_fkey"
            columns: ["transportadora_id"]
            isOneToOne: false
            referencedRelation: "transportadoras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remessas_venda_variedade_id_fkey"
            columns: ["variedade_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      safras: {
        Row: {
          ano_colheita: number | null
          codigo: string | null
          created_at: string
          cultura_id: string | null
          data_fim: string | null
          data_inicio: string | null
          id: string
          is_principal: boolean
          nome: string
          status: string | null
          tenant_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ano_colheita?: number | null
          codigo?: string | null
          created_at?: string
          cultura_id?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          id?: string
          is_principal?: boolean
          nome: string
          status?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          ano_colheita?: number | null
          codigo?: string | null
          created_at?: string
          cultura_id?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          id?: string
          is_principal?: boolean
          nome?: string
          status?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "safras_cultura_id_fkey"
            columns: ["cultura_id"]
            isOneToOne: false
            referencedRelation: "culturas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "safras_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      silos: {
        Row: {
          ativo: boolean | null
          capacidade_kg: number | null
          capacidade_sacas: number | null
          codigo: string | null
          created_at: string
          granja_id: string | null
          id: string
          is_padrao: boolean
          localizacao: string | null
          nome: string
          observacoes: string | null
          tenant_id: string | null
          tipo: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          capacidade_kg?: number | null
          capacidade_sacas?: number | null
          codigo?: string | null
          created_at?: string
          granja_id?: string | null
          id?: string
          is_padrao?: boolean
          localizacao?: string | null
          nome: string
          observacoes?: string | null
          tenant_id?: string | null
          tipo?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean | null
          capacidade_kg?: number | null
          capacidade_sacas?: number | null
          codigo?: string | null
          created_at?: string
          granja_id?: string | null
          id?: string
          is_padrao?: boolean
          localizacao?: string | null
          nome?: string
          observacoes?: string | null
          tenant_id?: string | null
          tipo?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "silos_empresa_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "silos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      sub_centros_custo: {
        Row: {
          ativo: boolean | null
          centro_custo_id: string
          codigo: string
          codigo_dre: string | null
          created_at: string | null
          descricao: string
          id: string
          incide_irf: boolean | null
          tenant_id: string | null
          tipo: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          centro_custo_id: string
          codigo?: string
          codigo_dre?: string | null
          created_at?: string | null
          descricao: string
          id?: string
          incide_irf?: boolean | null
          tenant_id?: string | null
          tipo?: string | null
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          centro_custo_id?: string
          codigo?: string
          codigo_dre?: string | null
          created_at?: string | null
          descricao?: string
          id?: string
          incide_irf?: boolean | null
          tenant_id?: string | null
          tipo?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sub_centros_custo_centro_custo_id_fkey"
            columns: ["centro_custo_id"]
            isOneToOne: false
            referencedRelation: "plano_contas_gerencial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sub_centros_custo_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      tabela_umidades: {
        Row: {
          ativa: boolean | null
          created_at: string
          cultura_id: string | null
          desconto_percentual: number | null
          id: string
          melhoria_ph: number | null
          observacoes: string | null
          tenant_id: string | null
          umidade_maxima: number
          umidade_minima: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean | null
          created_at?: string
          cultura_id?: string | null
          desconto_percentual?: number | null
          id?: string
          melhoria_ph?: number | null
          observacoes?: string | null
          tenant_id?: string | null
          umidade_maxima: number
          umidade_minima: number
          updated_at?: string
        }
        Update: {
          ativa?: boolean | null
          created_at?: string
          cultura_id?: string | null
          desconto_percentual?: number | null
          id?: string
          melhoria_ph?: number | null
          observacoes?: string | null
          tenant_id?: string | null
          umidade_maxima?: number
          umidade_minima?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tabela_umidades_cultura_id_fkey"
            columns: ["cultura_id"]
            isOneToOne: false
            referencedRelation: "culturas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tabela_umidades_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          ativo: boolean | null
          bairro: string | null
          cep: string | null
          cidade: string | null
          cnpj: string | null
          codigo: string | null
          complemento: string | null
          created_at: string
          email: string | null
          id: string
          inscricao_estadual: string | null
          logo_url: string | null
          logradouro: string | null
          nome_fantasia: string | null
          numero: string | null
          razao_social: string
          telefone: string | null
          uf: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cnpj?: string | null
          codigo?: string | null
          complemento?: string | null
          created_at?: string
          email?: string | null
          id?: string
          inscricao_estadual?: string | null
          logo_url?: string | null
          logradouro?: string | null
          nome_fantasia?: string | null
          numero?: string | null
          razao_social: string
          telefone?: string | null
          uf?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean | null
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cnpj?: string | null
          codigo?: string | null
          complemento?: string | null
          created_at?: string
          email?: string | null
          id?: string
          inscricao_estadual?: string | null
          logo_url?: string | null
          logradouro?: string | null
          nome_fantasia?: string | null
          numero?: string | null
          razao_social?: string
          telefone?: string | null
          uf?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      transferencias_deposito: {
        Row: {
          codigo: number
          created_at: string
          data_transferencia: string
          granja_destino_id: string | null
          granja_origem_id: string | null
          id: string
          importado: boolean
          inscricao_destino_id: string | null
          inscricao_origem_id: string | null
          local_entrada_id: string | null
          local_saida_id: string | null
          observacoes: string | null
          produto_id: string | null
          quantidade_kg: number
          safra_id: string | null
          silo_id: string | null
          tipo: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          codigo?: number
          created_at?: string
          data_transferencia?: string
          granja_destino_id?: string | null
          granja_origem_id?: string | null
          id?: string
          importado?: boolean
          inscricao_destino_id?: string | null
          inscricao_origem_id?: string | null
          local_entrada_id?: string | null
          local_saida_id?: string | null
          observacoes?: string | null
          produto_id?: string | null
          quantidade_kg?: number
          safra_id?: string | null
          silo_id?: string | null
          tipo?: string | null
          updated_at?: string
        }
        Update: {
          codigo?: number
          created_at?: string
          data_transferencia?: string
          granja_destino_id?: string | null
          granja_origem_id?: string | null
          id?: string
          importado?: boolean
          inscricao_destino_id?: string | null
          inscricao_origem_id?: string | null
          local_entrada_id?: string | null
          local_saida_id?: string | null
          observacoes?: string | null
          produto_id?: string | null
          quantidade_kg?: number
          safra_id?: string | null
          silo_id?: string | null
          tipo?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "transferencias_deposito_granja_destino_id_fkey"
            columns: ["granja_destino_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transferencias_deposito_granja_origem_id_fkey"
            columns: ["granja_origem_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transferencias_deposito_inscricao_destino_id_fkey"
            columns: ["inscricao_destino_id"]
            isOneToOne: false
            referencedRelation: "inscricoes_produtor"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transferencias_deposito_inscricao_origem_id_fkey"
            columns: ["inscricao_origem_id"]
            isOneToOne: false
            referencedRelation: "inscricoes_produtor"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transferencias_deposito_local_entrada_id_fkey"
            columns: ["local_entrada_id"]
            isOneToOne: false
            referencedRelation: "locais_entrega"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transferencias_deposito_local_saida_id_fkey"
            columns: ["local_saida_id"]
            isOneToOne: false
            referencedRelation: "locais_entrega"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transferencias_deposito_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transferencias_deposito_safra_id_fkey"
            columns: ["safra_id"]
            isOneToOne: false
            referencedRelation: "safras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transferencias_deposito_silo_id_fkey"
            columns: ["silo_id"]
            isOneToOne: false
            referencedRelation: "silos"
            referencedColumns: ["id"]
          },
        ]
      }
      transportadoras: {
        Row: {
          ativa: boolean | null
          bairro: string | null
          cep: string | null
          cidade: string | null
          cpf_cnpj: string | null
          created_at: string
          email: string | null
          granja_id: string | null
          id: string
          inscricao_estadual: string | null
          logradouro: string | null
          motorista_cpf_padrao: string | null
          motorista_padrao: string | null
          nome: string
          numero: string | null
          placa_padrao: string | null
          rntc: string | null
          telefone: string | null
          tenant_id: string | null
          uf: string | null
          uf_placa_padrao: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean | null
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cpf_cnpj?: string | null
          created_at?: string
          email?: string | null
          granja_id?: string | null
          id?: string
          inscricao_estadual?: string | null
          logradouro?: string | null
          motorista_cpf_padrao?: string | null
          motorista_padrao?: string | null
          nome: string
          numero?: string | null
          placa_padrao?: string | null
          rntc?: string | null
          telefone?: string | null
          tenant_id?: string | null
          uf?: string | null
          uf_placa_padrao?: string | null
          updated_at?: string
        }
        Update: {
          ativa?: boolean | null
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cpf_cnpj?: string | null
          created_at?: string
          email?: string | null
          granja_id?: string | null
          id?: string
          inscricao_estadual?: string | null
          logradouro?: string | null
          motorista_cpf_padrao?: string | null
          motorista_padrao?: string | null
          nome?: string
          numero?: string | null
          placa_padrao?: string | null
          rntc?: string | null
          telefone?: string | null
          tenant_id?: string | null
          uf?: string | null
          uf_placa_padrao?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "transportadoras_granja_id_fkey"
            columns: ["granja_id"]
            isOneToOne: false
            referencedRelation: "granjas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transportadoras_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      unidades_medida: {
        Row: {
          ativa: boolean | null
          codigo: string
          created_at: string
          descricao: string
          id: string
          sigla: string | null
          tenant_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean | null
          codigo: string
          created_at?: string
          descricao: string
          id?: string
          sigla?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          ativa?: boolean | null
          codigo?: string
          created_at?: string
          descricao?: string
          id?: string
          sigla?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "unidades_medida_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      atualizar_valor_receita_ir: {
        Args: { _contrato_id: string }
        Returns: undefined
      }
      calcular_saldo_deposito: {
        Args: {
          p_inscricao_id: string
          p_produto_id: string
          p_safra_id: string
        }
        Returns: number
      }
      can_edit: { Args: { _user_id: string }; Returns: boolean }
      cleanup_tenant_data: { Args: { _tenant_id: string }; Returns: Json }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      desfazer_recalculo_rateio: {
        Args: { p_log_id: string; p_user_id: string }
        Returns: Json
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      fn_entrada_nfe_cfop_cabecalho: {
        Args: { _entrada: string }
        Returns: undefined
      }
      gerar_rateio_socios: {
        Args: { _origem_id: string; _origem_tipo: string }
        Returns: undefined
      }
      get_user_tenant_id: { Args: Record<PropertyKey, never>; Returns: string }
      granja_belongs_to_tenant: {
        Args: { _granja_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_super_admin: { Args: { _user_id: string }; Returns: boolean }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      nfe_bloquear_edicao: { Args: { p_nota_id: string }; Returns: Json }
      nfe_liberar_edicao: { Args: { p_nota_id: string }; Returns: undefined }
      proximo_numero_recibo: { Args: { _tenant: string }; Returns: string }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      recalc_conta_pagar: { Args: { _conta_id: string }; Returns: undefined }
      recalc_conta_receber: { Args: { _conta_id: string }; Returns: undefined }
      recalc_nota_fiscal_totais: {
        Args: { _nota_id: string }
        Returns: undefined
      }
      recalcular_rateios_granja: {
        Args: {
          p_data_fim: string
          p_data_inicio: string
          p_granja_id: string
          p_user_id: string
        }
        Returns: Json
      }
      seed_tenant_defaults: { Args: { _tenant_id: string }; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "operador" | "visualizador" | "gerente"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "operador", "visualizador", "gerente"],
    },
  },
} as const
