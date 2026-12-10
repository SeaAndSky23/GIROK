import { useParams } from 'react-router'
import { PagePlaceholder } from '../components/PagePlaceholder'

export default function ProfilePage() {
  const { username } = useParams()
  return <PagePlaceholder title="Perfil público" phase="Fase 5" detail={`@${username}`} />
}
