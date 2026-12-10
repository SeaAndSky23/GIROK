import { useEffect, useState } from 'react'

export default function App() {
  const [estado, setEstado] = useState('Comprobando conexión...')

  useEffect(() => {
    fetch(`${import.meta.env.VITE_SUPABASE_URL}/auth/v1/health`, {
      headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
    })
      .then((r) => setEstado(r.ok ? '✅ Conectado a Supabase' : `❌ Error ${r.status}`))
      .catch(() => setEstado('❌ No se pudo conectar'))
  }, [])

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center gap-3">
      <h1 className="text-5xl font-bold tracking-tight">Girok</h1>
      <p className="text-zinc-400">Tu mundo de historias. Tu biblioteca. Tu progreso.</p>
      <p className="mt-4 rounded-lg bg-zinc-900 px-4 py-2 text-sm">{estado}</p>
    </main>
  )
}