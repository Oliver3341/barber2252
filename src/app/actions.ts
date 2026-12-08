'use server';

import { getSupabaseAdmin } from '@/lib/supabase';
import { revalidatePath } from 'next/cache';

export async function registrarOAccederCliente(slug: string, nombre: string, telefonoRaw: string) {
  const supabase = getSupabaseAdmin();
  const telefono = telefonoRaw.replace(/\D/g, '').slice(-10);

  if (telefono.length !== 10) {
    return { ok: false, error: 'Ingresa un número de WhatsApp válido a 10 dígitos.' };
  }

  const { data: barberia } = await supabase
    .from('barberias')
    .select('id, activa')
    .eq('slug', slug)
    .single();

  if (!barberia) return { ok: false, error: 'Barbería no encontrada.' };
  if (!barberia.activa) return { ok: false, error: 'Servicio temporalmente pausado.' };

  let { data: cliente } = await supabase
    .from('clientes')
    .select('id')
    .eq('telefono', telefono)
    .single();

  if (!cliente) {
    if (!nombre.trim()) {
      return { ok: false, error: 'Por favor ingresa tu nombre para registrarte.' };
    }
    const { data: nuevoCliente, error: errCliente } = await supabase
      .from('clientes')
      .insert({ nombre: nombre.trim(), telefono })
      .select('id')
      .single();

    if (errCliente || !nuevoCliente) {
      return { ok: false, error: 'Error al registrar cliente.' };
    }
    cliente = nuevoCliente;
  }

  let { data: tarjeta } = await supabase
    .from('tarjetas')
    .select('qr_token')
    .eq('barberia_id', barberia.id)
    .eq('cliente_id', cliente.id)
    .single();

  if (!tarjeta) {
    const { data: nuevaTarjeta, error: errTarjeta } = await supabase
      .from('tarjetas')
      .insert({ barberia_id: barberia.id, cliente_id: cliente.id })
      .select('qr_token')
      .single();

    if (errTarjeta || !nuevaTarjeta) {
      return { ok: false, error: 'Error al generar tarjeta digital.' };
    }
    tarjeta = nuevaTarjeta;
  }

  return { ok: true, qr_token: tarjeta.qr_token };
}

