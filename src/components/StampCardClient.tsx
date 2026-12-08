'use client';

import { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Scissors, Gift, Share, PlusSquare, CheckCircle2, Sparkles } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface StampCardProps {
  initialData: {
    id: string;
    qr_token: string;
    sellos_actuales: number;
    premios_canjeados: number;
    cliente: { nombre: string; telefono: string };
    barberia: {
      nombre: string;
      slug: string;
      meta_sellos: number;
      premio_texto: string;
      activa: boolean;
    };
  };
}

export default function StampCardClient({ initialData }: StampCardProps) {
  const [sellos, setSellos] = useState(initialData.sellos_actuales);
  const [premios, setPremios] = useState(initialData.premios_canjeados);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showIosHelp, setShowIosHelp] = useState(false);

  const meta = initialData.barberia.meta_sellos;
  const esPremioListo = sellos >= meta;

  useEffect(() => {
    const channel = supabase
      .channel(`tarjeta-${initialData.id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'tarjetas', filter: `id=eq.${initialData.id}` },
        (payload) => {
          setSellos(payload.new.sellos_actuales);
          setPremios(payload.new.premios_canjeados);
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [initialData.id]);

  useEffect(() => {
    const handler = (e: Event) => { e.preventDefault(); setDeferredPrompt(e); };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
    } else {
      setShowIosHelp(!showIosHelp);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between p-4 pb-8 gap-5">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-950 border border-amber-500/30 p-5 shadow-2xl shadow-black">
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex justify-between items-start border-b border-zinc-800/80 pb-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-500">Membresía Oficial</span>
            <h1 className="text-xl font-extrabold text-white tracking-tight mt-0.5">{initialData.barberia.nombre}</h1>
          </div>
          <div className="w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
            <Scissors className="w-5 h-5 text-amber-400" />
          </div>
        </div>

        <div className="flex justify-between items-end mt-3 mb-5">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">Titular</p>
            <p className="text-base font-bold text-zinc-100">{initialData.cliente.nombre}</p>
          </div>
          {premios > 0 && (
            <span className="text-[11px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 rounded-full font-medium">
              {premios} {premios === 1 ? 'premio canjeado' : 'premios canjeados'}
            </span>
          )}
        </div>

        <div className="grid grid-cols-4 gap-3 my-2">
          {Array.from({ length: meta }).map((_, idx) => {
            const numeroEspacio = idx + 1;
            const esUltimo = numeroEspacio === meta;
            const estaSellado = numeroEspacio <= sellos;

            if (esUltimo) {
              return (
                <div key={idx} className={`aspect-square rounded-full flex flex-col items-center justify-center p-1 text-center transition-all duration-500 ${estaSellado ? 'bg-emerald-500/20 border-2 border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.5)] animate-pulse' : 'bg-zinc-950/80 border-2 border-dashed border-amber-500/40'}`}>
                  <Gift className={`w-5 h-5 mb-0.5 ${estaSellado ? 'text-emerald-400' : 'text-amber-500/70'}`} />
                  <span className={`text-[8px] font-black leading-tight uppercase tracking-tighter ${estaSellado ? 'text-emerald-300' : 'text-amber-400/90'}`}>{initialData.barberia.premio_texto}</span>
                </div>
              );
            }

            return (
              <div key={idx} className="aspect-square rounded-full bg-zinc-950/90 border border-zinc-800 flex items-center justify-center relative">
                {estaSellado ? (
                  <div className="w-[86%] h-[86%] rounded-full border-2 border-amber-400 bg-amber-500/15 flex flex-col items-center justify-center -rotate-12 shadow-inner">
                    <Scissors className="w-4 h-4 text-amber-400" />
                    <span className="text-[7px] font-black tracking-widest text-amber-300 mt-0.5 border-t border-b border-amber-400/50 px-1">SELLADO</span>
                  </div>
                ) : (
                  <div className="w-2 h-2 rounded-full bg-zinc-800" />
                )}
              </div>
            );
          })}
        </div>

        {esPremioListo && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center gap-2.5 text-emerald-300">
            <Sparkles className="w-5 h-5 text-emerald-400 shrink-0" />
            <p className="text-xs font-semibold">¡Tarjeta llena! Muestra este QR a tu barbero para canjear tu {initialData.barberia.premio_texto}.</p>
          </div>
        )}
      </div>

      <div className="bg-zinc-900/90 border border-zinc-800 rounded-3xl p-5 flex flex-col items-center text-center shadow-xl">
        <p className="text-xs text-zinc-400 mb-3 font-medium">Muestra este código al finalizar tu corte</p>
        <div className="p-3.5 bg-white rounded-2xl shadow-inner">
          <QRCodeSVG value={initialData.qr_token} size={170} level="H" bgColor="#ffffff" fgColor="#09090b" />
        </div>
        <p className="text-[11px] font-mono text-zinc-500 mt-2.5">TEL: ••••••{initialData.cliente.telefono.slice(-4)}</p>

        <button onClick={handleInstallClick} className="mt-4 w-full py-2.5 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-2 transition border border-zinc-700">
          <PlusSquare className="w-4 h-4 text-amber-400" /> Guardar Tarjeta en Pantalla de Inicio
        </button>

        {showIosHelp && (
          <div className="mt-3 p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-400 text-left space-y-1">
            <p className="font-semibold text-zinc-200 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Para acceso directo:</p>
            <p>• <strong>iPhone (Safari):</strong> Toca el ícono <Share className="w-3 h-3 inline text-amber-400" /> Compartir abajo y elige <em>"Agregar a inicio"</em>.</p>
            <p>• <strong>Android (Chrome):</strong> Toca los 3 puntos arriba a la derecha y elige <em>"Instalar aplicación"</em>.</p>
          </div>
        )}
      </div>
    </div>
  );
}
