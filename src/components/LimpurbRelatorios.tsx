import { useEffect, useState } from 'react';
import { FileDown, Loader2 } from 'lucide-react';
import type { RelatorioLimpurb } from '@/types/limpurb';
import { formatarDataHora } from '@/lib/limpurb';
import { abrirRelatorioLimpurb, listarRelatoriosLimpurb } from '@/services/limpurbService';

export function LimpurbRelatorios() {
  const [relatorios, setRelatorios] = useState<RelatorioLimpurb[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let ativo = true;
    listarRelatoriosLimpurb()
      .then((r) => ativo && setRelatorios(r))
      .catch((e) => ativo && setErro(e.message || 'Não foi possível carregar os relatórios.'))
      .finally(() => ativo && setCarregando(false));
    return () => { ativo = false; };
  }, []);

  return (
    <section className="rounded-xl border border-slate-100 bg-white p-4">
      <h3 className="mb-3 text-sm font-semibold text-slate-700">Relatórios gerados</h3>

      {carregando && <Loader2 className="h-4 w-4 animate-spin text-slate-400" />}
      {erro && <p className="text-xs text-red-600">{erro}</p>}
      {!carregando && !erro && relatorios.length === 0 && (
        <p className="text-sm text-slate-400">Nenhum relatório gerado ainda.</p>
      )}

      <ul className="divide-y divide-slate-100">
        {relatorios.map((r) => (
          <li key={r.id} className="flex items-center justify-between gap-4 py-2">
            <div>
              <p className="text-sm font-medium text-slate-700">{formatarDataHora(r.criado_em)}</p>
              <p className="text-xs text-slate-400">{r.total_processos} processo(s) com movimentação</p>
            </div>
            <button
              onClick={() => abrirRelatorioLimpurb(r.url)}
              className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-700 hover:bg-emerald-100"
            >
              <FileDown className="h-4 w-4" />
              Abrir PDF
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
