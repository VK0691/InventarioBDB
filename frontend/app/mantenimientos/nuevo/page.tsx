'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function NuevoMantenimientoPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '' });

  // Estado del formulario
  const [form, setForm] = useState({ idArticulo: '', tipo: '', fecha: '', observacion: '' });
  const [articulos, setArticulos] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      if (!localStorage.getItem('usuario_fisei')) return router.push('/login');

      // Solo cargamos los equipos que estén disponibles para enviarlos a mantenimiento
      const { data, error } = await supabase
        .from('articulo')
        .select('id_articulo, codigo, nombre')
        .eq('estado', 'DISPONIBLE');

      if (error) console.error("Error cargando artículos:", error.message);
      setArticulos(data || []);
      setLoading(false);
    };
    fetchData();
  }, [router]);

  const handleChange = (e: any) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMensaje({ tipo: '', texto: '' });

    try {
      // 1. Guardar el registro de Mantenimiento
      const { error: mantError } = await supabase
        .from('mantenimiento')
        .insert({
          id_articulo: parseInt(form.idArticulo),
          tipo: form.tipo,
          fecha: form.fecha,
          observacion: form.observacion || null,
          estado: 'PENDIENTE' // Por defecto entra como pendiente
        });

      if (mantError) throw mantError;

      // 2. Actualizar el estado del equipo a "MANTENIMIENTO"
      const { error: updateError } = await supabase
        .from('articulo')
        .update({ estado: 'MANTENIMIENTO' })
        .eq('id_articulo', parseInt(form.idArticulo));

      if (updateError) throw updateError;

      setMensaje({ tipo: 'exito', texto: '¡Mantenimiento registrado y equipo actualizado!' });
      setForm({ idArticulo: '', tipo: '', fecha: '', observacion: '' });

      // Recargar artículos para quitar el que acabamos de enviar a mantenimiento
      const { data: nuevosArticulos } = await supabase.from('articulo').select('id_articulo, codigo, nombre').eq('estado', 'DISPONIBLE');
      setArticulos(nuevosArticulos || []);

    } catch (error: any) {
      console.error("Error BD:", error);
      setMensaje({ tipo: 'error', texto: error.message });
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-500">Cargando...</div>;

  return (
    <main className="p-8 bg-slate-50 min-h-screen">
      <div className="max-w-xl mx-auto bg-white p-8 rounded-xl shadow-sm border border-slate-200">
        <h1 className="text-2xl font-bold text-slate-900 mb-6">Registrar Mantenimiento</h1>
        {mensaje.texto && <div className={`p-3 mb-6 rounded-lg text-sm ${mensaje.tipo === 'error' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-700'}`}>{mensaje.texto}</div>}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <Select label="Seleccionar Equipo" name="idArticulo" value={form.idArticulo} onChange={handleChange} required>
            <option value="">Seleccione un equipo disponible...</option>
            {articulos.map((a: any) => <option key={a.id_articulo} value={a.id_articulo}>{a.codigo} - {a.nombre}</option>)}
          </Select>

          <div className="grid grid-cols-2 gap-4">
            <Select label="Tipo de Mantenimiento" name="tipo" value={form.tipo} onChange={handleChange} required>
              <option value="">Seleccione...</option>
              <option value="PREVENTIVO">Preventivo (Limpieza/Revisión)</option>
              <option value="CORRECTIVO">Correctivo (Reparación)</option>
            </Select>
            <Input label="Fecha Programada" name="fecha" type="date" value={form.fecha} onChange={handleChange} required />
          </div>

          <label className="text-sm font-medium text-slate-700">Detalles o Falla Reportada (Opcional)<textarea name="observacion" value={form.observacion} onChange={handleChange} className="w-full border border-slate-300 p-2.5 rounded-lg mt-1 outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 bg-white" rows={3} /></label>
          
          <button type="submit" disabled={loading} className="w-full bg-amber-600 text-white font-medium py-3 rounded-lg hover:bg-amber-700 transition-colors mt-2 disabled:bg-amber-400">{loading ? 'Procesando...' : 'Enviar a Mantenimiento'}</button>
          <button type="button" onClick={() => router.push('/')} className="w-full text-blue-600 hover:bg-blue-50 font-medium py-3 rounded-lg transition-colors">Cancelar y Volver</button>
        </form>
      </div>
    </main>
  );
}

// Mini componentes reutilizables
const Input = ({ label, ...props }: any) => <label className="text-sm font-medium text-slate-700 flex flex-col">{label}<input className="border border-slate-300 p-2.5 rounded-lg mt-1 outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 bg-white" {...props} /></label>;
const Select = ({ label, children, ...props }: any) => <label className="text-sm font-medium text-slate-700 flex flex-col">{label}<select className="border border-slate-300 p-2.5 rounded-lg mt-1 outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 bg-white" {...props}>{children}</select></label>;
