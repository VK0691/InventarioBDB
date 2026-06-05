'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function DashboardPage() {
  const router = useRouter();
  const [usuario, setUsuario] = useState<any>(null);
  const [articulos, setArticulos] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [alertas, setAlertas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Verificar si hay un usuario logueado en localStorage
    const session = localStorage.getItem('usuario_fisei');
    if (!session) {
      router.push('/login');
      return;
    }
    setUsuario(JSON.parse(session));

    // 2. Cargar el inventario y las alertas
    const fetchDashboardData = async () => {
      const { data: artData, error: dbError } = await supabase
        .from('articulo')
        .select('id_articulo, codigo, nombre, estado, valor_estimado')
        .eq('estado', 'DISPONIBLE')
        .order('nombre');

      if (dbError) setError(dbError.message);
      else setArticulos(artData || []);
      
      // 3. Cargar notificaciones (Préstamos vencidos y mantenimientos pendientes)
      const hoy = new Date().toISOString();
      const [prestamosRes, mantRes] = await Promise.all([
        supabase.from('prestamo').select('id_prestamo, fecha_devolucion, usuario(nombre)').eq('estado', 'ACTIVO').lt('fecha_devolucion', hoy),
        supabase.from('mantenimiento').select('id_mantenimiento, fecha, articulo(nombre)').eq('estado', 'PENDIENTE')
      ]);

      const nuevasAlertas: any[] = [];
      if (prestamosRes.data) {
        prestamosRes.data.forEach((p: any) => nuevasAlertas.push({ id: `p-${p.id_prestamo}`, tipo: 'PRESTAMO_VENCIDO', mensaje: `El préstamo #${p.id_prestamo} de ${p.usuario?.nombre} está vencido desde el ${new Date(p.fecha_devolucion).toLocaleDateString()}.`, color: 'bg-red-50 text-red-700 border-red-200' }));
      }
      if (mantRes.data) {
        mantRes.data.forEach((m: any) => nuevasAlertas.push({ id: `m-${m.id_mantenimiento}`, tipo: 'MANTENIMIENTO', mensaje: `Mantenimiento programado para el equipo ${m.articulo?.nombre} el ${new Date(m.fecha).toLocaleDateString()}.`, color: 'bg-amber-50 text-amber-700 border-amber-200' }));
      }
      setAlertas(nuevasAlertas);
      
      setLoading(false);
    };

    fetchDashboardData();
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('usuario_fisei');
    router.push('/login');
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 font-medium">Cargando sistema...</div>;
  }

  return (
    <main className="p-8 font-sans bg-slate-50 min-h-screen text-slate-800">
      <header className="mb-8 border-b border-slate-200 pb-4 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Inventario Tecnológico FISEI</h1>
          <p className="text-slate-500 mt-1">Panel de control y visión general del sistema</p>
        </div>
        
        {/* Información del usuario y botón de cerrar sesión */}
        <div className="text-right">
          <p className="font-medium text-slate-800">{usuario?.nombre}</p>
          <p className="text-sm text-blue-600 font-semibold mb-2">{usuario?.rol}</p>
          <button 
            onClick={handleLogout}
            className="text-sm text-red-600 hover:text-red-800 transition-colors font-medium"
          >
            Cerrar Sesión
          </button>
        </div>
      </header>

      {/* SECCIÓN DE ALERTAS Y RECORDATORIOS */}
      {alertas.length > 0 && (
        <section className="mb-8 flex flex-col gap-3">
          <h2 className="text-lg font-semibold text-slate-800 mb-1">Recordatorios y Alertas ({alertas.length})</h2>
          {alertas.map(alerta => (
            <div key={alerta.id} className={`p-4 rounded-lg border ${alerta.color} flex items-center justify-between shadow-sm`}>
              <div className="flex items-center gap-3">
                <span className="text-xl">{alerta.tipo === 'PRESTAMO_VENCIDO' ? '⚠️' : '🔧'}</span>
                <p className="font-medium text-sm">{alerta.mensaje}</p>
              </div>
              <button onClick={() => router.push(alerta.tipo === 'PRESTAMO_VENCIDO' ? '/prestamos' : '/mantenimientos')} className="text-xs font-bold underline opacity-80 hover:opacity-100 transition-opacity">Ver detalles</button>
            </div>
          ))}
        </section>
      )}

      <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-slate-800">Equipos Disponibles</h2>
          <div className="flex gap-3">
            <button 
              onClick={() => router.push('/prestamos')}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
              Ver Préstamos
            </button>
            <button 
              onClick={() => router.push('/prestamos/nuevo')}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
              + Nuevo Préstamo
            </button>
            {(usuario?.rol === 'Administrador' || usuario?.rol === 'Responsable') && (
              <>
                <button 
                  onClick={() => router.push('/mantenimientos')}
                  className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                  Ver Mantenimientos
                </button>
                <button 
                  onClick={() => router.push('/mantenimientos/nuevo')}
                  className="bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                  + Mantenimiento
                </button>
                <button 
                  onClick={() => router.push('/articulos/nuevo')}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                  + Nuevo Equipo
                </button>
                <button 
                  onClick={() => router.push('/auditoria')}
                  className="bg-slate-700 hover:bg-slate-800 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                  Ver Auditoría
                </button>
              </>
            )}
          </div>
        </div>
        
        {error ? (
          <div className="p-4 bg-red-50 text-red-600 rounded-lg">
            Error al cargar el inventario: {error}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 font-medium border-b border-slate-200 uppercase tracking-wider text-xs">
                <tr>
                  <th className="px-6 py-4">Código</th>
                  <th className="px-6 py-4">Nombre del Equipo</th>
                  <th className="px-6 py-4">Estado</th>
                  <th className="px-6 py-4">Valor Estimado</th>
                  <th className="px-6 py-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {articulos?.map((art) => (
                  <tr key={art.id_articulo} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-mono text-slate-500">{art.codigo}</td>
                    <td className="px-6 py-4 font-medium">{art.nombre}</td>
                    <td className="px-6 py-4">
                      <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold">
                        {art.estado}
                      </span>
                    </td>
                    <td className="px-6 py-4">${art.valor_estimado}</td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => router.push(`/articulos/${art.id_articulo}`)}
                        className="text-indigo-600 bg-indigo-50 hover:bg-indigo-100 font-medium px-3 py-1.5 rounded-lg text-xs transition-colors"
                      >
                        Ver Detalle
                      </button>
                    </td>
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