import { createClient } from '@supabase/supabase-js'

const url = typeof import.meta.env.VITE_SUPABASE_URL === 'string'
  ? import.meta.env.VITE_SUPABASE_URL.trim()
  : ''
const chave = typeof import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY === 'string'
  ? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY.trim()
  : ''

// Só a chave pública entra no browser. A service_role fica fora do frontend.
export const supabaseConfigurado = Boolean(url && chave)

export const supabase = supabaseConfigurado ? createClient(url, chave) : null

export function exigirSupabase() {
  if (!supabase) {
    throw new Error(
      'Falta a configuração do Supabase. Copie .env.example para .env e preencha VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY com a chave pública. Não use a service_role no frontend.',
    )
  }
  return supabase
}
