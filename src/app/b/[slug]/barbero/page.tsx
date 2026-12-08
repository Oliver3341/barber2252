'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { QrCode, Search, Lock, CheckCircle2, Gift, LogOut, AlertCircle, Scissors } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { ejecutarEscaneoBarbero, buscarClientePorUltimos4 } from '@/app/actions';
import QrScannerModal from '@/components/QrScannerModal';

export default function TerminalBarberoPage() {
  const { slug } = useParams<{ slug: string }>();

  const [barberia, setBarberia] = useState<any>(null);
  const [barberos, setBarberos] = useState<any[]>([]);
  const [selectedBarberoId, setSelectedBarberoId] = useState('');
  const [pin, setPin] = useState('');
  const [sesionActiva, setSesionActiva] = useState(false);

  const [scannerOpen, setScannerOpen] = useState(false);
  const [ultimos4, setUltimos4] = useState('');
  const [resultadosBusqueda, setResultadosBusqueda] = useState<any[]>([]);
  const [procesando, setProcesando] = useState(false);

  const [alerta, setAlerta] = useState<{ tipo: 'exito' | 'error'; mensaje: string } | null>(null);
  const [canjePendiente, setCanjePendiente] = useState<{ qrToken: string; clienteNombre: string; premio: string } | null>(null);

  useEffect(() => {
    async function init() {
      const { data: b } = await supabase.from('barberias').select('*').eq('slug', slug).single();
      if (!b) return;
      setBarberia(b);

      const { data: listaBarberos } = await supabase
        .from('barberos')
        .select('id, nombre')
        .eq('barberia_id', b.id)
        .eq('activo', true);

      setBarberos(listaBarberos || []);

      const saved = localStorage.getItem(`bp_barbero_${slug}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        setSelectedBarberoId(parsed.barberoId);
        setPin(parsed.pin);
        setSesionActiva(true);
      }
    }
    init();
  }, [slug]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBarberoId || pin.length !== 4) return;
    localStorage.setItem(`bp_barbero_${slug}`, JSON.stringify({ barberoId: selectedBarberoId, pin }));
    setSesionActiva(true);
    setAlerta(null);
  };

  const handleLogout = () => {
    localStorage.removeItem(`bp_barbero_${slug}`);
    setSesionActiva(false);
    setPin('');
  };

  const procesarToken = async (qrTokenRaw: string, confirmarCanje = false) => {
    setScannerOpen(false);
    setProcesando(true);
    setAlerta(null);

    const token = qrTokenRaw.includes('/t/') ? qrTokenRaw.split('/t/').pop()! : qrTokenRaw.trim();

    const res = await ejecutarEscaneoBarbero({
      slug,
      barberoId: selectedBarberoId,
      pin,
      qrToken: token,
      confirmarCanje,
    });

    setProcesando(false);

    if (!res.ok) {
      setAlerta({ tipo: 'error', mensaje: res.error });
      if (res.error.includes('PIN')) handleLogout();
      return;
    }

    if (res.requiere_confirmacion_canje) {
      setCanjePendiente({ qrToken: token, clienteNombre: res.cliente_nombre, premio: res.premio });
      return;
    }

    setCanjePendiente(null);
    setResultadosBusqueda([]);
    setUltimos4('');

    if (res.accion === 'premio_canjeado') {
      setAlerta({ tipo: 'exito', mensaje: `🎁 ¡Premio canjeado para ${res.cliente_nombre}! Tarjeta reiniciada a 0.` });
    } else {
      setAlerta({ tipo: 'exito', mensaje: `✅ +1 Sello agregado a ${res.cliente_nombre} (${res.sellos_nuevos}/${res.meta_sellos}).` });
    }
  };

  const handleBuscarTelefono = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlerta(null);
    const res = await buscarClientePorUltimos4(slug, ultimos4);
    if (res.ok) {
      setResultadosBusqueda(res.resultados || []);
      if (res.resultados?.length === 0) {
        setAlerta({ tipo: 'error', mensaje: 'No se encontró ningún cliente con esos 4 dígitos.' });
      }
    } else {
      setAlerta({ tipo: 'error', mensaje: res.error || 'Error en búsqueda' });
    }
  };

  const barberoActual = barberos.find((b) => b.id === selectedBarberoId);

  return (
    <div className="flex-1 flex flex-col p-5 gap-5">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-amber-500">Terminal POS</span>
          <h1 className="text-lg font-extrabold text-white">{barberia?.nombre || 'Cargando...'}</h1>
        </div>
        {sesionActiva && (
          <button onClick={handleLogout} className="flex items-center gap-1.5 text-xs bg-zinc-900 border border-zinc-800 px-3 py-2 rounded-xl text-zinc-400 hover:text-white">
            <LogOut className="w-3.5 h-3.5" /> Salir
          </button>
        )}
      </div>

      {!sesionActiva ? (
        <form onSubmit={handleLogin} className="my-auto bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
            <Lock className="w-4 h-4" /> Acceso de Barbero
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Selecciona tu perfil</label>
            <select required value={selectedBarberoId} onChange={(e) => setSelectedBarberoId(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-3 text-white focus:border-amber-500 focus:outline-none">
              <option value="">-- Elegir Barbero --</option>
              {barberos.map((b) => (
                <option key={b.id} value={b.id}>{b.nombre}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">PIN Personal (4 dígitos)</label>
            <input type="password" inputMode="numeric" maxLength={4} required placeholder="••••" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-center text-2xl tracking-[0.5em] text-white focus:border-amber-500 focus:outline-none" />
          </div>
          <button type="submit" className="w-full bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold py-3.5 rounded-xl transition">Iniciar Turno</button>
        </form>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center gap-2 bg-zinc-900/70 border border-zinc-800 px-4 py-2.5 rounded-xl text-xs">
            <Scissors className="w-4 h-4 text-amber-400" />
            <span className="text-zinc-400">Barbero en turno:</span>
            <span className="font-bold text-white">{barberoActual?.nombre}</span>
          </div>

          {alerta && (
            <div className={`p-4 rounded-2xl border flex items-start gap-3 ${alerta.tipo === 'exito' ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' : 'bg-red-500/15 border-red-500/40 text-red-300'}`}>
              {alerta.tipo === 'exito' ? <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" /> : <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />}
              <p className="text-sm font-medium">{alerta.mensaje}</p>
            </div>
          )}

          {canjePendiente && (
            <div className="p-5 rounded-2xl bg-emerald-950/80 border-2 border-emerald-500 space-y-3 shadow-xl">
              <div className="flex items-center gap-2 text-emerald-400 font-extrabold text-base">
                <Gift className="w-6 h-6" /> <span>🎁 ¡Premio Disponible!</span>
              </div>
              <p className="text-sm text-zinc-200">
                <strong>{canjePendiente.clienteNombre}</strong> completó sus sellos y tiene derecho a: <span className="text-emerald-300 font-bold">{canjePendiente.premio}</span>.
              </p>
              <div className="flex gap-2 pt-1">
                <button onClick={() => procesarToken(canjePendiente.qrToken, true)} disabled={procesando} className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold py-3 rounded-xl text-sm transition">Confirmar Canje</button>
                <button onClick={() => setCanjePendiente(null)} className="px-4 py-3 rounded-xl bg-zinc-800 text-zinc-300 text-sm">Cancelar</button>
              </div>
            </div>
          )}

          <button onClick={() => setScannerOpen(true)} disabled={procesando} className="w-full py-6 rounded-3xl bg-gradient-to-r from-amber-500 to-amber-400 text-zinc-950 font-black text-lg flex flex-col items-center justify-center gap-2 shadow-lg shadow-amber-500/20 active:scale-[0.98] transition">
            <QrCode className="w-10 h-10" />
            <span>{procesando ? 'Procesando...' : 'Escanear QR del Cliente'}</span>
          </button>

          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
            <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">¿Sin cámara? Buscar por últimos 4 dígitos</p>
            <form onSubmit={handleBuscarTelefono} className="flex gap-2">
              <input type="tel" inputMode="numeric" maxLength={4} placeholder="Ej. 5678" value={ultimos4} onChange={(e) => setUltimos4(e.target.value.replace(/\D/g, '').slice(0, 4))} className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-white tracking-widest focus:border-amber-500 focus:outline-none" />
              <button type="submit" className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-amber-400 font-semibold flex items-center gap-1.5 text-sm">
                <Search className="w-4 h-4" /> Buscar
              </button>
            </form>

            {resultadosBusqueda.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-zinc-800">
                {resultadosBusqueda.map((item: any) => (
                  <div key={item.qr_token} className="flex items-center justify-between bg-zinc-950 p-3 rounded-xl border border-zinc-800">
                    <div>
                      <p className="text-sm font-bold text-white">{item.clientes.nombre}</p>
                      <p className="text-xs text-zinc-500">Tel: ••••••{item.clientes.telefono.slice(-4)} • Sellos: {item.sellos_actuales}</p>
                    </div>
                    <button onClick={() => procesarToken(item.qr_token, false)} className="px-3 py-1.5 rounded-lg bg-amber-500 text-zinc-950 font-bold text-xs">Sellar</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {scannerOpen && <QrScannerModal onScanSuccess={(code) => procesarToken(code, false)} onClose={() => setScannerOpen(false)} />}
    </div>
  );
}
