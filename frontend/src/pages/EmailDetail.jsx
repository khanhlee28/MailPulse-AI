import { useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'

/**
 * Modern EmailDetail redirector:
 * Seamlessly routes all single email URLs directly to the 3-Column Split-Pane Studio in /inbox.
 */
export default function EmailDetail() {
  const { messageId } = useParams()
  const navigate = useNavigate()

  useEffect(() => {
    if (messageId) {
      navigate(`/inbox?selected=${messageId}`, { replace: true })
    } else {
      navigate('/inbox', { replace: true })
    }
  }, [messageId, navigate])

  return null
}
