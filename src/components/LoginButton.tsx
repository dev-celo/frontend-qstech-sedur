/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useRef } from 'react';
import { LogIn, Loader2, CheckCircle, AlertCircle, Info } from 'lucide-react';
import { api, type Sistema } from '@/services/api';

interface LoginButtonProps {
  sistema?: Sistema;
  onLoginSuccess?: () => void;
}

const TEXTOS: Record<Sistema, { nome: string; aguardando: string }> = {
  sedur: { nome: 'SEDUR', aguardando: 'Aguardando autenticação na SEDUR...' },
  limpurb: { nome: 'LIMPURB', aguardando: 'Aguardando autenticação no Salvador Digital...' },
};

export function LoginButton({ sistema = 'sedur', onLoginSuccess }: LoginButtonProps) {
  const textos = TEXTOS[sistema];
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error' | 'info'>('idle');
  const [message, setMessage] = useState('');
  const [sessaoInfo, setSessaoInfo] = useState<any>(null);

  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (pollingRef.current) clearInterval(pollingRef.current); }, []);

  useEffect(() => {
    if (status !== 'idle' && status !== 'processing') {
      const timer = setTimeout(() => { setStatus('idle'); setMessage(''); }, 3000);
      return () => clearTimeout(timer);
    }
  }, [status]);

  useEffect(() => { verificarSessao(); }, [sistema]);

  const verificarSessao = async () => {
    try {
      const info = await api.atualizarStatusSessaoLocal(sistema);
      setSessaoInfo(info);

      if (info.valida) {
        setStatus('success');
        setMessage('✅ Sessão válida');
      } else if (info.existe && info.expirada) {
        setStatus('info');
        setMessage('⚠️ Sessão expirada. Faça login novamente.');
      }
    } catch (error) {
      console.error(`Erro ao verificar sessão ${sistema}:`, error);
    }
  };

  const pararPolling = () => {
    if (pollingRef.current) { clearInterval(pollingRef.current); pollingRef.current = null; }
  };

  const handleLogin = async () => {
    pararPolling();
    setLoading(true);
    setStatus('processing');
    setMessage('Iniciando login...');

    const API_URL_LOGIN = import.meta.env.VITE_API_URL_LOGIN?.replace(/\/$/, '');
    const VITE_API_URL_LOGIN_TESTE = import.meta.env.VITE_API_URL_LOGIN_TESTE?.replace(/\/$/, '');
    const loginWindow = window.open('', '_blank', 'width=500,height=800');

    try {
      const result = await api.login(sistema); // 429 = já existe um login em andamento

      if (result.success && result.vncToken) {
        setStatus('processing');
        setMessage(textos.aguardando);

        let loginUrl = API_URL_LOGIN;
        if (API_URL_LOGIN) {
          const health = await api.healthCheck();
          if (!health) {
            console.warn('⚠️ Servidor principal indisponível. Usando servidor de teste.');
            loginUrl = VITE_API_URL_LOGIN_TESTE;
          }
        }

        if (!loginUrl) throw new Error('Nenhuma URL de servidor foi configurada.');
        if (loginWindow) {
          loginWindow.location.href = `${loginUrl}/vnc-assets/vnc.html?autoconnect=true&quality=2&compression=9&path=/vnc-ws?token=${result.vncToken}`;
        }

        aguardarLoginConcluir(loginWindow);
      } else {
        throw new Error(result.error || 'Login não retornou token');
      }
    } catch (err: any) {
      console.error('❌ Erro:', err);
      setStatus('error');
      setMessage(err.message);
      loginWindow?.close();
    } finally {
      setLoading(false);
    }
  };

  const aguardarLoginConcluir = (loginWindow: Window | null) => {
    const INTERVALO_MS = 4000;
    const TIMEOUT_MS = 10 * 60 * 1000;
    const inicio = Date.now();

    pollingRef.current = setInterval(async () => {
      if (Date.now() - inicio > TIMEOUT_MS) {
        pararPolling();
        setStatus('error');
        setMessage('Tempo esgotado aguardando o login.');
        return;
      }

      try {
        const info = await api.atualizarStatusSessaoLocal(sistema);
        setSessaoInfo(info);

        const atualizadaAgora = info.atualizado_em ? new Date(info.atualizado_em).getTime() > inicio : false;

        if (info.valida && atualizadaAgora) {
          pararPolling();
          setStatus('success');
          setMessage('✅ Login realizado com sucesso! A extração rodará automaticamente.');
          loginWindow?.close();
          onLoginSuccess?.();
        }
      } catch (err) {
        console.error('Erro no polling de sessão:', err);
      }
    }, INTERVALO_MS);
  };

  const balao = (cor: 'blue' | 'green' | 'red' | 'yellow', icone: React.ReactNode) => (
    <div className={`absolute top-full mt-2 right-0 w-80 bg-${cor}-50 p-3 rounded-lg shadow-lg border border-${cor}-200 z-50 animate-fade-in`}>
      <p className={`text-sm text-${cor}-700 flex items-center gap-2`}>{icone}{message}</p>
    </div>
  );

  return (
    <div className="relative">
      <button
        onClick={handleLogin}
        disabled={loading}
        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" />
          : sessaoInfo?.valida ? <CheckCircle className="w-4 h-4" />
            : <LogIn className="w-4 h-4" />}
        <span>
          {loading ? 'Aguardando...' : sessaoInfo?.valida ? `${textos.nome}: sessão ativa` : `Login Gov.br (${textos.nome})`}
        </span>
      </button>

      {status === 'processing' && balao('blue', <Loader2 className="w-4 h-4 animate-spin" />)}
      {status === 'success' && balao('green', <CheckCircle className="w-4 h-4" />)}
      {status === 'error' && balao('red', <AlertCircle className="w-4 h-4" />)}
      {status === 'info' && balao('yellow', <Info className="w-4 h-4" />)}
    </div>
  );
}
