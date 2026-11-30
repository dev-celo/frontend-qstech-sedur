import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeft, Loader2, Search } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { LoginButton } from '@/components/LoginButton';
import { PararAutomacaoButton } from '@/components/PararAutomacaoButton';
import { useLoginStatus } from '@/hooks/useLoginStatus';
import { getProcessosLimpurb } from '@/services/limpurbService';
import {
  alertasVencimento, estaConcluido, filtrarPorSituacao, ordenarPorVencimento, textoPrazo, type FiltroSituacao,
} from '@/lib/limpurb';

import { LimpurbCard } from '@/components/LimpurbCard';
import { LimpurbModal } from '@/components/LimpurbModal';
import type { ProcessoLimpurb } from '@/types/limpurb';

const ABAS: { valor: FiltroSituacao; rotulo: string }[] = [
  { valor: 'todos', rotulo: 'Todos' },
  { valor: 'andamento', rotulo: 'Em andamento' },
  { valor: 'concluidos', rotulo: 'Concluídos' },
];

export function DashboardLimpurb() {
  const queryClient = useQueryClient();
  const [filtro, setFiltro] = useState<FiltroSituacao>('todos');
  const [busca, setBusca] = useState('');
  const [selecionado, setSelecionado] = useState<ProcessoLimpurb | null>(null);

  const { data: login } = useLoginStatus('limpurb');
  const { data: processos = [], isLoading, isError } = useQuery({
    queryKey: ['limpurb-processos'],
    queryFn: getProcessosLimpurb,
    staleTime: 5 * 60 * 1000,
  });

  const alertas = useMemo(() => alertasVencimento(processos), [processos]);

  const lista = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const filtrados = filtrarPorSituacao(processos, filtro).filter((p) =>
      !termo || p.protocolo.includes(termo) || p.dam?.solicitante?.toLowerCase().includes(termo) || p.servico.toLowerCase().includes(termo));
    return ordenarPorVencimento(filtrados);
  }, [processos, filtro, busca]);

  const totais = {
    total: processos.length,
    andamento: processos.filter((p) => !estaConcluido(p)).length,
    concluidos: processos.filter(estaConcluido).length,
  };

  return (
    <>
      <Header />

      {login && !login.loginAtivo && (
        <div role="alert" className="flex items-center gap-3 border-b border-amber-200 bg-amber-50 px-6 py-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-500" />
          <p className="text-sm font-medium text-amber-900">
            A sessão LIMPURB expirou ou não está ativa.{' '}
            <span className="font-normal text-amber-700">É necessário fazer login novamente.</span>
          </p>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <Link to="/admin/dashboard" className="text-sm text-slate-500 hover:text-slate-700 inline-flex items-center gap-1">
              <ArrowLeft className="w-4 h-4" /> SEDUR
            </Link>
            <h1 className="text-2xl font-bold text-slate-800">LIMPURB — Viabilidade de Serviços</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <LoginButton
              sistema="limpurb"
              onLoginSuccess={() => queryClient.invalidateQueries({ queryKey: ['limpurb-login-status'] })}
            />
            <PararAutomacaoButton sistema="limpurb" />
          </div>
        </div>

        {/* Alerta de vencimento */}
        {alertas.length > 0 && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="font-semibold text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              {alertas.length} DAM(s) vencido(s) ou perto de vencer sem pagamento
            </p>
            <ul className="mt-2 space-y-1 text-sm text-red-700">
              {alertas.map(({ processo, dias }) => (
                <li key={processo.protocolo}>
                  <span className="font-mono">{processo.protocolo}</span> · {processo.dam?.solicitante} · R$ {processo.dam?.valor_a_pagar} ·{' '}
                  <strong>{textoPrazo(dias)}</strong> ({processo.dam?.vencimento})
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Resumo */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {[['Total', totais.total], ['Em andamento', totais.andamento], ['Concluídos', totais.concluidos]].map(([t, v]) => (
            <div key={t} className="rounded-xl border border-slate-100 bg-white p-3">
              <p className="text-[10px] uppercase tracking-wide text-slate-500">{t}</p>
              <p className="text-xl font-bold text-slate-700">{v}</p>
            </div>
          ))}
        </div>

        {/* Filtros */}
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            {ABAS.map((a) => (
              <button
                key={a.valor}
                onClick={() => setFiltro(a.valor)}
                className={`px-3 py-1.5 text-sm rounded-lg ${filtro === a.valor ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
              >
                {a.rotulo}
              </button>
            ))}
          </div>
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por protocolo, solicitante ou serviço..."
              className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Cards */}
        {isLoading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-emerald-500" /></div>
        ) : isError ? (
          <p className="text-sm text-red-600">Não foi possível carregar os processos da LIMPURB.</p>
        ) : lista.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-400">Nenhum processo</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {lista.map((p) => (
              <LimpurbCard key={p.protocolo} processo={p} onClick={() => setSelecionado(p)} />
            ))}
          </div>
        )}
      </div>


      <LimpurbModal processo={selecionado} onClose={() => setSelecionado(null)} />
      <Footer />
    </>
  );
}
