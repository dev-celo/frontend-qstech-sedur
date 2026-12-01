import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/firebase';
import { authFetch } from '@/services/api';
import type { ProcessoLimpurb } from '@/types/limpurb';


export async function getProcessosLimpurb(): Promise<ProcessoLimpurb[]> {
  const snap = await getDocs(collection(db, 'limpurb_processos'));
  return snap.docs.map((d) => d.data() as ProcessoLimpurb);
}

export async function abrirPdfLimpurb(protocolo: string) {
  const janela = window.open('', '_blank');
  try {
    const res = await authFetch(`/api/limpurb/pdf/${encodeURIComponent(protocolo)}`);
    if (!res.ok) throw new Error(`Erro ${res.status} ao gerar o PDF`);

    const url = URL.createObjectURL(await res.blob());
    if (janela) janela.location.href = url;
    else window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (e) {
    janela?.close();
    throw e;
  }
}
