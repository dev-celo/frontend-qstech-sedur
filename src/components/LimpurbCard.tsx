import { Hash, FileText, CalendarClock, Wrench } from 'lucide-react';
import type { ProcessoLimpurb } from '@/types/limpurb';
import { diasParaVencer, ehHoje, estaPago, rotuloTipo, textoPrazo } from '@/lib/limpurb';
import { LimpurbPdfButton } from '@/components/LimpurbPdfButton';

interface Props {
  processo: ProcessoLimpurb;
  onClick: () => void;
}

export function LimpurbCard({ processo: p, onClick }: Props) {
  const dias = diasParaVencer(p);
  const temDam = !!p.dam;
  const pago = temDam && estaPago(p);
  const urgente = temDam && !pago && dias !== null && dias <= 3;
  const hoje = ehHoje(p.atualizado_em);
  const nome = p.dam?.solicitante;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) onClick();
      }}
      className={`cursor-pointer text-left w-full bg-white rounded-3xl border p-5 space-y-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${urgente ? 'border-red-300 bg-red-50/40' : 'border-slate-200/70'
        }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400">
          <Hash className="w-3.5 h-3.5" />
          {p.protocolo}
        </span>
        <div className="flex items-center gap-2">
          {hoje && (
            <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-50 border border-red-100">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
              <span className="text-[10px] font-semibold text-red-600">HOJE</span>
            </span>
          )}
          {temDam && (
            <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${pago ? 'bg-emerald-50 text-emerald-700' : urgente ? 'bg-red-100 text-red-700' : 'bg-amber-50 text-amber-700'}`}>
              {pago ? 'Pago' : 'Não pago'}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-baseline gap-2 min-w-0">
        <span className="flex items-center gap-2 text-[15px] font-bold text-slate-800 shrink-0">
          <Wrench className="w-4 h-4 text-slate-300" />
          {rotuloTipo(p)}
        </span>
        {nome && (
          <span title={nome} className="truncate text-[13px] font-medium text-slate-500">
            {nome}
          </span>
        )}
      </div>

      <div className="space-y-2 pt-3 border-t border-slate-100 text-[12px]">
        <div className="flex items-center gap-2 text-slate-500">
          <FileText className="w-3.5 h-3.5 text-slate-300 shrink-0" />
          <span className="font-mono">{p.dam?.cpf_cnpj ?? '—'}</span>
        </div>
        <div className="flex items-center gap-2 text-slate-500">
          <CalendarClock className="w-3.5 h-3.5 text-slate-300 shrink-0" />
          <span>Vencimento: <strong className="text-slate-700">{p.dam?.vencimento ?? '—'}</strong></span>
        </div>
        {temDam && !pago && (
          <p className={`text-[11px] font-semibold ${urgente ? 'text-red-600' : 'text-slate-400'}`}>{textoPrazo(dias)}</p>
        )}
      </div>

      <LimpurbPdfButton protocolo={p.protocolo} />
    </div>
  );
}
