import { api } from './api'; import { env } from '../config/env'; import type { Usuario } from '../types'
const demo: Usuario = { id: 1, nome: 'Bibliotecário Demo', perfil: 'bibliotecario' }
export const authService = {
  async login(usuario: string, senha: string): Promise<Usuario> {
    if (env.demo) { if (usuario === 'admin' && senha === '123456') { sessionStorage.setItem('demo', '1'); return demo } throw new Error('Credenciais inválidas.') }
    const { data } = await api.post('/auth/login', { usuario, senha }); if (data.token) sessionStorage.setItem('token', data.token); return data.usuario
  },
  async me(): Promise<Usuario> { if (env.demo) { if (sessionStorage.getItem('demo')) return demo; throw new Error('Sem sessão') } return (await api.get('/auth/me')).data },
  async logout() { sessionStorage.clear(); if (!env.demo) await api.post('/auth/logout').catch(() => {}) }
}
