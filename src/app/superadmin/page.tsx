'use client';

import { useState } from 'react';
import { ShieldCheck, Plus, Store, Power } from 'lucide-react';
import { obtenerDatosSuperAdmin, toggleSuscripcionBarberia, crearNuevaBarberia } from '@/app/actions';

export default function SuperAdminPage() {
  const [password, setPassword] = useState('');
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');

  const [nombre, setNombre] = useState('');
  const [slug, setSlug] = useState('');
  const [pinDueno, setPinDueno] = useState('1234');
  const [precioCorte, setPrecioCorte] = useState('90');

  const cargar = async (pass: string) => {
    const res = await obtenerDatosSuperAdmin(pass);
    if (!res.ok) { setError(res.error || 'Error'); return; }
    setError('');
    setData(res);
  };

  const handleToggle = async (id: string, activa: boolean) => { await toggleSuscripcionBarberia(password, id, !activa); cargar(password); };

  const handleCrear = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await crearNuevaBarberia(password, { nombre, slug, pin_dueno: pinDueno, precio_corte: Number(precioCorte), meta_sellos: 8 });
    if (res.ok) { setNombre(''); setSlug(''); cargar(password); }
    else { alert(res.error); }
  };

  if (!data) {
    return (
      <div className="flex-1 flex flex-col justify-center p-6">
        <form onSubmit={(e) => { e.preventDefault(); cargar(password); }} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-amber-400 font-bold"><ShieldCheck className="w-5 h-5" /><h1>Super Admin SaaS</h1></div>
          <input type="password" required placeholder="Contraseña Maestra" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white" />
          {error && <p className="text-xs text-red-400">{error}</p>}
          <button className="w-full bg-amber-500 text-zinc-950 font-bold py-3 rounded-xl">Acceder</button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex-1 p-5 space-y-6 pb-12">
      <h1 className="text-xl font-extrabold text-white flex items-center gap-2"><ShieldCheck className="w-6 h-6 text-amber-400" /> Control Global SaaS</h1>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-zinc-900 border border-zinc-800 p-3 rounded-2xl">
          <p className="text-xl font-black text-white">{data.metricas.activas}/{data.metricas.totalBarberias}</p>
          <p className="text-[10px] text-zinc-400 uppercase">Barberías</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 p-3 rounded-2xl">
          <p className="text-xl font-black text-amber-400">{data.metricas.totalClientes}</p>
          <p className="text-[10px] text-zinc-400 uppercase">Clientes</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 p-3 rounded-2xl">
          <p className="text-xl font-black text-emerald-400">{data.metricas.totalCortes}</p>
          <p className="text-[10px] text-zinc-400 uppercase">Cortes Totales</p>
        </div>
      </div>

      <form onSubmit={handleCrear} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5"><Plus className="w-4 h-4 text-amber-400" /> Alta de Nueva Barbería</h2>
        <div className="grid grid-cols-2 gap-2">
          <input type="text" required placeholder="Nombre (Ej. Kings Barber)" value={nombre} onChange={(e) => setNombre(e.target.value)} className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white" />
          <input type="text" required placeholder="slug-url" value={slug} onChange={(e) => setSlug(e.target.value)} className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white" />
          <input type="text" maxLength={4} required placeholder="PIN Dueño (1234)" value={pinDueno} onChange={(e) => setPinDueno(e.target.value)} className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white" />
          <input type="number" required placeholder="Ticket MXN (90)" value={precioCorte} onChange={(e) => setPrecioCorte(e.target.value)} className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white" />
        </div>
        <button className="w-full bg-amber-500 text-zinc-950 font-bold py-2.5 rounded-xl text-xs">Crear Barbería</button>
      </form>

      <div className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5"><Store className="w-4 h-4 text-amber-400" /> Suscripciones Activas</h2>
        {data.barberias.map((b: any) => (
          <div key={b.id} className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex items-center justify-between">
            <div>
              <p className="font-bold text-sm text-white">{b.nombre}</p>
              <p className="text-xs text-zinc-500">/b/{b.slug} • PIN Dueño: {b.pin_dueno} • ${b.precio_corte} MXN</p>
            </div>
            <button onClick={() => handleToggle(b.id, b.activa)} className={`p-2.5 rounded-xl border transition ${b.activa ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400' : 'bg-red-500/15 border-red-500/40 text-red-400'}`}>
              <Power className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
