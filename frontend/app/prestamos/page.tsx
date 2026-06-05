'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function PrestamosPage() {
  const router = useRouter();
  const [prestamos, setPrestamos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchPrestamos = async () => {
      if (!localStorage.getItem('usuario_fisei')) return router.push('/login');

      try {
        // Consultamos los préstamos que estén en estado ACTIVO y traemos el nombre del usuario
        const { data, error: dbError } = await supabase
          .from('prestamo')
          .select(`
            id_prestamo,
            fecha_prestamo,
            fecha_devolucion,
            estado,
            observacion,
            usuario (nombre)
          `)
          .eq('estado', 'ACTIVO')
          .order('fecha_devolucion', { ascending: true }); // Ordenamos por fecha de devolución (los más próximos a vencer primero)

        if (dbError) throw dbError;
        setPrestamos(data || []);
      } catch (err: any) {
        console.error("Error cargando préstamos:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchPrestamos();
  }, [router]);

  // Función para registrar la devolución
  const handleDevolver = async (idPrestamo: number) => {
    if (!window.confirm('¿Estás seguro de registrar la devolución de todos los equipos de este préstamo?')) return;

    try {
      const { error: updateError } = await supabase
        .from('prestamo')
        .update({ estado: 'DEVUELTO' })
        .eq('id_prestamo', idPrestamo);

      if (updateError) throw updateError;

      // Si fue exitoso, quitamos el préstamo de la vista (ya que solo mostramos los activos)
      setPrestamos((prev) => prev.filter((p) => p.id_prestamo !== idPrestamo));
    } catch (err: any) {
      console.error("Error devolviendo préstamo:", err);
      alert('Ocurrió un error al registrar la devolución: ' + err.message);
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-500">Cargando préstamos...</div>;

  return (
    <main className="p-8 font-sans bg-slate-50 min-h-screen text-slate-800">
      <header className="mb-8 border-b border-slate-200 pb-4 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Préstamos Activos</h1>
          <p className="text-slate-500 mt-1">Gestión y control de equipos entregados</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => router.push('/')} className="bg-slate-200 hover:bg-slate-300 text-slate-800 px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            Volver al Dashboard
          </button>
          <button onClick={() => router.push('/prestamos/nuevo')} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            + Nuevo Préstamo
          </button>
        </div>
      </header>

      <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        {error ? (
          <div className="p-4 bg-red-50 text-red-600 rounded-lg">Error: {error}</div>
        ) : prestamos.length === 0 ? (
          <div className="text-center py-12 text-slate-500">No hay préstamos activos en este momento.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 font-medium border-b border-slate-200 uppercase tracking-wider text-xs">
                <tr>
                  <th className="px-6 py-4">ID</th><th className="px-6 py-4">Prestatario</th><th className="px-6 py-4">F. Préstamo</th><th className="px-6 py-4">F. Devolución</th><th className="px-6 py-4">Estado</th><th className="px-6 py-4">Observación</th><th className="px-6 py-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {prestamos.map((p) => {
                  const isVencido = new Date(p.fecha_devolucion) < new Date(); // Lógica para saber si está vencido
                  return (
                    <tr key={p.id_prestamo} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 font-mono text-slate-500">#{p.id_prestamo}</td>
                      <td className="px-6 py-4 font-medium text-slate-900">{p.usuario?.nombre}</td>
                      <td className="px-6 py-4 text-slate-600">{new Date(p.fecha_prestamo).toLocaleDateString()}</td>
                      <td className={`px-6 py-4 font-medium ${isVencido ? 'text-red-600' : 'text-slate-600'}`}>{new Date(p.fecha_devolucion).toLocaleDateString()} {isVencido && <span className="ml-2 text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">Vencido</span>}</td>
                      <td className="px-6 py-4"><span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-semibold">{p.estado}</span></td>
                      <td className="px-6 py-4 text-slate-500 max-w-xs truncate" title={p.observacion}>{p.observacion || '-'}</td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => handleDevolver(p.id_prestamo)}
                          className="text-emerald-700 bg-emerald-100 hover:bg-emerald-200 font-medium px-3 py-1.5 rounded-lg text-xs transition-colors"
                        >
                          Devolver
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
