'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function LoginPage() {
  const router = useRouter();
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Validación manual de formato de correo
    if (!correo.includes('@')) {
      setError('El formato del correo es inválido. Asegúrate de incluir el signo @.');
      setLoading(false);
      return;
    }

    try {
      // Consultar el usuario en tu tabla personalizada
      const { data, error: dbError } = await supabase
        .from('usuario')
        .select(`
          id_usuario, 
          nombre, 
          correo, 
          contrasena,
          rol(nombre_rol)
        `)
        .eq('correo', correo.trim())
        .maybeSingle(); 

      if (dbError) {
        console.error("Error de BD:", dbError);
        setError('Error interno de BD: ' + dbError.message);
        setLoading(false);
        return;
      } else if (!data) {
        setError('El correo ingresado no existe en el sistema.');
        setLoading(false);
        return;
      }

      // Comparamos la contraseña
      if (data.contrasena !== contrasena.trim()) {
        setError('La contraseña es incorrecta.');
        setLoading(false);
        return;
      }

      // Si el login es exitoso, guardamos los datos
      localStorage.setItem('usuario_fisei', JSON.stringify({
        id: data.id_usuario,
        nombre: data.nombre,
        correo: data.correo,
        rol: Array.isArray(data.rol) ? data.rol[0]?.nombre_rol : (data.rol as any)?.nombre_rol
      }));

      // Redirigir al panel principal
      router.push('/');
    } catch (err) {
      setError('Ocurrió un error inesperado al intentar conectar.');
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-slate-200 p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-slate-900">GITT FISEI</h1>
          <p className="text-slate-500 mt-2 text-sm">Gestión de Inventario Tecnológico</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Correo Institucional</label>
            <input
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="admin@fisei.edu.ec"
              className="w-full px-4 py-2 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Contraseña</label>
            <input
              type="password"
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-2 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
              required
            />
          </div>

          {error && (
            <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100 text-center">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg transition-colors disabled:bg-blue-400"
          >
            {loading ? 'Verificando...' : 'Ingresar al sistema'}
          </button>
        </form>
      </div>
    </main>
  );
}