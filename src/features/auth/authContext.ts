import { createContext } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Database } from '../../types/database'

export type Profile = Database['public']['Tables']['profiles']['Row']

export interface AuthContextValue {
  session: Session | null
  profile: Profile | null
  isAdmin: boolean
  loading: boolean
  refreshProfile: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)
