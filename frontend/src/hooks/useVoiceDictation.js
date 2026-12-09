import { useCallback, useEffect, useRef, useState } from 'react'

function getSpeechRecognitionConstructor() {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

function mapSpeechError(errorCode) {
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Quyền truy cập Micro bị từ chối. Vui lòng cấp quyền Micro trong cài đặt trình duyệt.'
    case 'audio-capture':
      return 'Không tìm thấy thiết bị Micro khả dụng trên máy của bạn.'
    case 'no-speech':
      return 'Không phát hiện giọng nói. Hãy thử nói rõ và gần Micro hơn.'
    case 'network':
      return 'Không thể kết nối dịch vụ nhận diện giọng nói của trình duyệt.'
    case 'aborted':
      return ''
    default:
      return 'Không thể nhận diện giọng nói. Vui lòng thử lại hoặc nhập văn bản thủ công.'
  }
}

export function useVoiceDictation({ onTranscript, initialLanguage = 'vi-VN' } = {}) {
  const RecognitionCtor = getSpeechRecognitionConstructor()
  const isSupported = Boolean(RecognitionCtor)

  const [isListening, setIsListening] = useState(false)
  const [interimTranscript, setInterimTranscript] = useState('')
  const [error, setError] = useState('')
  const [language, setLanguage] = useState(initialLanguage)

  const recognitionRef = useRef(null)
  const onTranscriptRef = useRef(onTranscript)

  useEffect(() => {
    onTranscriptRef.current = onTranscript
  }, [onTranscript])

  const stopListening = useCallback(() => {
    const instance = recognitionRef.current
    if (instance) {
      try {
        instance.stop()
      } catch {
        try {
          instance.abort()
        } catch {
          // ignore cleanup errors
        }
      }
      recognitionRef.current = null
    }
    setIsListening(false)
    setInterimTranscript('')
  }, [])

  useEffect(() => {
    return () => {
      const instance = recognitionRef.current
      if (instance) {
        try {
          instance.abort()
        } catch {
          // ignore unmount cleanup errors
        }
        recognitionRef.current = null
      }
    }
  }, [])

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognitionConstructor()
    if (!Ctor) {
      setError('Trình duyệt hiện tại chưa hỗ trợ Web Speech API. Vui lòng dùng Chrome/Edge hoặc nhập nội dung thủ công.')
      return false
    }

    stopListening()
    setError('')
    setInterimTranscript('')

    try {
      const recognition = new Ctor()
      recognition.lang = language
      recognition.continuous = true
      recognition.interimResults = true

      recognition.onresult = (event) => {
        let finalChunk = ''
        let interimChunk = ''
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i]
          const transcript = result[0]?.transcript || ''
          if (result.isFinal) {
            finalChunk += transcript
          } else {
            interimChunk += transcript
          }
        }
        setInterimTranscript(interimChunk.trim())
        if (finalChunk.trim() && onTranscriptRef.current) {
          onTranscriptRef.current(finalChunk.trim())
        }
      }

      recognition.onerror = (event) => {
        const mapped = mapSpeechError(event?.error)
        if (mapped) setError(mapped)
        setIsListening(false)
        setInterimTranscript('')
        recognitionRef.current = null
      }

      recognition.onend = () => {
        setIsListening(false)
        setInterimTranscript('')
        recognitionRef.current = null
      }

      recognitionRef.current = recognition
      recognition.start()
      setIsListening(true)
      return true
    } catch {
      setError('Không thể khởi động Micro. Vui lòng kiểm tra quyền truy cập Micro của trình duyệt.')
      setIsListening(false)
      recognitionRef.current = null
      return false
    }
  }, [language, stopListening])

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening()
    } else {
      startListening()
    }
  }, [isListening, startListening, stopListening])

  return {
    isSupported,
    isListening,
    interimTranscript,
    error,
    language,
    setLanguage,
    startListening,
    stopListening,
    toggleListening,
    clearError: () => setError(''),
  }
}
