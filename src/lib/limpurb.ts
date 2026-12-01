import type { ProcessoLimpurb } from '@/types/limpurb';

export type FiltroSituacao = 'todos' | 'andamento' | 'concluidos' | 'vencidos';

export const DIAS_ALERTA = 3;

export const ROTULO_TIPO: Record<string, string> = {
  demolicao: 'Demolição',
  terraplanagem: 'Terraplanagem',
  construcao: 'Construção',
  coleta: 'Coleta',
};

export const estaConcluido = (p: ProcessoLimpurb) => /conclu[ií]do/i.test(p.situacao);
export const estaPago = (p: ProcessoLimpurb) => estaConcluido(p);
export const rotuloTipo = (p: ProcessoLimpurb) => (p.tipo_servico && ROTULO_TIPO[p.tipo_servico]) || p.servico.replace(/^LIMPURB - Viabilidade de Serviços:\s*/i, '');

export function diasParaVencer(p: ProcessoLimpurb, hoje = new Date()): number | null {
  if (!p.vencimento_iso) return null;
  const venc = new Date(`${p.vencimento_iso}T00:00:00`);
  const base = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  return Math.round((venc.getTime() - base.getTime()) / 86_400_000);
}

export function alertasVencimento(processos: ProcessoLimpurb[], limite = DIAS_ALERTA) {
  return processos
    .filter((p) => p.dam && !estaPago(p))
    .map((p) => ({ processo: p, dias: diasParaVencer(p) }))
    .filter((x): x is { processo: ProcessoLimpurb; dias: number } => x.dias !== null && x.dias <= limite)
    .sort((a, b) => a.dias - b.dias);
}

export const estaVencido = (p: ProcessoLimpurb) => {
  if (!p.dam || estaPago(p)) return false;
  const dias = diasParaVencer(p);
  return dias !== null && dias < 0;
};

export function filtrarPorSituacao(processos: ProcessoLimpurb[], filtro: FiltroSituacao) {
  if (filtro === 'concluidos') return processos.filter(estaConcluido);
  if (filtro === 'andamento') return processos.filter((p) => !estaConcluido(p));
  if (filtro === 'vencidos') return processos.filter(estaVencido);
  return processos;
}

export const ordenarPorVencimento = (processos: ProcessoLimpurb[]) => [...processos].sort((a, b) => (a.vencimento_iso ?? '9999').localeCompare(b.vencimento_iso ?? '9999'));

export function textoPrazo(dias: number | null) {
  if (dias === null) return '—';
  if (dias < 0) return `Vencido há ${-dias} dia(s)`;
  if (dias === 0) return 'Vence hoje';
  return `Vence em ${dias} dia(s)`;
}

export function formatarDataHora(iso?: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  const txt = d.toLocaleString('pt-BR', { timeZone: 'America/Bahia', hour12: false });
  return txt.replace(', ', ' às ').toUpperCase();
}

export function classesStatus(status?: string | null) {
  const s = (status ?? '').toLowerCase();
  if (s.includes('conclu')) return 'bg-emerald-50 text-emerald-600 border-emerald-200';
  if (s.includes('andamento')) return 'bg-amber-50 text-amber-600 border-amber-200';
  if (s.includes('restitu')) return 'bg-cyan-50 text-cyan-600 border-cyan-200';
  if (s.includes('solicit')) return 'bg-blue-50 text-blue-600 border-blue-200';
  return 'bg-slate-50 text-slate-600 border-slate-200';
}

const timestamp = (iso?: string | null) => {
  const t = iso ? new Date(iso).getTime() : 0;
  return Number.isNaN(t) ? 0 : t;
};

export const ordenarPorMaisRecente = (processos: ProcessoLimpurb[]) => [...processos].sort((a, b) => timestamp(b.atualizado_em) - timestamp(a.atualizado_em));

const diaBahia = (d: Date) => d.toLocaleDateString('pt-BR', { timeZone: 'America/Bahia' });

export function ehHoje(iso?: string | null) {
  if (!iso) return false;
  const d = new Date(iso);
  return !Number.isNaN(d.getTime()) && diaBahia(d) === diaBahia(new Date());
}

export function dataInicio(p: ProcessoLimpurb): number | null {
  const doHistorico = (p.historico ?? []).map((h) => timestamp(h.enviado)).filter((t) => t > 0);
  if (doHistorico.length) return Math.min(...doHistorico);
  const criado = timestamp(p.criado_em);
  return criado > 0 ? criado : null;
}

const diaIsoBahia = (ts: number) => new Date(ts).toLocaleDateString('en-CA', { timeZone: 'America/Bahia' });

export function filtrarPorPeriodo(processos: ProcessoLimpurb[], de: string, ate: string) {
  if (!de && !ate) return processos;
  return processos.filter((p) => {
    const inicio = dataInicio(p);
    if (!inicio) return false;
    const dia = diaIsoBahia(inicio);
    if (de && dia < de) return false;
    if (ate && dia > ate) return false;
    return true;
  });
}
