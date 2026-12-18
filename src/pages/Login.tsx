import { useState } from 'react'; import { useForm } from 'react-hook-form'; import { zodResolver } from '@hookform/resolvers/zod'; import { z } from 'zod'
import { Eye, EyeOff, BookOpen, User, Lock, Library, ShieldCheck, Loader2 } from 'lucide-react'; import { Navigate, useNavigate } from 'react-router-dom'; import { useAuth } from '../contexts/AuthContext'; import { Alert } from '../components/ui'
const schema = z.object({ usuario: z.string().min(3, 'Informe e-mail ou usuário'), senha: z.string().min(6, 'Mínimo de 6 caracteres') })
export default function Login() {
  const { user, login } = useAuth(); const nav = useNavigate(); const [ver, setVer] = useState(false); const [erro, setErro] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })
  if (user) return <Navigate to="/" />
  const onSubmit = handleSubmit(async d => { setErro(''); try { await login(d.usuario, d.senha); nav('/') } catch (e: any) { setErro(e.message) } })
  return <div className="grid min-h-screen bg-[#f8f7f9] lg:grid-cols-2">
    
    <div className="relative hidden flex-col justify-between overflow-hidden bg-[url('/login-bg.jpg')] bg-cover bg-center bg-no-repeat p-12 text-white lg:flex">
      <div className="absolute inset-0 bg-[#68466B]/25" />
      <div className="relative flex items-center gap-3 text-xl font-bold"><span className="grid h-11 w-11 place-items-center rounded-xl bg-mint text-plum"><BookOpen /></span>Biblioteca</div>
      <div className="anim-rise relative space-y-4"><Library size={44} className="text-mint" /><h1 className="text-4xl font-bold leading-tight">Seu acervo, organizado do jeito certo.</h1><p className="max-w-md text-white/75">Clientes, livros, empréstimos, devoluções e advertências em um painel único e simples de usar.</p></div>
      <p className="relative flex items-center gap-2 text-sm text-white/70"><ShieldCheck size={16} />Acesso restrito a bibliotecários autorizados</p></div>
    <div className="flex items-center justify-center p-6"><form onSubmit={onSubmit} className="anim-rise w-full max-w-sm space-y-5 rounded-2xl border border-plum/10 bg-white p-8 shadow-card" noValidate>
      <div><h2 className="text-2xl font-bold text-ink">Bem-vindo(a)</h2><p className="mt-1 text-sm text-stone-500">Entre com sua conta para acessar o painel.</p></div>
      {erro && <Alert tipo="erro">{erro}</Alert>}
      <div><label htmlFor="u" className="mb-1 block text-sm font-medium">E-mail ou usuário</label><div className="group relative"><User size={17} className="pointer-events-none absolute left-3.5 top-3 text-stone-400 transition group-focus-within:text-brand" /><input id="u" className="inp pl-10" autoComplete="username" {...register('usuario')} /></div>{errors.usuario && <p className="mt-1 text-xs text-red-600">{errors.usuario.message}</p>}</div>
      <div><label htmlFor="s" className="mb-1 block text-sm font-medium">Senha</label><div className="group relative"><Lock size={17} className="pointer-events-none absolute left-3.5 top-3 text-stone-400 transition group-focus-within:text-brand" /><input id="s" type={ver ? 'text' : 'password'} className="inp px-10" autoComplete="current-password" {...register('senha')} /><button type="button" aria-label={ver ? 'Ocultar senha' : 'Mostrar senha'} className="absolute right-3 top-2.5 text-stone-400 transition hover:text-plum" onClick={() => setVer(!ver)}>{ver ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>{errors.senha && <p className="mt-1 text-xs text-red-600">{errors.senha.message}</p>}</div>
      <button className="btn w-full py-3" disabled={isSubmitting}>{isSubmitting ? <><Loader2 size={16} className="animate-spin" />Entrando…</> : 'Entrar'}</button></form></div></div>
}
