import Link from 'next/link';
import { Scissors, QrCode, ShieldCheck, BarChart3 } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="flex-1 flex flex-col justify-center p-6 space-y-6">
      <div className="text-center space-y-2">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto">
          <Scissors className="w-7 h-7 text-amber-400" />
        </div>
        <h1 className="text-2xl font-black text-white">BarberPass SaaS</h1>
        <p className="text-xs text-zinc-400">Accesos directos a la barbería semilla (Barbería El Patrón)</p>
      </div>

      <div className="space-y-3">
        <Link href="/b/el-patron" className="block p-4 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-amber-500/50 transition">
          <p className="font-bold text-amber-400 text-sm">1. Vista Cliente (Registro QR Espejo)</p>
          <p className="text-xs text-zinc-500 mt-0.5">/b/el-patron</p>
        </Link>
        <Link href="/b/el-patron/barbero" className="block p-4 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-amber-500/50 transition">
          <p className="font-bold text-white text-sm flex items-center gap-2"><QrCode className="w-4 h-4 text-amber-400" /> 2. Terminal Barbero (PIN: 1111 o 2222)</p>
          <p className="text-xs text-zinc-500 mt-0.5">/b/el-patron/barbero</p>
        </Link>
        <Link href="/b/el-patron/admin" className="block p-4 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-amber-500/50 transition">
          <p className="font-bold text-white text-sm flex items-center gap-2"><BarChart3 className="w-4 h-4 text-emerald-400" /> 3. Panel Dueño (PIN: 1234)</p>
          <p className="text-xs text-zinc-500 mt-0.5">/b/el-patron/admin</p>
        </Link>
        <Link href="/superadmin" className="block p-4 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-amber-500/50 transition">
          <p className="font-bold text-white text-sm flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-zinc-400" /> 4. Super Admin SaaS</p>
          <p className="text-xs text-zinc-500 mt-0.5">/superadmin</p>
        </Link>
      </div>
    </div>
  );
}
