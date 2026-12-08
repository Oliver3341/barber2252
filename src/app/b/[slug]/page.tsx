'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Scissors, Smartphone, User, ArrowRight, AlertTriangle, Sparkles } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { registrarOAccederCliente } from '@/app/actions';

export default function RegistroClientePage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();

  const [barberia, setBarberia] = useState<any>(null);
  const [loadingInit, setLoadingInit] = useState(true);
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function cargarBarberia() {
      const { data } = await supabase
        .from('barberias')
        .select('nombre, activa, meta_sellos, premio_texto')
        .eq('slug', slug)
        .single();
      setBarberia(data);
      setLoadingInit(false);
    }
    cargarBarberia();
  }, [slug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const res = await registrarOAccederCliente(slug, nombre, telefono);
    if (res.ok && res.qr_token) {
      localStorage.setItem(`bp_token_${slug}`, res.qr_token);
      router.push(`/t/${res.qr_token}`);
    } else {
      setError(res.error || 'Ocurrió un error.');
      setSubmitting(false);
    }
  };

  if (loadingInit) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!barberia) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
        <AlertTriangle className="w-12 h-12 text-amber-500 mb-3" />
        <h1 className="text-xl font-bold">Barbería no encontrada</h1>
        <p className="text-zinc-400 text-sm mt-1">Verifica el código QR escaneado.</p>
      </div>
    );
  }

  if (!barberia.activa) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-4">
          <AlertTriangle className="w-8 h-8 text-amber-500" />
        </div>
        <h1 className="text-2xl font-bold text-white">Servicio temporalmente pausado</h1>
        <p className="text-zinc-400 text-sm mt-2 max-w-xs">
          El programa de lealtad de <span className="text-zinc-200 font-medium">{barberia.nombre}</span> no está disponible en este momento.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col justify-between p-6">
      <div className="pt-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold uppercase tracking-wider mb-4">
          <Sparkles className="w-3.5 h-3.5" /> Programa VIP
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white">{barberia.nombre}</h1>
        <p className="text-zinc-400 mt-2 text-sm leading-relaxed">
          Junta <span className="text-amber-400 font-semibold">{barberia.meta_sellos} sellos</span> en tus visitas y obtén un{' '}
          <span className="text-emerald-400 font-semibold">{barberia.premio_texto}</span>.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 my-auto py-8">
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5 space-y-4 shadow-xl">
          <div>
            <label className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5">Tu Nombre</label>
            <div className="relative">
              <User className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3.5" />
              <input type="text" required placeholder="Ej. Diego Hernández" value={nombre} onChange={(e) => setNombre(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-4 py-3 text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500 transition" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5">WhatsApp (10 dígitos)</label>
            <div className="relative">
              <Smartphone className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3.5" />
              <input type="tel" inputMode="numeric" maxLength={10} required placeholder="55 1234 5678" value={telefono} onChange={(e) => setTelefono(e.target.value.replace(/\D/g, '').slice(0, 10))} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-4 py-3 text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500 transition tracking-wider" />
            </div>
            <p className="text-[11px] text-zinc-500 mt-1.5">Si ya tienes tarjeta, te llevaremos directo a ella.</p>
          </div>

          {error && <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs">{error}</div>}

          <button type="submit" disabled={submitting} className="w-full bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-zinc-950 font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition shadow-lg shadow-amber-500/20 disabled:opacity-50">
            {submitting ? 'Generando tarjeta...' : 'Abrir Mi Tarjeta Digital'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>

      <div className="text-center pb-4 flex items-center justify-center gap-2 text-zinc-600 text-xs">
        <Scissors className="w-3.5 h-3.5 text-amber-500/60" />
        <span>Sin apps pesadas • 100% Digital</span>
      </div>
    </div>
  );
}
