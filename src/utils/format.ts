const p = (n: number) => String(n).padStart(2, '0')
export const fmtData = (iso?: string | null) => { if (!iso) return '—'; const d = new Date(iso); return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}` }
export const fmtDataHora = (iso?: string | null) => { if (!iso) return '—'; const d = new Date(iso); return `${fmtData(iso)} ${p(d.getHours())}:${p(d.getMinutes())}` }
export const maskCpf = (c: string) => { const n = c.replace(/\D/g, ''); return `${n.slice(0, 3)}.***.***-${n.slice(9)}` }
export const addDias = (iso: string, d: number) => { const x = new Date(iso); x.setDate(x.getDate() + d); return x.toISOString() }
export const diasAtraso = (prev: string, fim = new Date().toISOString()) => Math.max(0, Math.floor((+new Date(fim) - +new Date(prev)) / 864e5))
export const cpfValido = (c: string) => { const n = c.replace(/\D/g, ''); if (n.length !== 11 || /^(\d)\1+$/.test(n)) return false; const d = (l: number) => { let s = 0; for (let i = 0; i < l; i++) s += +n[i] * (l + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r }; return d(9) === +n[9] && d(10) === +n[10] }
