import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/firebase';
import type { ProcessoLimpurb } from '@/types/limpurb';

export async function getProcessosLimpurb(): Promise<ProcessoLimpurb[]> {
  const snap = await getDocs(collection(db, 'limpurb_processos'));
  return snap.docs.map((d) => d.data() as ProcessoLimpurb);
}
