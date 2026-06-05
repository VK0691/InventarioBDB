'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function DetalleArticuloPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id; // Obtiene el ID dinámico de la URL
  
  const [articulo, setArticulo] = useState<any>(null);
  const [imagenes, setImagenes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const fetchDetalle = async () => {
      if (!localStorage.getItem('usuario_fisei')) return router.push('/login');

      try {
        // 1. Obtener la información del artículo y sus relaciones
        const { data: artData, error: artError } = await supabase
          .from('articulo')
          .select(`
            *,
            categoria (nombre),
            ubicacion (nombre),
            usuario (nombre)
          `)
          .eq('id_articulo', id)
          .single();

        if (artError) throw artError;
        
        // 2. Obtener las imágenes del artículo (si las tiene)
        const { data: imgData, error: imgError } = await supabase
          .from('imagen_articulo')
          .select('*')
          .eq('id_articulo', id);
          
        if (imgError) throw imgError;

        setArticulo(artData);
        setImagenes(imgData || []);
      } catch (err: any) {
        console.error("Error al cargar detalles:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    
    if (id) fetchDetalle();
  }, [id, router]);

  // Función para subir una imagen nueva
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploading(true);
      
      // 1. Generar un nombre único y subir el archivo físico al Storage de Supabase
      const fileExt = file.name.split('.').pop();
      const fileName = `${id}-${Math.random()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('articulos')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // 2. Obtener la URL pública de la imagen recién subida
      const { data: { publicUrl } } = supabase.storage.from('articulos').getPublicUrl(fileName);

      // 3. Guardar el registro en nuestra tabla SQL (imagen_articulo)
      const { error: dbError } = await supabase.from('imagen_articulo').insert({
        id_articulo: parseInt(id as string),
        url_imagen: publicUrl,
        descripcion: `Imagen subida del equipo ${articulo?.codigo}`
      });
      if (dbError) throw dbError;

      // 4. Actualizar la vista inmediatamente
      setImagenes([{ url_imagen: publicUrl }]);
    } catch (err: any) {
      console.error("Error subiendo imagen:", err);
      alert("Ocurrió un error al subir la imagen: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-500">Cargando detalles del equipo...</div>;
  if (error) return <div className="min-h-screen flex flex-col items-center justify-center text-red-600 gap-4"><p>Error: {error}</p><button onClick={() => router.push('/')} className="text-blue-600 underline">Volver</button></div>;
  if (!articulo) return <div className="min-h-screen flex flex-col items-center justify-center text-slate-500 gap-4"><p>El artículo no existe.</p><button onClick={() => router.push('/')} className="text-blue-600 underline">Volver</button></div>;

  return (
    <main className="p-8 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto">
        <header className="mb-6 flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Detalle del Equipo</h1>
            <p className="text-slate-500 mt-1">Consulta toda la información técnica y estado actual.</p>
          </div>
          <button onClick={() => router.push('/')} className="bg-slate-200 hover:bg-slate-300 text-slate-800 px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            Volver al Dashboard
          </button>
        </header>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col md:flex-row">
          {/* Columna Izquierda: Imagen */}
          <div className="w-full md:w-2/5 bg-slate-100 flex items-center justify-center p-8 border-b md:border-b-0 md:border-r border-slate-200 min-h-[300px]">
            {imagenes.length > 0 ? (
              <img src={imagenes[0].url_imagen} alt={imagenes[0].descripcion || articulo.nombre} className="max-w-full h-auto rounded-lg shadow-sm object-cover" />
            ) : (
              <div className="text-center text-slate-400 flex flex-col items-center">
                <svg className="w-16 h-16 mb-4 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                <p className="font-medium mb-4">No hay imagen registrada</p>
                <label className={`cursor-pointer bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2 px-4 rounded-lg transition-colors ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                  {uploading ? 'Subiendo...' : 'Subir Imagen'}
                  <input type="file" accept="image/*" className="hidden" onChange={handleUpload} disabled={uploading} />
                </label>
              </div>
            )}
          </div>

          {/* Columna Derecha: Datos */}
          <div className="w-full md:w-3/5 p-8">
            <div className="flex justify-between items-start mb-6">
              <div>
                <p className="text-sm font-mono text-blue-600 font-semibold mb-1">{articulo.codigo}</p>
                <h2 className="text-2xl font-bold text-slate-800">{articulo.nombre}</h2>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                articulo.estado === 'DISPONIBLE' ? 'bg-green-100 text-green-700' : articulo.estado === 'PRESTADO' ? 'bg-amber-100 text-amber-700' : articulo.estado === 'MANTENIMIENTO' ? 'bg-orange-100 text-orange-700' : 'bg-red-100 text-red-700'
              }`}>
                {articulo.estado}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-6 text-sm">
              <div><p className="text-slate-500 mb-1">Categoría</p><p className="font-medium text-slate-900">{articulo.categoria?.nombre || 'No definida'}</p></div>
              <div><p className="text-slate-500 mb-1">Ubicación</p><p className="font-medium text-slate-900">{articulo.ubicacion?.nombre || 'No definida'}</p></div>
              <div><p className="text-slate-500 mb-1">Responsable actual</p><p className="font-medium text-slate-900">{articulo.usuario?.nombre || 'Sin asignar'}</p></div>
              <div><p className="text-slate-500 mb-1">Valor Estimado</p><p className="font-medium text-slate-900">${articulo.valor_estimado}</p></div>
            </div>
            <div className="mt-6 border-t border-slate-100 pt-6"><p className="text-slate-500 mb-2 text-sm">Descripción del equipo</p><p className="text-slate-700 leading-relaxed text-sm">{articulo.descripcion || 'Este artículo no tiene una descripción detallada en el sistema.'}</p></div>
          </div>
        </div>
      </div>
    </main>
  );
}
