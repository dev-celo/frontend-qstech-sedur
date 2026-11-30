import type { ProcessoLimpurb } from '@/types/limpurb';

export type FiltroSituacao = 'todos' | 'andamento' | 'concluidos';

export const DIAS_ALERTA = 3;

// ASSUMIDO: concluído = situação "Concluído" ("Restituído" conta como em andamento)
export const estaConcluido = (p: ProcessoLimpurb) => /conclu[ií]do/i.test(p.situacao);

// ASSUMIDO: pago = processo concluído. Troque quando a regra real for definida.
export const estaPago = (p: ProcessoLimpurb) => estaConcluido(p);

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

export function filtrarPorSituacao(processos: ProcessoLimpurb[], filtro: FiltroSituacao) {
  if (filtro === 'concluidos') return processos.filter(estaConcluido);
  if (filtro === 'andamento') return processos.filter((p) => !estaConcluido(p));
  return processos;
}

// Ordena por vencimento (sem vencimento vai para o fim)
export const ordenarPorVencimento = (processos: ProcessoLimpurb[]) =>
  [...processos].sort((a, b) => (a.vencimento_iso ?? '9999').localeCompare(b.vencimento_iso ?? '9999'));

export function textoPrazo(dias: number | null) {
  if (dias === null) return '—';
  if (dias < 0) return `Vencido há ${-dias} dia(s)`;
  if (dias === 0) return 'Vence hoje';
  return `Vence em ${dias} dia(s)`;
}
