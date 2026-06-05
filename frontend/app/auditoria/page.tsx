'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function AuditoriaPage() {
  const router = useRouter();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAuditoria = async () => {
      const session = localStorage.getItem('usuario_fisei');
      if (!session) return router.push('/login');
      
      const user = JSON.parse(session);
      // Seguridad adicional: Solo los administradores pueden ver la auditoría
      if (user.rol !== 'Administrador') {
        alert('No tienes permisos para ver la auditoría del sistema.');
        return router.push('/');
      }

      try {
        const { data, error: dbError } = await supabase
          .from('auditoria')
          .select(`
            id_auditoria,
            accion,
            fecha,
            tabla,
            descripcion,
            usuario (nombre)
          `)
          .order('fecha', { ascending: false })
          .limit(100); // Mostrar los últimos 100 movimientos

        if (dbError) throw dbError;
        setLogs(data || []);
      } catch (err: any) {
        console.error("Error cargando auditoría:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchAuditoria();
  }, [router]);

  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-500">Cargando registros...</div>;

  return (
    <main className="p-8 font-sans bg-slate-50 min-h-screen text-slate-800">
      <header className="mb-8 border-b border-slate-200 pb-4 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Auditoría del Sistema</h1>
          <p className="text-slate-500 mt-1">Trazabilidad de las últimas acciones realizadas por los usuarios.</p>
        </div>
        <button onClick={() => router.push('/')} className="bg-slate-200 hover:bg-slate-300 text-slate-800 px-4 py-2 rounded-lg text-sm font-medium transition-colors">Volver al Dashboard</button>
      </header>

      <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        {error ? <div className="p-4 bg-red-50 text-red-600 rounded-lg">Error: {error}</div> : logs.length === 0 ? <div className="text-center py-12 text-slate-500">No hay registros de auditoría aún.</div> : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 font-medium border-b border-slate-200 uppercase tracking-wider text-xs">
                <tr><th className="px-6 py-4">Fecha y Hora</th><th className="px-6 py-4">Usuario</th><th className="px-6 py-4">Acción</th><th className="px-6 py-4">Módulo (Tabla)</th><th className="px-6 py-4">Descripción</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id_auditoria} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 text-slate-600 whitespace-nowrap">{new Date(log.fecha).toLocaleString()}</td>
                    <td className="px-6 py-4 font-medium text-slate-900">{log.usuario?.nombre || 'Sistema'}</td>
                    <td className="px-6 py-4"><span className={`px-2 py-1 rounded text-xs font-bold ${log.accion === 'INSERT' ? 'bg-green-100 text-green-700' : log.accion === 'UPDATE' ? 'bg-blue-100 text-blue-700' : log.accion === 'DELETE' ? 'bg-red-100 text-red-700' : log.accion === 'LOGIN' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-700'}`}>{log.accion}</span></td>
                    <td className="px-6 py-4 text-slate-500">{log.tabla}</td>
                    <td className="px-6 py-4 text-slate-700 max-w-md truncate" title={log.descripcion}>{log.descripcion}</td>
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