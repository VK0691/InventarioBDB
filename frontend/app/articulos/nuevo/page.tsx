'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function NuevoArticuloPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '' });
  
  // 1. Unificamos todo el formulario en un solo estado
  const [form, setForm] = useState({
    nombre: '', codigo: '', idCategoria: '', idUbicacion: '', idResponsable: '', valorEstimado: '', descripcion: ''
  });
  
  // 2. Estado para las listas desplegables (Le asignamos <any> para evitar el error de "never[]" en TypeScript)
  const [listas, setListas] = useState<any>({ categorias: [], ubicaciones: [], responsables: [] });

  useEffect(() => {
    const fetchData = async () => {
      if (!localStorage.getItem('usuario_fisei')) return router.push('/login');
      
      // Cargamos todas las listas al mismo tiempo
      const [cat, ubi, resp] = await Promise.all([
        supabase.from('categoria').select('id_categoria, nombre'),
        supabase.from('ubicacion').select('id_ubicacion, nombre'),
        supabase.from('usuario').select('id_usuario, nombre').in('id_rol', [1, 2, 3]) // Solo Admin, Resp, Docente
      ]);

      // Si hay errores de permisos (RLS) o de conexión, los mostramos en consola
      if (cat.error) console.error("Error cargando categorías:", cat.error.message);
      if (ubi.error) console.error("Error cargando ubicaciones:", ubi.error.message);
      if (resp.error) console.error("Error cargando responsables:", resp.error.message);
      
      setListas({ categorias: cat.data || [], ubicaciones: ubi.data || [], responsables: resp.data || [] });
      setLoading(false);
    };
    fetchData();
  }, [router]);

  // Función mágica para actualizar cualquier campo del formulario
  const handleChange = (e: any) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMensaje({ tipo: '', texto: '' });
    
    const { error } = await supabase.from('articulo').insert({
      nombre: form.nombre, codigo: form.codigo,
      id_categoria: parseInt(form.idCategoria), id_ubicacion: parseInt(form.idUbicacion),
      id_responsable: form.idResponsable ? parseInt(form.idResponsable) : null,
      valor_estimado: parseFloat(form.valorEstimado), descripcion: form.descripcion
    });

    if (error) {
      if (error.code === '23505') {
        setMensaje({ tipo: 'error', texto: 'El código de equipo ingresado ya existe. Por favor usa uno diferente.' });
      } else {
        setMensaje({ tipo: 'error', texto: error.message });
      }
    } else {
      setMensaje({ tipo: 'exito', texto: '¡Artículo registrado correctamente!' });
      setForm({ nombre: '', codigo: '', idCategoria: '', idUbicacion: '', idResponsable: '', valorEstimado: '', descripcion: '' }); // Limpiar
    }
    setLoading(false);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-500">Cargando...</div>;

  return (
    <main className="p-8 bg-slate-50 min-h-screen">
      <div className="max-w-xl mx-auto bg-white p-8 rounded-xl shadow-sm border border-slate-200">
        <h1 className="text-2xl font-bold text-slate-900 mb-6">Registrar Nuevo Equipo</h1>
        
        {mensaje.texto && <div className={`p-3 mb-6 rounded-lg text-sm ${mensaje.tipo === 'error' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-700'}`}>{mensaje.texto}</div>}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <Input label="Nombre del Equipo" name="nombre" value={form.nombre} onChange={handleChange} required />
          <Input label="Código Institucional" name="codigo" value={form.codigo} onChange={handleChange} required />
          
          <div className="grid grid-cols-2 gap-4">
            <Select label="Categoría" name="idCategoria" value={form.idCategoria} onChange={handleChange} options={listas.categorias} idKey="id_categoria" valKey="nombre" required />
            <Select label="Ubicación" name="idUbicacion" value={form.idUbicacion} onChange={handleChange} options={listas.ubicaciones} idKey="id_ubicacion" valKey="nombre" required />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <Select label="Responsable (Opcional)" name="idResponsable" value={form.idResponsable} onChange={handleChange} options={listas.responsables} idKey="id_usuario" valKey="nombre" />
            <Input label="Valor Estimado ($)" name="valorEstimado" type="number" min="0.01" step="0.01" value={form.valorEstimado} onChange={handleChange} required />
          </div>
          
          <label className="text-sm font-medium text-slate-700">Descripción (Opcional)
            <textarea name="descripcion" value={form.descripcion} onChange={handleChange} className="w-full border border-slate-300 p-2.5 rounded-lg mt-1 outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 bg-white" rows={3} />
          </label>

          <button type="submit" disabled={loading} className="w-full bg-blue-600 text-white font-medium py-3 rounded-lg hover:bg-blue-700 transition-colors mt-2 disabled:bg-blue-400">
            {loading ? 'Guardando...' : 'Guardar Artículo'}
          </button>
          <button type="button" onClick={() => router.push('/')} className="w-full text-blue-600 hover:bg-blue-50 font-medium py-3 rounded-lg transition-colors">Cancelar y Volver</button>
        </form>
      </div>
    </main>
  );
}

// --- MINI-COMPONENTES REUTILIZABLES ---
// Extraemos el diseño del input y select para no repetir código HTML
const Input = ({ label, ...props }: any) => (
  <label className="text-sm font-medium text-slate-700 flex flex-col">{label}
    <input className="border border-slate-300 p-2.5 rounded-lg mt-1 outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 bg-white" {...props} />
  </label>
);

const Select = ({ label, options, idKey, valKey, ...props }: any) => (
  <label className="text-sm font-medium text-slate-700 flex flex-col">{label}
    <select className="border border-slate-300 p-2.5 rounded-lg mt-1 outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 bg-white" {...props}>
      <option value="">Seleccione...</option>
      {options.map((o: any) => <option key={o[idKey]} value={o[idKey]}>{o[valKey]}</option>)}
    </select>
  </label>
);