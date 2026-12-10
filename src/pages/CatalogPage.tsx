import { Input } from '../components/ui/Input'
import { ManhwaCard } from '../components/manhwa/ManhwaCard'

// Datos temporales para revisar el diseño. En la Fase 6 vendrán de Supabase.
const demo = [
  { slug: 'demo-1', title: 'La torre de los mil pisos', rating: 9.2, readers: 1840 },
  { slug: 'demo-2', title: 'Crónicas del espadachín sin nombre', rating: 8.7, readers: 1210 },
  { slug: 'demo-3', title: 'Flor de invierno en el palacio', rating: 8.9, readers: 960 },
  { slug: 'demo-4', title: 'El regreso del mago de rango F', rating: 7.8, readers: 640 },
  { slug: 'demo-5', title: 'Café a medianoche', rating: 0, readers: 12 },
  { slug: 'demo-6', title: 'Hijo del dragón de jade', rating: 9.5, readers: 2310 },
]

export default function CatalogPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-4xl font-bold">Catálogo</h1>
          <p className="mt-1 text-muted">Encuentra tu próxima historia.</p>
        </div>
        <div className="w-full sm:w-80">
          <Input label="Buscar por título" hideLabel placeholder="Buscar por título" type="search" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {demo.map((m) => (
          <ManhwaCard key={m.slug} {...m} />
        ))}
      </div>
    </div>
  )
}
