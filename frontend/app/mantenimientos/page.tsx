'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function MantenimientosPage() {
  const router = useRouter();
  const [mantenimientos, setMantenimientos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMantenimientos = async () => {
      if (!localStorage.getItem('usuario_fisei')) return router.push('/login');

      try {
        // Traemos mantenimientos pendientes o en proceso, junto con el artículo asociado
        const { data, error: dbError } = await supabase
          .from('mantenimiento')
          .select(`
            id_mantenimiento,
            tipo,
            fecha,
            estado,
            observacion,
            id_articulo,
            articulo (codigo, nombre)
          `)
          .in('estado', ['PENDIENTE', 'EN_PROCESO'])
          .order('fecha', { ascending: false });

        if (dbError) throw dbError;
        setMantenimientos(data || []);
      } catch (err: any) {
        console.error("Error cargando mantenimientos:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchMantenimientos();
  }, [router]);

  const handleFinalizar = async (idMantenimiento: number, idArticulo: number) => {
    if (!window.confirm('¿Estás seguro de marcar este mantenimiento como finalizado? El equipo volverá a estar DISPONIBLE.')) return;

    try {
      // 1. Marcar el mantenimiento como FINALIZADO
      const { error: updateMantError } = await supabase.from('mantenimiento').update({ estado: 'FINALIZADO' }).eq('id_mantenimiento', idMantenimiento);
      if (updateMantError) throw updateMantError;

      // 2. Devolver el equipo a estado DISPONIBLE
      const { error: updateArtError } = await supabase.from('articulo').update({ estado: 'DISPONIBLE' }).eq('id_articulo', idArticulo);
      if (updateArtError) throw updateArtError;

      // Quitarlo de la vista
      setMantenimientos((prev) => prev.filter((m) => m.id_mantenimiento !== idMantenimiento));
    } catch (err: any) {
      console.error("Error finalizando mantenimiento:", err);
      alert('Ocurrió un error al finalizar: ' + err.message);
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-500">Cargando mantenimientos...</div>;

  return (
    <main className="p-8 font-sans bg-slate-50 min-h-screen text-slate-800">
      <header className="mb-8 border-b border-slate-200 pb-4 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Equipos en Mantenimiento</h1>
          <p className="text-slate-500 mt-1">Gestión de reparaciones y revisiones técnicas</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => router.push('/')} className="bg-slate-200 hover:bg-slate-300 text-slate-800 px-4 py-2 rounded-lg text-sm font-medium transition-colors">Volver al Dashboard</button>
          <button onClick={() => router.push('/mantenimientos/nuevo')} className="bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">+ Nuevo Mantenimiento</button>
        </div>
      </header>

      <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        {error ? <div className="p-4 bg-red-50 text-red-600 rounded-lg">Error: {error}</div> : mantenimientos.length === 0 ? <div className="text-center py-12 text-slate-500">No hay equipos en mantenimiento actualmente.</div> : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 font-medium border-b border-slate-200 uppercase tracking-wider text-xs">
                <tr><th className="px-6 py-4">ID</th><th className="px-6 py-4">Equipo</th><th className="px-6 py-4">Tipo</th><th className="px-6 py-4">Fecha Programada</th><th className="px-6 py-4">Estado</th><th className="px-6 py-4">Observación</th><th className="px-6 py-4 text-center">Acciones</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {mantenimientos.map((m) => (
                  <tr key={m.id_mantenimiento} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-mono text-slate-500">#{m.id_mantenimiento}</td><td className="px-6 py-4 font-medium text-slate-900">{m.articulo?.codigo} - {m.articulo?.nombre}</td><td className="px-6 py-4"><span className={`px-3 py-1 rounded-full text-xs font-semibold ${m.tipo === 'PREVENTIVO' ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}`}>{m.tipo}</span></td><td className="px-6 py-4 text-slate-600">{new Date(m.fecha).toLocaleDateString()}</td><td className="px-6 py-4"><span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-semibold">{m.estado}</span></td><td className="px-6 py-4 text-slate-500 max-w-xs truncate" title={m.observacion}>{m.observacion || '-'}</td>
                    <td className="px-6 py-4 text-center"><button onClick={() => handleFinalizar(m.id_mantenimiento, m.id_articulo)} className="text-emerald-700 bg-emerald-100 hover:bg-emerald-200 font-medium px-3 py-1.5 rounded-lg text-xs transition-colors">Finalizar</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
