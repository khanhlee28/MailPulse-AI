import { useEffect, useState } from 'react'
import api from '../services/api'

export default function useAuthConfig() {
  const [config, setConfig] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    api.get('/auth/config').then(({ data }) => {
      if (active) setConfig(data)
    }).catch(() => {
      if (active) setError('Không thể tải cấu hình đăng nhập. Vui lòng thử lại sau.')
    })
    return () => { active = false }
  }, [])
  return { config, configLoading: !config && !error, configError: error }
}
