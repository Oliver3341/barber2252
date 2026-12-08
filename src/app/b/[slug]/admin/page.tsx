'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { TrendingUp, Scissors, Users, UserPlus, Lock, Gift, Clock } from 'lucide-react';
import { obtenerDatosAdminBarberia, crearBarbero, toggleEstadoBarbero } from '@/app/actions';

export default function PanelDuenoPage() {
  const { slug } = useParams<{ slug: string }>();

  const [pinDueno, setPinDueno] = useState('');
  const [autenticado, setAutenticado] = useState(false);
  const [periodo, setPeriodo] = useState<'dia' | 'semana' | 'mes'>('semana');
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');

  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoPin, setNuevoPin] = useState('');

  const cargarPanel = async (pinActual: string, filtroPeriodo: 'dia' | 'semana' | 'mes') => {
    const res = await obtenerDatosAdminBarberia(slug, pinActual, filtroPeriodo);
    if (!res.ok) { setError(res.error || 'Error de acceso'); return; }
    setError('');
    setData(res);
    setAutenticado(true);
  };

  const handleLogin = (e: React.FormEvent) => { e.preventDefault(); cargarPanel(pinDueno, periodo); };
  const handleCambioPeriodo = (nuevoPeriodo: 'dia' | 'semana' | 'mes') => { setPeriodo(nuevoPeriodo); cargarPanel(pinDueno, nuevoPeriodo); };

  const handleAgregarBarbero = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await crearBarbero(slug, pinDueno, nuevoNombre, nuevoPin);
    if (res.ok) { setNuevoNombre(''); setNuevoPin(''); cargarPanel(pinDueno, periodo); }
    else { alert(res.error); }
  };

  const handleToggleBarbero = async (barberoId: string, activo: boolean) => {
    await toggleEstadoBarbero(slug, pinDueno, barberoId, !activo);
    cargarPanel(pinDueno, periodo);
  };

  if (!autenticado) {
    return (
      <div className="flex-1 flex flex-col justify-center p-6">
        <form onSubmit={handleLogin} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-amber-400 font-bold"><Lock className="w-5 h-5" /><h1>Panel de Administración</h1></div>
          <p className="text-xs text-zinc-400">Ingresa el PIN de dueño para ver métricas y gestionar barberos.</p>
          <input type="password" inputMode="numeric" maxLength={4} required placeholder="PIN Dueño" value={pinDueno} onChange={(e) => setPinDueno(e.target.value.replace(/\D/g, '').slice(0, 4))} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-center text-2xl tracking-[0.5em] text-white focus:border-amber-500 focus:outline-none" />
          {error && <p className="text-xs text-red-400">{error}</p>}
          <button type="submit" className="w-full bg-amber-500 text-zinc-950 font-bold py-3 rounded-xl">Entrar al Panel</button>
        </form>
      </div>
    );
  }

  const cortesPagados = data.movimientos.filter((m: any) => m.tipo === 'sello_agregado').length;
  const premiosCanjeados = data.movimientos.filter((m: any) => m.tipo === 'premio_canjeado').length;
  const ingresoEstimado = cortesPagados * Number(data.barberia.precio_corte);

  return (
    <div className="flex-1 p-5 space-y-6 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-amber-500">Admin</span>
          <h1 className="text-xl font-extrabold text-white">{data.barberia.nombre}</h1>
        </div>
        <div className="flex bg-zinc-900 p-1 rounded-xl border border-zinc-800 text-xs">
          {(['dia', 'semana', 'mes'] as const).map((p) => (
            <button key={p} onClick={() => handleCambioPeriodo(p)} className={`px-2.5 py-1.5 rounded-lg capitalize font-medium transition ${periodo === p ? 'bg-amber-500 text-zinc-950 font-bold' : 'text-zinc-400'}`}>
              {p === 'dia' ? 'Hoy' : p}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl">
          <div className="flex items-center gap-1.5 text-zinc-400 text-xs mb-1"><Scissors className="w-3.5 h-3.5 text-amber-400" /> Cortes Registrados</div>
          <p className="text-2xl font-black text-white">{cortesPagados}</p>
          <p className="text-[11px] text-emerald-400 mt-1">{premiosCanjeados} premios canjeados</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl">
          <div className="flex items-center gap-1.5 text-zinc-400 text-xs mb-1"><TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> Ingreso Estimado</div>
          <p className="text-2xl font-black text-emerald-400">${ingresoEstimado.toLocaleString('es-MX')}</p>
          <p className="text-[11px] text-zinc-500 mt-1">Ticket base ${data.barberia.precio_corte} MXN</p>
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5"><Users className="w-4 h-4 text-amber-400" /> Rendimiento y Equipo</h2>
        <div className="divide-y divide-zinc-800">
          {data.barberos.map((b: any) => {
            const cortesBarbero = data.movimientos.filter((m: any) => m.barbero_id === b.id && m.tipo === 'sello_agregado').length;
            const canjesBarbero = data.movimientos.filter((m: any) => m.barbero_id === b.id && m.tipo === 'premio_canjeado').length;
            return (
              <div key={b.id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-white flex items-center gap-2">
                    {b.nombre}
                    <span className="text-[10px] font-mono bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-400">PIN: {b.pin_personal}</span>
                  </p>
                  <p className="text-xs text-zinc-400 mt-0.5">{cortesBarbero} cortes • {canjesBarbero} canjes</p>
                </div>
                <button onClick={() => handleToggleBarbero(b.id, b.activo)} className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${b.activo ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-zinc-800 text-zinc-500'}`}>
                  {b.activo ? 'Activo' : 'Inactivo'}
                </button>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleAgregarBarbero} className="pt-3 border-t border-zinc-800 flex gap-2">
          <input type="text" required placeholder="Nombre barbero" value={nuevoNombre} onChange={(e) => setNuevoNombre(e.target.value)} className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white" />
          <input type="tel" maxLength={4} required placeholder="PIN 4d" value={nuevoPin} onChange={(e) => setNuevoPin(e.target.value.replace(/\D/g, '').slice(0, 4))} className="w-20 bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-2 text-xs text-center text-white" />
          <button type="submit" className="bg-amber-500 text-zinc-950 px-3 py-2 rounded-xl font-bold text-xs flex items-center gap-1"><UserPlus className="w-3.5 h-3.5" /> Alta</button>
        </form>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5"><Clock className="w-4 h-4 text-amber-400" /> Historial Reciente</h2>
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {data.movimientos.map((m: any) => (
            <div key={m.id} className="flex items-center justify-between text-xs bg-zinc-950 p-2.5 rounded-xl border border-zinc-800/80">
              <div>
                <p className="font-semibold text-zinc-200">{m.tarjetas?.clientes?.nombre || 'Cliente'}</p>
                <p className="text-[11px] text-zinc-500">Atendió: {m.barberos?.nombre} • {new Date(m.creado_en).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}</p>
              </div>
              {m.tipo === 'premio_canjeado' ? (
                <span className="flex items-center gap-1 text-emerald-400 font-bold bg-emerald-500/10 px-2 py-1 rounded-lg"><Gift className="w-3 h-3" /> Canje</span>
              ) : (
                <span className="text-amber-400 font-bold bg-amber-500/10 px-2 py-1 rounded-lg">+1 Sello</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
