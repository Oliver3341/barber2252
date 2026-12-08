import { notFound } from 'next/navigation';
import { getSupabaseAdmin } from '@/lib/supabase';
import StampCardClient from '@/components/StampCardClient';

export const dynamic = 'force-dynamic';

export default async function TarjetaPage({ params }: { params: { qr_token: string } }) {
  const supabase = getSupabaseAdmin();

  const { data: tarjeta } = await supabase
    .from('tarjetas')
    .select(`
      id,
      qr_token,
      sellos_actuales,
      premios_canjeados,
      clientes ( nombre, telefono ),
      barberias ( nombre, slug, meta_sellos, premio_texto, activa )
    `)
    .eq('qr_token', params.qr_token)
    .single();

  if (!tarjeta || !tarjeta.clientes || !tarjeta.barberias) {
    notFound();
  }

  const formattedData = {
    id: tarjeta.id,
    qr_token: tarjeta.qr_token,
    sellos_actuales: tarjeta.sellos_actuales,
    premios_canjeados: tarjeta.premios_canjeados,
    cliente: Array.isArray(tarjeta.clientes) ? tarjeta.clientes[0] : tarjeta.clientes,
    barberia: Array.isArray(tarjeta.barberias) ? tarjeta.barberias[0] : tarjeta.barberias,
  };

  return <StampCardClient initialData={formattedData} />;
}
