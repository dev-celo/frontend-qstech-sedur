export interface DamLimpurb {
  solicitante: string;
  endereco: string | null;
  numero: string | null;
  cpf_cnpj: string;
  valor_unitario: string | null;
  unidade?: string | null;
  quantidade?: number | null;
  item: string | null;
  descricao: string | null;
  exercicio?: string | null;
  vencimento: string;
  nao_receber_apos: string | null;
  emissao: string | null;
  valor_devido: string | null;
  valor_a_pagar: string;
  arquivo?: string;
  arquivo_id?: string;
}

export interface HistoricoLimpurb {
  ordem: number;
  status: string | null;
  enviado: string | null;
  setor: string | null;
  descricao: string | null;
}

export interface ProcessoLimpurb {
  uuid: string;
  id_externo?: number | null;
  protocolo: string;
  servico: string;
  tipo_servico: 'demolicao' | 'terraplanagem' | 'construcao' | 'coleta' | null;
  situacao: string;
  criado_em: string;
  atualizado_em: string;
  data_extracao: string;
  historico?: HistoricoLimpurb[];
  qtde_documentos?: number;
  dam?: DamLimpurb | null;
  vencimento_iso?: string | null;
  erro_captura?: string;
}

export interface RelatorioLimpurb {
  id: string;
  nome_arquivo: string;
  total_processos: number;
  url: string;
  criado_em: string;
}
