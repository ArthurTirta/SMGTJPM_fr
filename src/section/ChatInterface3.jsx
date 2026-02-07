import { useEffect, useRef, useState } from 'react'

function ChatInterface3() {
  const mediaRecorderRef = useRef(null)
  const [permission, setPermission] = useState('idle')
  const [recording, setRecording] = useState(false)
  const [chunks, setChunks] = useState([])
  const [conversations, setConversations] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [lang, setLang] = useState('id')
  const [task, setTask] = useState('transcribe')
  const currentAudioRef = useRef(null)

  useEffect(() => {
    navigator.mediaDevices?.getUserMedia({ audio: true })
      .then(() => setPermission('granted'))
      .catch(() => setPermission('denied'))
  }, [])

  const startRecording = async () => {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mr = new MediaRecorder(stream)
      mediaRecorderRef.current = mr
      setChunks([])

      mr.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          setChunks(prev => [...prev, e.data])
        }
      }

      mr.onstop = () => {
        stream.getTracks().forEach(t => t.stop())
      }

      mr.start()
      setRecording(true)
    } catch (err) {
      setError('Tidak bisa mengakses mikrofon')
    }
  }

  const stopRecording = () => {
    const mr = mediaRecorderRef.current
    if (mr && mr.state !== 'inactive') {
      mr.stop()
    }
    setRecording(false)
  }

  const base64ToBlob = (base64, mimeType = 'audio/pcm') => {
    const byteCharacters = atob(base64)
    const byteNumbers = new Array(byteCharacters.length)
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i)
    }
    const byteArray = new Uint8Array(byteNumbers)
    return new Blob([byteArray], { type: mimeType })
  }

  const uploadAndTranscribe = async () => {
    setLoading(true)
    setError('')
    
    try {
      const blob = new Blob(chunks, { type: 'audio/webm' })
      const form = new FormData()
      form.append('audio', blob, 'audio.webm')
      form.append('language', lang)
      form.append('task', task)

      const res = await fetch('http://127.0.0.1:5000/transcribe', {
        method: 'POST',
        body: form
      })

      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `HTTP ${res.status}`)
      }

      const data = await res.json()
      
      if (!data.success) {
        throw new Error('Transcription failed')
      }

      // Add user message
      const userMessage = {
        id: Date.now(),
        type: 'user',
        text: data.transcription.text,
        timestamp: Date.now(),
        processingTime: data.transcription.time_ms
      }
      
      // Add LLM response
      const llmMessage = {
        id: Date.now() + 1,
        type: 'llm',
        text: data.gemini_response.transcript,
        timestamp: Date.now(),
        processingTime: data.gemini_response.time_ms,
        audioBase64: data.gemini_response.audio_base64,
        audioUrl: null
      }

      setConversations(prev => [...prev, userMessage, llmMessage])

      // Auto-play audio response
      if (data.gemini_response.audio_base64) {
        playAudioFromBase64(data.gemini_response.audio_base64, llmMessage.id)
      }

      // Clear chunks after successful send
      setChunks([])

    } catch (err) {
      setError(err.message || 'Gagal memproses audio')
      console.error('Error:', err)
    } finally {
      setLoading(false)
    }
  }

  const playAudioFromBase64 = (base64Audio, messageId) => {
    try {
      // Stop current audio if playing
      if (currentAudioRef.current) {
        currentAudioRef.current.pause()
        currentAudioRef.current = null
      }

      // Gemini Live returns raw PCM audio, we need to handle it properly
      // For now, try as audio/pcm or audio/wav
      const blob = base64ToBlob(base64Audio, 'audio/pcm')
      const url = URL.createObjectURL(blob)
      
      // Update conversation with audio URL
      setConversations(prev => prev.map(msg => 
        msg.id === messageId ? { ...msg, audioUrl: url } : msg
      ))
      
      // Play audio
      const audio = new Audio(url)
      currentAudioRef.current = audio
      
      audio.play().catch(err => {
        console.error('Error playing audio:', err)
        // If PCM doesn't work, the audio format might need conversion
        // This is a limitation - Gemini Live audio might need server-side conversion
      })

      audio.onended = () => {
        currentAudioRef.current = null
      }
    } catch (err) {
      console.error('Error playing audio:', err)
      
      setError('Gagal memutar audio')
    }
  }

  const replayAudio = (message) => {
    if (message.audioBase64) {
      playAudioFromBase64(message.audioBase64, message.id)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col">
      {/* Header */}
      <div className="bg-white shadow-md border-b p-4">
        <h1 className="text-2xl font-bold text-center text-indigo-600">
          English Conversation Practice
        </h1>
        <p className="text-center text-sm text-gray-600 mt-1">
          Powered by Whisper + Gemini Live
        </p>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* LLM Section */}
        <div className="flex-1 p-6 overflow-y-auto">
          <h2 className="text-lg font-semibold mb-4 text-center text-indigo-700">
            AI Assistant
          </h2>
          <div className="space-y-4">
            {conversations.filter(msg => msg.type === 'llm').map((message) => (
              <div key={message.id} className="flex justify-start">
                <div className="max-w-md">
                  <div className="text-xs text-gray-500 mb-1 flex items-center gap-2">
                    <span className="bg-indigo-100 px-2 py-1 rounded">
                      {message.processingTime}ms
                    </span>
                  </div>
                  <div className="bg-white border-2 border-indigo-200 rounded-2xl p-4 shadow-sm">
                    <p className="text-sm text-gray-800 leading-relaxed">
                      {message.text}
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                      <button
                        onClick={() => replayAudio(message)}
                        disabled={!message.audioBase64}
                        className="px-3 py-1.5 bg-indigo-600 text-white text-xs rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                      >
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" />
                        </svg>
                        Play
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Center Microphone */}
        <div className="flex flex-col items-center justify-center px-8 bg-white shadow-lg">
          <div className="relative">
            <button
              onClick={recording ? stopRecording : startRecording}
              disabled={permission !== 'granted' || loading}
              className={`w-20 h-20 rounded-full flex items-center justify-center text-white transition-all shadow-lg ${
                recording 
                  ? 'bg-red-500 animate-pulse scale-110' 
                  : 'bg-gradient-to-br from-yellow-400 to-orange-500 hover:scale-105'
              } ${permission !== 'granted' || loading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 24 24">
                {recording ? (
                  <rect x="6" y="4" width="12" height="16" rx="2" />
                ) : (
                  <>
                    <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/>
                    <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>
                  </>
                )}
              </svg>
            </button>
            {recording && (
              <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 whitespace-nowrap">
                <span className="text-xs text-red-600 font-medium">Recording...</span>
              </div>
            )}
          </div>
          
          <div className="my-6 bg-gray-300 h-32 w-0.5"></div>
          
          <button
            onClick={uploadAndTranscribe}
            disabled={chunks.length === 0 || loading}
            className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-md transition-all hover:shadow-lg font-medium"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                </svg>
                Processing...
              </span>
            ) : 'Send'}
          </button>
        </div>

        {/* YOU Section */}
        <div className="flex-1 p-6 overflow-y-auto">
          <h2 className="text-lg font-semibold mb-4 text-center text-gray-700">
            You
          </h2>
          <div className="space-y-4">
            {conversations.filter(msg => msg.type === 'user').map((message) => (
              <div key={message.id} className="flex justify-end">
                <div className="max-w-md">
                  <div className="text-xs text-gray-500 mb-1 text-right">
                    <span className="bg-gray-200 px-2 py-1 rounded">
                      {message.processingTime}ms
                    </span>
                  </div>
                  <div className="bg-gradient-to-br from-gray-700 to-gray-900 text-white rounded-2xl p-4 shadow-md">
                    <p className="text-sm leading-relaxed">{message.text}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white border-t shadow-lg p-4">
        <div className="flex items-center justify-center gap-6 flex-wrap">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Language:</label>
            <select 
              className="border-2 border-gray-300 px-3 py-1.5 rounded-lg text-sm focus:border-indigo-500 focus:outline-none" 
              value={lang} 
              onChange={e => setLang(e.target.value)}
            >
              <option value="id">Indonesian</option>
              <option value="en">English</option>
              <option value="auto">Auto</option>
            </select>
          </div>
          
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Task:</label>
            <select 
              className="border-2 border-gray-300 px-3 py-1.5 rounded-lg text-sm focus:border-indigo-500 focus:outline-none" 
              value={task} 
              onChange={e => setTask(e.target.value)}
            >
              <option value="transcribe">Transcribe</option>
              <option value="translate">Translate</option>
            </select>
          </div>

          <div className="text-xs text-gray-500">
            {chunks.length > 0 && `${chunks.length} chunk(s) recorded`}
          </div>
        </div>
        
        {error && (
          <div className="mt-3 bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-red-600 text-sm text-center">{error}</p>
          </div>
        )}
        
        {permission === 'denied' && (
          <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <p className="text-yellow-700 text-sm text-center">
              Please allow microphone access in your browser settings.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default ChatInterface3