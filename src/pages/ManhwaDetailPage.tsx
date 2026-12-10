import { useParams } from 'react-router'
import { PagePlaceholder } from '../components/PagePlaceholder'

export default function ManhwaDetailPage() {
  const { slug } = useParams()
  return <PagePlaceholder title="Detalle del manhwa" phase="Fase 6" detail={slug} />
}
