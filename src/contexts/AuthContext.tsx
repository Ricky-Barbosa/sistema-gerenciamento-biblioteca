import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { authService } from '../services/authService'; import type { Usuario } from '../types'
interface Ctx { user: Usuario | null; loading: boolean; login: (u: string, s: string) => Promise<void>; logout: () => Promise<void> }
const AuthCtx = createContext<Ctx>(null!)
export const useAuth = () => useContext(AuthCtx)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Usuario | null>(null); const [loading, setLoading] = useState(true)
  useEffect(() => { authService.me().then(setUser).catch(() => setUser(null)).finally(() => setLoading(false)) }, [])
  const login = async (u: string, s: string) => { const usr = await authService.login(u, s); if (!['bibliotecario', 'administrador'].includes(usr.perfil)) throw new Error('Acesso não autorizado.'); setUser(usr) }
  const logout = async () => { await authService.logout(); setUser(null) }
  return <AuthCtx.Provider value={{ user, loading, login, logout }}>{children}</AuthCtx.Provider>
}
