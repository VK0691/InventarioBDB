'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function NuevoPrestamoPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '' });

  // Estado del formulario
  const [form, setForm] = useState({ idUsuario: '', fechaDevolucion: '', observacion: '' });
  
  // Estado para los artículos seleccionados y listas
  const [articulosSeleccionados, setArticulosSeleccionados] = useState<string[]>([]);
  const [listas, setListas] = useState<any>({ usuarios: [], articulos: [] });

  useEffect(() => {
    const fetchData = async () => {
      if (!localStorage.getItem('usuario_fisei')) return router.push('/login');

      // Cargamos usuarios y equipos que estén "DISPONIBLES"
      const [usuariosRes, articulosRes] = await Promise.all([
        supabase.from('usuario').select('id_usuario, nombre'),
        supabase.from('articulo').select('id_articulo, codigo, nombre').eq('estado', 'DISPONIBLE')
      ]);

      if (usuariosRes.error) console.error("Error usuarios:", usuariosRes.error.message);
      if (articulosRes.error) console.error("Error articulos:", articulosRes.error.message);

      setListas({ usuarios: usuariosRes.data || [], articulos: articulosRes.data || [] });
      setLoading(false);
    };
    fetchData();
  }, [router]);

  const handleChange = (e: any) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleArticuloToggle = (idArticulo: string) => {
    setArticulosSeleccionados(prev =>
      prev.includes(idArticulo) ? prev.filter(id => id !== idArticulo) : [...prev, idArticulo]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMensaje({ tipo: '', texto: '' });

    if (articulosSeleccionados.length === 0) {
      setMensaje({ tipo: 'error', texto: 'Debes seleccionar al menos un equipo para prestar.' });
      setLoading(false);
      return;
    }

    try {
      // 1. Guardar la cabecera del Préstamo
      const { data: prestamoData, error: prestamoError } = await supabase
        .from('prestamo')
        .insert({
          id_usuario: parseInt(form.idUsuario),
          fecha_devolucion: form.fechaDevolucion,
          observacion: form.observacion || null,
          estado: 'ACTIVO'
        })
        .select()
        .single();

      if (prestamoError) throw prestamoError;

      // 2. Guardar los detalles (equipos seleccionados)
      const detalles = articulosSeleccionados.map(id => ({
        id_prestamo: prestamoData.id_prestamo,
        id_articulo: parseInt(id)
      }));

      const { error: detallesError } = await supabase.from('detalle_prestamo').insert(detalles);
      if (detallesError) throw detallesError;

      setMensaje({ tipo: 'exito', texto: '¡Préstamo registrado exitosamente!' });
      setForm({ idUsuario: '', fechaDevolucion: '', observacion: '' });
      setArticulosSeleccionados([]);
      
      // Recargar artículos para que desaparezcan de la lista los prestados
      const { data: nuevosArticulos } = await supabase.from('articulo').select('id_articulo, codigo, nombre').eq('estado', 'DISPONIBLE');
      setListas((prev: any) => ({ ...prev, articulos: nuevosArticulos || [] }));

    } catch (error: any) {
      console.error("Error detallado de la base de datos:", error);
      setMensaje({ tipo: 'error', texto: error.message });
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-500">Cargando...</div>;

  return (
    <main className="p-8 bg-slate-50 min-h-screen">
      <div className="max-w-xl mx-auto bg-white p-8 rounded-xl shadow-sm border border-slate-200">
        <h1 className="text-2xl font-bold text-slate-900 mb-6">Registrar Préstamo</h1>
        {mensaje.texto && <div className={`p-3 mb-6 rounded-lg text-sm ${mensaje.tipo === 'error' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-700'}`}>{mensaje.texto}</div>}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="grid grid-cols-2 gap-4">
            <Select label="Usuario (Prestatario)" name="idUsuario" value={form.idUsuario} onChange={handleChange} options={listas.usuarios} idKey="id_usuario" valKey="nombre" required />
            <Input label="Fecha de Devolución" name="fechaDevolucion" type="date" value={form.fechaDevolucion} onChange={handleChange} required min={new Date().toISOString().split('T')[0]} />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-700">Seleccionar Equipos Disponibles</label>
            <div className="border border-slate-300 rounded-lg p-3 max-h-48 overflow-y-auto bg-slate-50 space-y-2">
              {listas.articulos.length === 0 ? (
                <p className="text-sm text-slate-500 italic">No hay equipos disponibles para prestar.</p>
              ) : (
                listas.articulos.map((art: any) => (
                  <label key={art.id_articulo} className="flex items-center gap-3 p-2 bg-white rounded border border-slate-200 cursor-pointer hover:bg-blue-50 transition-colors">
                    <input type="checkbox" checked={articulosSeleccionados.includes(art.id_articulo.toString())} onChange={() => handleArticuloToggle(art.id_articulo.toString())} className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500" />
                    <span className="text-sm text-slate-800 font-medium">{art.codigo} - {art.nombre}</span>
                  </label>
                ))
              )}
            </div>
            <p className="text-xs text-slate-500">{articulosSeleccionados.length} equipo(s) seleccionado(s)</p>
          </div>

          <label className="text-sm font-medium text-slate-700">Observación (Opcional)<textarea name="observacion" value={form.observacion} onChange={handleChange} className="w-full border border-slate-300 p-2.5 rounded-lg mt-1 outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 bg-white" rows={2} /></label>
          <button type="submit" disabled={loading} className="w-full bg-blue-600 text-white font-medium py-3 rounded-lg hover:bg-blue-700 transition-colors mt-2 disabled:bg-blue-400">{loading ? 'Procesando...' : 'Registrar Préstamo'}</button>
          <button type="button" onClick={() => router.push('/')} className="w-full text-blue-600 hover:bg-blue-50 font-medium py-3 rounded-lg transition-colors">Cancelar y Volver</button>
        </form>
      </div>
    </main>
  );
}

const Input = ({ label, ...props }: any) => <label className="text-sm font-medium text-slate-700 flex flex-col">{label}<input className="border border-slate-300 p-2.5 rounded-lg mt-1 outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 bg-white" {...props} /></label>;
const Select = ({ label, options, idKey, valKey, ...props }: any) => <label className="text-sm font-medium text-slate-700 flex flex-col">{label}<select className="border border-slate-300 p-2.5 rounded-lg mt-1 outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 bg-white" {...props}><option value="">Seleccione...</option>{options.map((o: any) => <option key={o[idKey]} value={o[idKey]}>{o[valKey]}</option>)}</select></label>;
