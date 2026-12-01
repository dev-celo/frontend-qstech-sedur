import { useEffect, useRef, useState } from 'react';
import { collection, query, where, orderBy, getDocs } from 'firebase/firestore';
import { FileDown } from 'lucide-react';
import { db } from '@/firebase';

const COLECAO = 'limpurb_pdfs_processo';

interface PdfItem {
  link: string;
  criadoEm?: Date;
  expireAt: Date;
}

interface Props {
  protocolo: string;
}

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
          const link: string | undefined = x.storage?.url;
          const expireAt: Date | undefined = x.expireAt?.toDate();

          if (link && expireAt && expireAt > agora) {
            lista.push({ link, criadoEm: x.createdAt?.toDate(), expireAt });
          }
        }

        if (ativo) setPdfs(lista);
      } catch (e) {
        console.error('Erro ao buscar PDFs do Limpurb:', e);
      }
    })();

    return () => {
      ativo = false;
    };
  }, [protocolo]);

  useEffect(() => {
    const fora = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener('mousedown', fora);
    return () => document.removeEventListener('mousedown', fora);
  }, []);

  if (pdfs.length === 0) return null;

  const estilo =
    'inline-flex items-center gap-1.5 text-[12px] font-semibold text-blue-600 hover:underline';

  // Um único PDF: abre direto
  if (pdfs.length === 1) {
    return (
      <a
        href={pdfs[0].link}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className={estilo}
      >
        <FileDown className="w-3.5 h-3.5" />
        Abrir PDF
      </a>
    );
  }

  // Vários PDFs: dropdown
  return (
    <div className="relative inline-flex" ref={ref} onClick={(e) => e.stopPropagation()}>
      <button type="button" onClick={() => setAberto((v) => !v)} className={estilo}>
        <FileDown className="w-3.5 h-3.5" />
        PDFs ({pdfs.length})
      </button>

      {aberto && (
        <div className="absolute bottom-full left-0 mb-1 z-50 min-w-[240px] bg-white rounded-lg shadow-xl border border-slate-100 overflow-hidden">
          {pdfs.map((pdf, i) => (
            <a
              key={i}
              href={pdf.link}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col px-3 py-2 hover:bg-slate-50 border-b border-slate-50 last:border-0"
            >
              <span className="text-xs font-medium text-slate-700">PDF {i + 1}</span>
              <span className="text-[10px] text-slate-400">
                Criado: {pdf.criadoEm?.toLocaleDateString('pt-BR') ?? 'N/A'} • Expira:{' '}
                {pdf.expireAt.toLocaleDateString('pt-BR')}
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
