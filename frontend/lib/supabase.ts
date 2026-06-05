import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Inicializamos el cliente apuntando al esquema por defecto (public)
export const supabase = createClient(supabaseUrl, supabaseKey);