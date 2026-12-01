import { useEffect, useState } from 'react';
import { X, FileDown, Loader2 } from 'lucide-react';
import type { ProcessoLimpurb } from '@/types/limpurb';
import { classesStatus, diasParaVencer, estaPago, formatarDataHora, rotuloTipo, textoPrazo } from '@/lib/limpurb';

import { abrirPdfLimpurb } from '@/services/limpurbService';
import { dataInicio } from '@/lib/limpurb';

interface Props {
  processo: ProcessoLimpurb | null;
  onClose: () => void;
}

const Campo = ({ rotulo, valor }: { rotulo: string; valor?: string | number | null }) => (
  <div>
    <p className="text-[10px] uppercase tracking-wide text-slate-400">{rotulo}</p>
    <p className="text-sm font-medium text-slate-700 break-words">{valor || '—'}</p>
  </div>
);

export function LimpurbModal({ processo: p, onClose }: Props) {
  const [gerando, setGerando] = useState(false);
  const [erroPdf, setErroPdf] = useState('');

  const abrirPdf = async () => {
    if (!p) return;
    setGerando(true);
    setErroPdf('');
    try {
      await abrirPdfLimpurb(p.protocolo);
    } catch (e: any) {
      setErroPdf(e.message || 'Não foi possível gerar o PDF.');
    } finally {
      setGerando(false);
    }
  };

  useEffect(() => {
    if (!p) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [p, onClose]);

  if (!p) return null;

  const dam = p.dam;
  const pago = !!dam && estaPago(p);
  const dias = diasParaVencer(p);
  const historico = [...(p.historico ?? [])].sort((a, b) => a.ordem - b.ordem);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-100 bg-white p-5">
          <div>
            <p className="font-mono text-xs text-slate-400">{p.protocolo}</p>
            <h2 className="text-lg font-bold text-slate-800">{rotuloTipo(p)}</h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={abrirPdf}
              disabled={gerando}
              className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
            >
              {gerando ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
              Abrir PDF
            </button>
            <button onClick={onClose} aria-label="Fechar" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {erroPdf && <p className="px-5 pt-3 text-xs text-red-600">{erroPdf}</p>}

        <div className="space-y-6 p-5">
          {/* Dados gerais */}
          <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Campo rotulo="Protocolo" valor={p.protocolo} />
            <Campo rotulo="CPF / CNPJ" valor={dam?.cpf_cnpj} />
            <Campo rotulo="Tipo de serviço" valor={rotuloTipo(p)} />
            <Campo rotulo="Situação" valor={p.situacao} />
            <Campo rotulo="Solicitante" valor={dam?.solicitante} />
            <Campo rotulo="Endereço" valor={dam ? `${dam.endereco ?? ''}${dam.numero ? `, ${dam.numero}` : ''}` : null} />
            <Campo rotulo="Criado em" valor={formatarDataHora(p.criado_em)} />
            <Campo rotulo="Atualizado em" valor={formatarDataHora(p.atualizado_em)} />
            <Campo rotulo="Iniciado em" valor={formatarDataHora(dataInicio(p) ? new Date(dataInicio(p)!).toISOString() : null)} />
          </section>

          {/* DAM */}
          <section>
            <h3 className="mb-3 text-sm font-semibold text-slate-700">DAM</h3>
            {!dam ? (
              <p className="text-sm text-slate-400">Nenhum DAM encontrado para este processo.</p>
            ) : (
              <div className="space-y-4 rounded-xl border border-slate-100 bg-slate-50/60 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${pago ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                    {pago ? 'Pago' : 'Não pago'}
                  </span>
                  {!pago && <span className="text-xs font-medium text-slate-500">{textoPrazo(dias)}</span>}
                </div>
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                  <Campo rotulo="Vencimento" valor={dam.vencimento} />
                  <Campo rotulo="Não receber após" valor={dam.nao_receber_apos} />
                  <Campo rotulo="Emissão" valor={dam.emissao} />
                  <Campo rotulo="Exercício" valor={dam.exercicio} />
                  <Campo rotulo="Valor unitário" valor={dam.valor_unitario && `R$ ${dam.valor_unitario}`} />
                  <Campo rotulo="Valor devido" valor={dam.valor_devido && `R$ ${dam.valor_devido}`} />
                  <Campo rotulo="Valor a pagar" valor={dam.valor_a_pagar && `R$ ${dam.valor_a_pagar}`} />
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <Campo rotulo="Item" valor={dam.item} />
                  <Campo rotulo="Descrição" valor={dam.descricao} />
                </div>
              </div>
            )}
          </section>

          {/* Histórico */}
          <section>
            <h3 className="mb-3 text-sm font-semibold text-slate-700">Histórico</h3>
            {historico.length === 0 ? (
              <p className="text-sm text-slate-400">Sem histórico.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 uppercase text-slate-600">
                      <th className="p-3 text-center font-medium">Ordem</th>
                      <th className="p-3 text-center font-medium">Status</th>
                      <th className="p-3 text-center font-medium">Enviado</th>
                      <th className="p-3 text-center font-medium">Descrição</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historico.map((h) => (
                      <tr key={h.ordem} className="border-b border-slate-100 align-middle">
                        <td className="p-3 text-center text-slate-600">{h.ordem}</td>
                        <td className="p-3 text-center">
                          <span className={`inline-block rounded-full border px-3 py-1 text-[11px] font-medium ${classesStatus(h.status)}`}>
                            {h.status ?? '—'}
                          </span>
                        </td>
                        <td className="p-3 text-center text-slate-600">{formatarDataHora(h.enviado)}</td>
                        <td className="whitespace-pre-line p-3 text-center uppercase text-slate-700">{h.descricao ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