export async function ejecutarEscaneoBarbero(params: {
  slug: string;
  barberoId: string;
  pin: string;
  qrToken: string;
  confirmarCanje?: boolean;
}) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc('procesar_escaneo_qr', {
    p_slug: params.slug,
    p_barbero_id: params.barberoId,
    p_pin: params.pin,
    p_qr_token: params.qrToken,
    p_confirmar_canje: params.confirmarCanje ?? false,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath(`/t/${params.qrToken}`);
  revalidatePath(`/b/${params.slug}/admin`);
  return data;
}

export async function buscarClientePorUltimos4(slug: string, ultimos4: string) {
  const supabase = getSupabaseAdmin();
  const clean = ultimos4.replace(/\D/g, '');
  if (clean.length !== 4) return { ok: false, error: 'Ingresa exactamente 4 dígitos.' };

  const { data: barberia } = await supabase
    .from('barberias')
    .select('id')
    .eq('slug', slug)
    .single();

  if (!barberia) return { ok: false, error: 'Barbería no encontrada.' };

  const { data: tarjetas } = await supabase
    .from('tarjetas')
    .select('qr_token, sellos_actuales, clientes!inner(nombre, telefono)')
    .eq('barberia_id', barberia.id)
    .like('clientes.telefono', `%${clean}`);

  return { ok: true, resultados: tarjetas || [] };
}

export async function obtenerDatosAdminBarberia(slug: string, pinDueno: string, periodo: 'dia' | 'semana' | 'mes') {
  const supabase = getSupabaseAdmin();
  const { data: barberia } = await supabase
    .from('barberias')
    .select('*')
    .eq('slug', slug)
    .single();

  if (!barberia || barberia.pin_dueno !== pinDueno) {
    return { ok: false, error: 'PIN de dueño incorrecto.' };
  }

  const ahora = new Date();
  const inicio = new Date();
  if (periodo === 'dia') inicio.setHours(0, 0, 0, 0);
  if (periodo === 'semana') inicio.setDate(ahora.getDate() - 7);
  if (periodo === 'mes') inicio.setMonth(ahora.getMonth() - 1);

  const [{ data: barberos }, { data: movimientos }] = await Promise.all([
    supabase.from('barberos').select('*').eq('barberia_id', barberia.id).order('creado_en'),
    supabase
      .from('movimientos')
      .select('*, barberos(nombre), tarjetas(clientes(nombre, telefono))')
      .eq('barberia_id', barberia.id)
      .gte('creado_en', inicio.toISOString())
      .order('creado_en', { ascending: false }),
  ]);

  return {
    ok: true,
    barberia,
    barberos: barberos || [],
    movimientos: movimientos || [],
  };
}

export async function crearBarbero(slug: string, pinDueno: string, nombre: string, pinPersonal: string) {
  const supabase = getSupabaseAdmin();
  const { data: barberia } = await supabase.from('barberias').select('id, pin_dueno').eq('slug', slug).single();
  if (!barberia || barberia.pin_dueno !== pinDueno) return { ok: false, error: 'No autorizado.' };

  if (!/^\d{4}$/.test(pinPersonal)) return { ok: false, error: 'El PIN debe ser de 4 dígitos.' };

  const { error } = await supabase.from('barberos').insert({
    barberia_id: barberia.id,
    nombre: nombre.trim(),
    pin_personal: pinPersonal,
  });

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function toggleEstadoBarbero(slug: string, pinDueno: string, barberoId: string, activo: boolean) {
  const supabase = getSupabaseAdmin();
  const { data: barberia } = await supabase.from('barberias').select('id, pin_dueno').eq('slug', slug).single();
  if (!barberia || barberia.pin_dueno !== pinDueno) return { ok: false, error: 'No autorizado.' };

  await supabase.from('barberos').update({ activo }).eq('id', barberoId).eq('barberia_id', barberia.id);
  return { ok: true };
}

export async function obtenerDatosSuperAdmin(password: string) {
  if (password !== process.env.SUPERADMIN_PASSWORD) {
    return { ok: false, error: 'Contraseña maestra inválida.' };
  }
  const supabase = getSupabaseAdmin();
  const [{ data: barberias }, { count: totalClientes }, { count: totalCortes }] = await Promise.all([
    supabase.from('barberias').select('*').order('creado_en', { ascending: false }),
    supabase.from('clientes').select('*', { count: 'exact', head: true }),
    supabase.from('movimientos').select('*', { count: 'exact', head: true }).eq('tipo', 'sello_agregado'),
  ]);

  return {
    ok: true,
    barberias: barberias || [],
    metricas: {
      totalBarberias: barberias?.length || 0,
      activas: barberias?.filter((b) => b.activa).length || 0,
      totalClientes: totalClientes || 0,
      totalCortes: totalCortes || 0,
    },
  };
}

export async function toggleSuscripcionBarberia(password: string, barberiaId: string, activa: boolean) {
  if (password !== process.env.SUPERADMIN_PASSWORD) return { ok: false, error: 'No autorizado.' };
  const supabase = getSupabaseAdmin();
  await supabase.from('barberias').update({ activa }).eq('id', barberiaId);
  return { ok: true };
}

export async function crearNuevaBarberia(
  password: string,
  datos: { nombre: string; slug: string; pin_dueno: string; precio_corte: number; meta_sellos: number }
) {
  if (password !== process.env.SUPERADMIN_PASSWORD) return { ok: false, error: 'No autorizado.' };
  const supabase = getSupabaseAdmin();
  const slugLimpio = datos.slug.toLowerCase().trim().replace(/[^a-z0-9-]/g, '-');

  const { error } = await supabase.from('barberias').insert({
    nombre: datos.nombre.trim(),
    slug: slugLimpio,
    pin_dueno: datos.pin_dueno,
    precio_corte: datos.precio_corte || 90,
    meta_sellos: datos.meta_sellos || 8,
  });

  if (error) return { ok: false, error: 'El slug ya existe o datos inválidos.' };
  return { ok: true };
}
