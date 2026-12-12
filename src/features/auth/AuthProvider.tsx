import { useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../../lib/supabase'
import { AuthContext, type Profile } from './authContext'

async function fetchProfile(userId: string | undefined): Promise<Profile | null> {
  if (!userId) return null
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) console.error('No se pudo cargar el perfil:', error.message)
  return data
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      // Supabase recomienda no hacer otras consultas dentro de este callback:
      // se difieren con setTimeout para evitar bloqueos.
      setTimeout(async () => {
        setProfile(await fetchProfile(newSession?.user.id))
        setLoading(false)
      }, 0)
    })
    return () => subscription.unsubscribe()
  }, [])

  const refreshProfile = async () => {
    setProfile(await fetchProfile(session?.user.id))
  }

  // Solo para mostrar u ocultar elementos de la interfaz.
  // La seguridad real la imponen las políticas RLS en la base de datos.
  const isAdmin = session?.user.app_metadata?.role === 'admin'

  return (
    <AuthContext.Provider value={{ session, profile, isAdmin, loading, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  )
}
