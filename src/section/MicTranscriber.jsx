import { useEffect, useRef, useState } from 'react'

function MicTranscriber() {
  const mediaRecorderRef = useRef(null)
  const [permission, setPermission] = useState('idle') // idle | granted | denied
  const [recording, setRecording] = useState(false)
  const [chunks, setChunks] = useState([])
  const [transcript, setTranscript] = useState('')
  const [reply, setReply] = useState('')
  const [jobId, setJobId] = useState('')
  const [transcriptMs, setTranscriptMs] = useState(null)
  const [replyMs, setReplyMs] = useState(null)
  const [lang, setLang] = useState('id')
  const [task, setTask] = useState('transcribe')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const audioRef = useRef(null)
  const[TtsLoading, setTtsLoading] = useState(false)


  useEffect(() => {
    // request mic permission on mount
    navigator.mediaDevices?.getUserMedia({ audio: true })
      .then(() => setPermission('granted'))
      .catch(() => setPermission('denied'))
  }, [])

  const startRecording = async () => {
    setError('')
    setTranscript('')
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

  const uploadAndTranscribe = async () => {
    setLoading(true)
    setError('')
    setReply('')
    setJobId('')
    setTranscriptMs(null)
    setReplyMs(null)
    const clickTs = performance.now()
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
      setTranscript(data.text || '')
      if (data.transcript_ms != null) setTranscriptMs(data.transcript_ms)
      if (data.job_id) {
        setJobId(data.job_id)
        // Start polling for LLM reply
        const pollStart = performance.now()
        const poll = async () => {
          try {
            const r = await fetch(`http://127.0.0.1:5000/reply/${data.job_id}`)
            const j = await r.json()
            if (j.status === 'done' || j.status === 'error' || j.status === 'unavailable') {
              const plain = j.reply_plain
              const safeText = typeof j.reply === 'string' ? j.reply : (j.reply ? JSON.stringify(j.reply) : '')
              setReply(plain || safeText)
              if (j.llm_ms != null) setReplyMs(j.llm_ms)
              return
            }
            setTimeout(poll, 600)
          } catch {
            setTimeout(poll, 1000)
          }
        }
        poll()
      }
    } catch (err) {
      setError(err.message || 'Gagal transcribe')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className='w-full max-w-2xl mx-auto p-4'>
      <h2 className='text-xl font-semibold mb-2'>Mic to Whisper (Local)</h2>
      <div className='flex items-center gap-3 mb-3'>
        <label className='text-sm'>Language:</label>
        <select className='border px-2 py-1 rounded' value={lang} onChange={e => setLang(e.target.value)}>
          <option value="id">Indonesian (id)</option>
          <option value="en">English (en)</option>
          <option value="auto">Auto-detect (auto)</option>
        </select>
        <label className='text-sm ml-4'>Task:</label>
        <select className='border px-2 py-1 rounded' value={task} onChange={e => setTask(e.target.value)}>
          <option value="transcribe">Transcribe</option>
          <option value="translate">Translate to English</option>
        </select>
      </div>
      <div className='flex items-center gap-2 mb-3'>
        <button
          className={`px-3 py-2 rounded ${recording ? 'bg-gray-400' : 'bg-green-600 text-white'}`}
          onClick={startRecording}
          disabled={recording || permission !== 'granted'}
        >
          Start
        </button>
        <button
          className={`px-3 py-2 rounded ${!recording ? 'bg-gray-400' : 'bg-yellow-600 text-white'}`}
          onClick={stopRecording}
          disabled={!recording}
        >
          Stop
        </button>
        <button
          className='px-3 py-2 rounded bg-blue-600 text-white'
          onClick={uploadAndTranscribe}
          disabled={chunks.length === 0 || loading}
        >
          {loading ? 'Transcribing...' : 'Upload & Transcribe'}
        </button>
      </div>
      {permission === 'denied' && (
        <p className='text-red-600 text-sm'>Izinkan akses mikrofon di browser Anda.</p>
      )}
      {error && (
        <p className='text-red-600 text-sm'>{error}</p>
      )}
      {transcript && (
        <div className='mt-3 p-3 rounded border'>
          <div className='text-sm text-gray-600 mb-1'>Transcript:</div>
          <p>{transcript}</p>
          {transcriptMs != null && (
            <div className='text-xs text-gray-500 mt-1'>Transcript time: {transcriptMs} ms</div>
          )}
        </div>
      )}
      {reply && (
        <div className='mt-3 p-3 rounded border bg-gray-50'>
          <div className='text-sm text-gray-600 mb-1'>LLM Reply:</div>
          <p>{reply}</p>
          <div className='mt-2 flex items-center gap-2'>
            <button
              className='px-3 py-2 rounded bg-purple-600 text-white'
              onClick={async () => {
                setTtsLoading(true)
                setError('')  
                try {
                  const res = await fetch('http://127.0.0.1:5000/tts', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ text: reply })
                  })
                  if (!res.ok) {
                    const e = await res.json().catch(() => ({}))
                    throw new Error(e.error || `HTTP ${res.status}`)
                  }
                  const blob = await res.blob()

                  if (blob.size === 0) {
                    throw new Error('Audio kosong')
                  }
                  
                  console.log('Blob size:', blob.size, 'Type:', blob.type)

                  const url = URL.createObjectURL(blob)
                  if (audioRef.current) {
                    if (audioRef.current.src.startsWith('blob:')) {
                      URL.revokeObjectURL(audioRef.current.src)
                    }

                    audioRef.current.src = url
                    
                    audioRef.current.onloadedmetadata = () => {
                      console.log('Duration:', audioRef.current.duration)
                      audioRef.current.play().catch(err => {
                        console.error('Play error:', err)
                        setError('Tidak bisa memutar audio')
                      })
                    }
                    
                    audioRef.current.onerror = (e) => {
                      console.error('Audio error:', e)
                      setError('Format audio tidak didukung')
                      URL.revokeObjectURL(url)
                    }

                    audioRef.current.onended = () => {
                      URL.revokeObjectURL(url)
                    }
                    // audioRef.current.play()
                  }
                } catch (err) {
                  console.error('TTS Error:', err)
                  setError(err.message || 'Gagal memutar audio')
                } finally {
                  setTtsLoading(false)
                }
              }}
            >
              {TtsLoading ? 'Loading...' : 'Speak'}
            </button>
            <audio ref={audioRef} controls className='h-9' />
          </div>
          {replyMs != null && (
            <div className='text-xs text-gray-500 mt-1'>LLM time: {replyMs} ms</div>
          )}
        </div>
      )}
    </section>
  )
}

export default MicTranscriber


