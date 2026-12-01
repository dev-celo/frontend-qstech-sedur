import { useEffect, useRef, useState } from 'react';
import { collection, query, where, orderBy, getDocs } from 'firebase/firestore';
import { FileDown, ChevronDown, ExternalLink } from 'lucide-react';
import { db } from '@/firebase';

const COLECAO = 'limpurb_pdfs_processo';

interface PdfItem {
  link: string;
  criadoEm?: Date;
  expireAt: Date;
}

interface Props { protocolo: string; }

export function LimpurbPdfButton({ protocolo }: Props) {
  const [pdfs, setPdfs] = useState<PdfItem[]>([]);
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let ativo = true;

    (async () => {
      try {
        const q = query(
          collection(db, COLECAO),
          where('numero_processo', '==', protocolo),
          orderBy('createdAt', 'desc')
        );
        const snap = await getDocs(q);
        const agora = new Date();
        const lista: PdfItem[] = [];

        for (const d of snap.docs) {
          const x = d.data();
          console.log('[LIMPURB PDF] Documento encontrado:', {
            id: d.id,
            protocoloBuscado: protocolo,
            protocoloEncontrado: x.numero_processo,
            storage: x.storage,
            expireAt: x.expireAt?.toDate(),
          });
          const link: string | undefined = x.storage?.url;
          const expireAt: Date | undefined = x.expireAt?.toDate();

          if (link && expireAt && expireAt > agora) {
            console.log('[LIMPURB PDF] Link válido:', link);
            lista.push({
              link,
              criadoEm: x.createdAt?.toDate(),
              expireAt,
            });
          } else {
            console.warn('[LIMPURB PDF] Documento ignorado:', {
              temLink: !!link,
              temExpiracao: !!expireAt,
              expirado: expireAt ? expireAt <= agora : null,
            });
          }
        }

        if (ativo) setPdfs(lista);
      } catch (e) { console.error('Erro ao buscar PDFs do Limpurb:', e); }
    })();

    return () => { ativo = false; };
  }, [protocolo]);

  useEffect(() => {
    if (!aberto) return;

    const fora = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setAberto(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(false); };

    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', fora);
      document.removeEventListener('keydown', esc);
    };
  }, [aberto]);

  if (pdfs.length === 0) return null;

  return (
    <div
      ref={ref}
      className="relative inline-block"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={aberto}
        className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-blue-600 hover:underline"
      >
        <FileDown className="w-3.5 h-3.5" />
        {pdfs.length === 1 ? 'PDF' : `PDFs (${pdfs.length})`}
        <ChevronDown
          className={`w-3 h-3 transition-transform ${aberto ? 'rotate-180' : ''}`}
        />
      </button>

      {aberto && (
        <div
          role="menu"
          className="absolute bottom-full left-0 mb-1 z-50 min-w-[240px] max-h-60 overflow-y-auto bg-white rounded-lg shadow-xl border border-slate-100 p-1 space-y-1"
        >
          {pdfs.map((pdf, i) => (
            <a
              key={pdf.link}
              role="menuitem"
              href={pdf.link}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setAberto(false)}
              className="flex items-center justify-between gap-3 px-3 py-2 rounded-md border border-slate-100 hover:bg-blue-50 hover:border-blue-200 transition-colors"
            >
              <span className="flex flex-col">
                <span className="text-xs font-semibold text-slate-700">
                  PDF {pdfs.length - i}
                  {i === 0 && (
                    <span className="ml-1.5 text-[9px] font-semibold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full">
                      mais recente
                    </span>
                  )}
                </span>
                <span className="text-[10px] text-slate-400">
                  Criado: {pdf.criadoEm?.toLocaleDateString('pt-BR') ?? 'N/A'} • Expira:{' '}
                  {pdf.expireAt.toLocaleDateString('pt-BR')}
                </span>
              </span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
