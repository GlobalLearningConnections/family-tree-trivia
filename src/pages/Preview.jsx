import { useParams, Navigate } from 'react-router-dom'

// A round now plays right on its stop's own page. Older links and bookmarks end up there.
export default function Preview() {
  const { code, stop } = useParams()
  return <Navigate to={`/host/${code}/stops/${stop}`} state={{ demo: true }} replace />
}
