import { useEffect, useRef, useState } from 'react'

// ========================================
// 🎨 CUSTOMIZABLE VARIABLES - Easy to change!
// ========================================
const AI_CONFIG = {
  name: 'Alex',
  role: 'Business English Coach',
  // Change avatar URL here - use any image URL you want
  avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex&backgroundColor=b6e3f4',
  // Alternative avatar options (uncomment to use):
  // avatarUrl: 'https://i.pravatar.cc/150?img=12', // Random avatar
  // avatarUrl: 'https://ui-avatars.com/api/?name=AI+Coach&background=6366f1&color=fff',
}

const DIFFICULTY_LEVELS = [
  { value: 'beginner', label: 'Beginner', color: 'bg-green-100 text-green-800' },
  { value: 'intermediate', label: 'Intermediate', color: 'bg-blue-100 text-blue-800' },
  { value: 'advanced', label: 'Advanced', color: 'bg-purple-100 text-purple-800' },
]

const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5]

function ChatInterface4() {
  // ========================================
  // STATE MANAGEMENT
  // ========================================
  const mediaRecorderRef = useRef(null)
  const audioRef = useRef(null)
  const messagesEndRef = useRef(null)
  const chatContainerRef = useRef(null)

  const [permission, setPermission] = useState('idle')
  const [recording, setRecording] = useState(false)
  const [chunks, setChunks] = useState([])
  const [loading, setLoading] = useState(false)
  const [ttsLoading, setTtsLoading] = useState(false)
  const [error, setError] = useState('')
  
  // Conversation state
  const [messages, setMessages] = useState([])
  const [currentAudioUrl, setCurrentAudioUrl] = useState(null)
  const [playbackSpeed, setPlaybackSpeed] = useState(1)
  const [difficulty, setDifficulty] = useState('beginner')
  
  // Job tracking
  const [jobId, setJobId] = useState('')

  // ========================================
  // LOAD CONVERSATION HISTORY FROM LOCALSTORAGE
  // ========================================
  useEffect(() => {
    const saved = localStorage.getItem('businessEnglishHistory')
    if (saved) {
      try {
        setMessages(JSON.parse(saved))
      } catch (e) {
        console.error('Failed to load history:', e)
      }
    }
  }, [])

  // Save to localStorage whenever messages change
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem('businessEnglishHistory', JSON.stringify(messages))
    }
  }, [messages])

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // ========================================
  // MIC PERMISSION
  // ========================================
  useEffect(() => {
    navigator.mediaDevices?.getUserMedia({ audio: true })
      .then(() => setPermission('granted'))
      .catch(() => setPermission('denied'))
  }, [])

  // ========================================
  // AUDIO PLAYBACK SPEED
  // ========================================
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackSpeed
    }
  }, [playbackSpeed])

  // ========================================
  // RECORDING FUNCTIONS
  // ========================================
  const startRecording = async () => {
    setError('')
    console.log('🎤 Starting recording...')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mr = new MediaRecorder(stream)
      mediaRecorderRef.current = mr
      
      const tempChunks = []

      mr.ondataavailable = (e) => {
        console.log('📦 Data available:', e.data.size, 'bytes')
        if (e.data && e.data.size > 0) {
          tempChunks.push(e.data)
        }
      }

      mr.onstop = () => {
        console.log('⏹️ Recording stopped, chunks:', tempChunks.length)
        stream.getTracks().forEach(t => t.stop())
        setChunks(tempChunks)
        
        // Trigger upload after chunks are set
        if (tempChunks.length > 0) {
          console.log('🚀 Triggering upload...')
          setTimeout(() => {
            uploadAndTranscribe(tempChunks)
          }, 100)
        }
      }

      mr.start()
      setRecording(true)
      console.log('✅ Recording started')
    } catch (err) {
      console.error('❌ Recording error:', err)
      setError('Cannot access microphone. Please allow microphone permission.')
    }
  }

  const stopRecording = () => {
    console.log('🛑 Stop recording called')
    const mr = mediaRecorderRef.current
    if (mr && mr.state !== 'inactive') {
      mr.stop()
      console.log('✅ MediaRecorder stopped')
    }
    setRecording(false)
  }

  // ========================================
  // TRANSCRIBE & GET AI RESPONSE
  // ========================================
  const uploadAndTranscribe = async (audioChunks) => {
    console.log('📤 Upload and transcribe started, chunks:', audioChunks?.length || chunks.length)
    
    const chunksToUse = audioChunks || chunks
    
    if (!chunksToUse || chunksToUse.length === 0) {
      console.error('❌ No audio chunks available')
      setError('No audio recorded')
      return
    }
    
    setLoading(true)
    setError('')
    setJobId('')
    
    try {
      const blob = new Blob(chunksToUse, { type: 'audio/webm' })
      console.log('📦 Blob created:', blob.size, 'bytes')
      
      const form = new FormData()
      form.append('audio', blob, 'audio.webm')
      form.append('language', 'en')
      form.append('task', 'transcribe')

      console.log('🌐 Sending to transcribe endpoint...')
      const res = await fetch('http://127.0.0.1:5000/transcribe', {
        method: 'POST',
        body: form
      })

      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `HTTP ${res.status}`)
      }

      const data = await res.json()
      console.log('✅ Transcription received:', data)
      
      const userText = data.text || ''
      
      if (!userText) {
        setError('No speech detected. Please try again.')
        setLoading(false)
        return
      }
      
      // Calculate mock pronunciation score (random for demo)
      const mockScore = Math.floor(Math.random() * 20) + 80 // 80-100
      
      // Add user message
      const userMessage = {
        id: Date.now(),
        type: 'user',
        text: userText,
        timestamp: new Date().toISOString(),
        pronunciationScore: mockScore,
        processingTime: data.transcript_ms
      }
      
      console.log('💬 Adding user message:', userMessage)
      setMessages(prev => [...prev, userMessage])

      // Poll for AI response
      if (data.job_id) {
        console.log('🔄 Starting polling for job:', data.job_id)
        setJobId(data.job_id)
        
        const poll = async () => {
          try {
            const r = await fetch(`http://127.0.0.1:5000/reply/${data.job_id}`)
            const j = await r.json()
            
            console.log('📊 Poll status:', j.status)
            
            if (j.status === 'done' || j.status === 'error' || j.status === 'unavailable') {
              const aiText = j.reply_plain || (typeof j.reply === 'string' ? j.reply : JSON.stringify(j.reply))
              
              console.log('🤖 AI reply received:', aiText)
              
              // Add AI message
              const aiMessage = {
                id: Date.now() + 1,
                type: 'ai',
                text: aiText,
                timestamp: new Date().toISOString(),
                processingTime: j.llm_ms
              }
              
              setMessages(prev => [...prev, aiMessage])
              setLoading(false)
              
              // Auto-play TTS
              console.log('🔊 Auto-playing TTS...')
              await playTTS(aiText)
              
              return
            }
            setTimeout(poll, 600)
          } catch (err) {
            console.error('Poll error:', err)
            setTimeout(poll, 1000)
          }
        }
        poll()
      } else {
        setLoading(false)
      }
    } catch (err) {
      console.error('❌ Transcribe error:', err)
      setError(err.message || 'Failed to transcribe')
      setLoading(false)
    }
  }

  // ========================================
  // TTS FUNCTION (Auto-play or Manual)
  // ========================================
  const playTTS = async (text) => {
    setTtsLoading(true)
    setError('')
    
    try {
      const res = await fetch('http://127.0.0.1:5000/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      })
      
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `HTTP ${res.status}`)
      }
      
      const blob = await res.blob()
      
      if (blob.size === 0) {
        throw new Error('Empty audio')
      }
      
      // Cleanup old URL
      if (currentAudioUrl) {
        URL.revokeObjectURL(currentAudioUrl)
      }
      
      const url = URL.createObjectURL(blob)
      setCurrentAudioUrl(url)
      
      if (audioRef.current) {
        audioRef.current.src = url
        audioRef.current.playbackRate = playbackSpeed
        
        audioRef.current.onloadedmetadata = () => {
          audioRef.current.play().catch(err => {
            console.error('Play error:', err)
            setError('Cannot play audio')
          })
        }
        
        audioRef.current.onerror = (e) => {
          console.error('Audio error:', e)
          setError('Audio format not supported')
          URL.revokeObjectURL(url)
        }
        
        audioRef.current.onended = () => {
          // Don't revoke here, so user can replay
        }
      }
    } catch (err) {
      console.error('TTS Error:', err)
      setError(err.message || 'Failed to play audio')
    } finally {
      setTtsLoading(false)
    }
  }

  // ========================================
  // REPEAT LAST AI MESSAGE
  // ========================================
  const repeatLastAI = () => {
    const lastAIMessage = [...messages].reverse().find(m => m.type === 'ai')
    if (lastAIMessage) {
      playTTS(lastAIMessage.text)
    }
  }

  // ========================================
  // CLEAR CONVERSATION
  // ========================================
  const clearConversation = () => {
    if (confirm('Clear all conversation history?')) {
      setMessages([])
      localStorage.removeItem('businessEnglishHistory')
      if (currentAudioUrl) {
        URL.revokeObjectURL(currentAudioUrl)
        setCurrentAudioUrl(null)
      }
    }
  }

  // ========================================
  // RENDER
  // ========================================
  return (
    <div className='flex flex-col h-screen bg-gradient-to-br from-blue-50 to-indigo-50'>
      {/* ========================================
          HEADER
          ======================================== */}
      <header className='bg-white shadow-sm border-b border-gray-200 px-4 py-3'>
        <div className='max-w-4xl mx-auto flex items-center justify-between'>
          <div className='flex items-center gap-3'>
            <img 
              src={AI_CONFIG.avatarUrl} 
              alt={AI_CONFIG.name}
              className='w-12 h-12 rounded-full border-2 border-indigo-200'
            />
            <div>
              <h1 className='text-lg font-semibold text-gray-800'>{AI_CONFIG.name}</h1>
              <p className='text-xs text-gray-500'>{AI_CONFIG.role}</p>
            </div>
          </div>
          
          <div className='flex items-center gap-2'>
            {/* Difficulty Selector */}
            <select 
              value={difficulty}
              onChange={e => setDifficulty(e.target.value)}
              className='text-xs border border-gray-300 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500'
            >
              {DIFFICULTY_LEVELS.map(level => (
                <option key={level.value} value={level.value}>
                  {level.label}
                </option>
              ))}
            </select>
            
            {/* Clear Button */}
            <button
              onClick={clearConversation}
              className='text-xs px-3 py-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors'
            >
              Clear
            </button>
          </div>
        </div>
      </header>

      {/* ========================================
          CHAT MESSAGES AREA
          ======================================== */}
      <div 
        ref={chatContainerRef}
        className='flex-1 overflow-y-auto px-4 py-6'
      >
        <div className='max-w-4xl mx-auto space-y-4'>
          {messages.length === 0 && (
            <div className='text-center text-gray-400 py-12'>
              <p className='text-lg mb-2'>👋 Welcome to Business English Practice</p>
              <p className='text-sm'>Press and hold the microphone to start speaking</p>
            </div>
          )}
          
          {messages.map((message) => (
            <div 
              key={message.id}
              className={`flex gap-3 ${message.type === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
            >
              {/* Avatar */}
              {message.type === 'ai' && (
                <img 
                  src={AI_CONFIG.avatarUrl}
                  alt={AI_CONFIG.name}
                  className='w-8 h-8 rounded-full flex-shrink-0'
                />
              )}
              
              {message.type === 'user' && (
                <div className='w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center flex-shrink-0'>
                  <span className='text-white text-sm font-semibold'>You</span>
                </div>
              )}
              
              {/* Message Bubble */}
              <div className={`flex-1 max-w-[70%]`}>
                <div className={`rounded-2xl px-4 py-3 ${
                  message.type === 'user' 
                    ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white' 
                    : 'bg-white shadow-sm border border-gray-200 text-gray-800'
                }`}>
                  <p className='text-sm leading-relaxed whitespace-pre-wrap'>{message.text}</p>
                  
                  {/* Pronunciation Score for User */}
                  {message.type === 'user' && message.pronunciationScore && (
                    <div className='mt-2 pt-2 border-t border-white/20'>
                      <div className='flex items-center justify-between text-xs'>
                        <span className='opacity-90'>Pronunciation</span>
                        <span className='font-semibold'>{message.pronunciationScore}/100</span>
                      </div>
                      <div className='mt-1 h-1.5 bg-white/20 rounded-full overflow-hidden'>
                        <div 
                          className='h-full bg-white rounded-full transition-all'
                          style={{ width: `${message.pronunciationScore}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
                
                {/* Timestamp */}
                <p className={`text-xs text-gray-400 mt-1 px-1 ${
                  message.type === 'user' ? 'text-right' : 'text-left'
                }`}>
                  {new Date(message.timestamp).toLocaleTimeString('en-US', { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  })}
                  {message.processingTime && ` • ${message.processingTime}ms`}
                </p>
              </div>
            </div>
          ))}
          
          {/* Loading: menunggu respon teks AI */}
          {loading && (
            <div className='flex gap-3'>
              <img 
                src={AI_CONFIG.avatarUrl}
                alt={AI_CONFIG.name}
                className='w-8 h-8 rounded-full flex-shrink-0'
              />
              <div className='bg-white shadow-sm border border-gray-200 rounded-2xl px-4 py-3 min-w-[120px]'>
                <p className='text-xs text-gray-500 mb-2'>{AI_CONFIG.name} is thinking...</p>
                <div className='flex gap-1.5 items-center'>
                  <span className='w-2 h-2 bg-indigo-400 rounded-full animate-bounce' style={{ animationDelay: '0ms' }} />
                  <span className='w-2 h-2 bg-indigo-500 rounded-full animate-bounce' style={{ animationDelay: '150ms' }} />
                  <span className='w-2 h-2 bg-indigo-600 rounded-full animate-bounce' style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* ========================================
          AUDIO CONTROLS (Fixed Bottom)
          ======================================== */}
      <div className='bg-white border-t border-gray-200 shadow-lg'>
        <div className='max-w-4xl mx-auto px-4 py-3'>
          {/* Loading: menunggu audio TTS */}
          {ttsLoading && (
            <div className='flex items-center gap-2 mb-2 py-2 px-3 bg-indigo-50 border border-indigo-100 rounded-lg'>
              <div className='flex gap-1'>
                <span className='w-1.5 h-4 bg-indigo-400 rounded-sm animate-pulse' style={{ animationDelay: '0ms' }} />
                <span className='w-1.5 h-5 bg-indigo-500 rounded-sm animate-pulse' style={{ animationDelay: '100ms' }} />
                <span className='w-1.5 h-3 bg-indigo-400 rounded-sm animate-pulse' style={{ animationDelay: '200ms' }} />
                <span className='w-1.5 h-5 bg-indigo-600 rounded-sm animate-pulse' style={{ animationDelay: '300ms' }} />
                <span className='w-1.5 h-4 bg-indigo-500 rounded-sm animate-pulse' style={{ animationDelay: '400ms' }} />
              </div>
              <span className='text-xs text-indigo-600'>Generating audio...</span>
            </div>
          )}

          {/* Audio Player + Controls */}
          <div className='flex items-center gap-3 mb-3'>
            <audio ref={audioRef} className='flex-1 h-8' controls />
            
            {/* Speed Control */}
            <div className='flex items-center gap-1'>
              {PLAYBACK_SPEEDS.map(speed => (
                <button
                  key={speed}
                  onClick={() => setPlaybackSpeed(speed)}
                  className={`text-xs px-2 py-1 rounded transition-colors ${
                    playbackSpeed === speed
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {speed}x
                </button>
              ))}
            </div>
            
            {/* Repeat Button */}
            <button
              onClick={repeatLastAI}
              disabled={ttsLoading || messages.filter(m => m.type === 'ai').length === 0}
              className='p-2 bg-purple-100 text-purple-600 rounded-lg hover:bg-purple-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors'
              title='Repeat last message'
            >
              <svg className='w-5 h-5' fill='none' viewBox='0 0 24 24' stroke='currentColor'>
                <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15' />
              </svg>
            </button>
          </div>

          {/* Error Message */}
          {error && (
            <div className='mb-3 p-2 bg-red-50 border border-red-200 rounded-lg'>
              <p className='text-xs text-red-600'>{error}</p>
            </div>
          )}

          {/* Recording Controls */}
          <div className='flex items-center gap-3'>
            {/* Record Button */}
            <button
              onMouseDown={startRecording}
              onMouseUp={stopRecording}
              onMouseLeave={() => recording && stopRecording()}
              onTouchStart={startRecording}
              onTouchEnd={stopRecording}
              disabled={permission !== 'granted' || loading}
              className={`flex-1 py-4 rounded-xl font-semibold transition-all transform active:scale-95 ${
                recording
                  ? 'bg-gradient-to-r from-red-500 to-pink-500 text-white shadow-lg'
                  : 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed'
              }`}
            >
              {recording ? (
                <span className='flex items-center justify-center gap-2'>
                  <span className='w-3 h-3 bg-white rounded-full animate-pulse'></span>
                  Recording... Release to Send
                </span>
              ) : loading ? (
                'Processing...'
              ) : (
                <span className='flex items-center justify-center gap-2'>
                  <svg className='w-5 h-5' fill='currentColor' viewBox='0 0 20 20'>
                    <path fillRule='evenodd' d='M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z' clipRule='evenodd' />
                  </svg>
                  Hold to Speak
                </span>
              )}
            </button>
          </div>

          {/* Permission Warning */}
          {permission === 'denied' && (
            <div className='mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg'>
              <p className='text-xs text-yellow-800'>
                ⚠️ Microphone access denied. Please allow microphone permission in your browser settings.
              </p>
            </div>
          )}

          {/* Difficulty Badge */}
          <div className='mt-3 flex items-center justify-center'>
            <span className={`text-xs px-3 py-1 rounded-full font-medium ${
              DIFFICULTY_LEVELS.find(l => l.value === difficulty)?.color
            }`}>
              Current Level: {DIFFICULTY_LEVELS.find(l => l.value === difficulty)?.label}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ChatInterface4