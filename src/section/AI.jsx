import { useState, useRef, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import loadingVideo from '../assets/loading.webm'

const DEFAULT_CHAT_SIZE = { width: 384, height: 450 } // w-96, h-450px
const MIN_CHAT_WIDTH = 320
const MIN_CHAT_HEIGHT = 320

function getPageName(pathname) {
  if (pathname === '/') return 'Home'
  if (pathname === '/games') return 'Games'
  if (pathname === '/ecommerce') return 'Ecommerce (Daftar Produk)'
  if (pathname.startsWith('/ecommerce/')) return `Ecommerce (Detail Produk #${pathname.split('/').pop()})`
  return pathname
}

function AI() {
  const location = useLocation()
  const navigate = useNavigate()
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef(null)
  const [chatSize, setChatSize] = useState(DEFAULT_CHAT_SIZE)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const resizeStateRef = useRef({
    resizing: false,
    startX: 0,
    startY: 0,
    startWidth: DEFAULT_CHAT_SIZE.width,
    startHeight: DEFAULT_CHAT_SIZE.height,
    fromTop: false,
    fromBottom: false,
    fromRight: false,
    fromLeft: false,
  })
  const prevSizeBeforeFullscreenRef = useRef(DEFAULT_CHAT_SIZE)
  const containerRef = useRef(null)
  const [edgeCursor, setEdgeCursor] = useState('default')
  const EDGE_SIZE = 12

  // Auto-scroll ke pesan terbaru
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const toggleChat = () => {
    setIsChatOpen(!isChatOpen)
  }

  const handleButtonClick = (url) => {
    navigate(url)
    // Optional: Close chat setelah navigasi
    // setIsChatOpen(false)
  }

  // ----- Resize handlers -----
  const handleResizeMouseMove = (e) => {
    const state = resizeStateRef.current
    if (!state.resizing || isFullscreen) return

    const deltaX = e.clientX - state.startX
    const deltaY = e.clientY - state.startY

    let newWidth = state.startWidth
    let newHeight = state.startHeight

    // Horizontal: seret dari kanan / kiri
    if (state.fromRight) {
      // Seret ke kanan -> tambah lebar, ke kiri -> kurangi lebar
      newWidth = state.startWidth + deltaX
    } else if (state.fromLeft) {
      // Seret dari kiri: ke kiri -> tambah lebar, ke kanan -> kurangi lebar
      newWidth = state.startWidth - deltaX
    }

    // Vertikal: seret dari atas / bawah
    if (state.fromTop) {
      // Seret ke atas -> tambah tinggi (top naik), ke bawah -> kurangi tinggi
      newHeight = state.startHeight - deltaY
    } else if (state.fromBottom) {
      // Seret dari bawah: ke bawah -> tambah tinggi, ke atas -> kurangi tinggi
      newHeight = state.startHeight + deltaY
    }

    setChatSize({
      width: Math.max(MIN_CHAT_WIDTH, newWidth),
      height: Math.max(MIN_CHAT_HEIGHT, newHeight),
    })
  }

  const handleResizeMouseUp = () => {
    if (!resizeStateRef.current.resizing) return
    resizeStateRef.current.resizing = false
    window.removeEventListener('mousemove', handleResizeMouseMove)
    window.removeEventListener('mouseup', handleResizeMouseUp)
  }

  const handleResizeMouseDown = (e) => {
    if (isFullscreen) return
    e.preventDefault()
    e.stopPropagation()

    const target = e.currentTarget
    const rect = target.getBoundingClientRect()
    const edgeSize = 12 // px area dari tepi yang bisa di-drag

    const fromRight = rect.right - e.clientX
    const fromLeft = e.clientX - rect.left
    const fromTop = e.clientY - rect.top
    const fromBottom = rect.bottom - e.clientY

    const hitRight = fromRight >= 0 && fromRight <= edgeSize
    const hitLeft = fromLeft >= 0 && fromLeft <= edgeSize
    const hitTop = fromTop >= 0 && fromTop <= edgeSize
    const hitBottom = fromBottom >= 0 && fromBottom <= edgeSize

    // Hanya mulai resize jika benar-benar dekat tepi
    if (!(hitRight || hitLeft || hitTop || hitBottom)) {
      return
    }

    resizeStateRef.current = {
      resizing: true,
      startX: e.clientX,
      startY: e.clientY,
      startWidth: chatSize.width,
      startHeight: chatSize.height,
      fromTop: hitTop,
      fromBottom: hitBottom,
      fromRight: hitRight,
      fromLeft: hitLeft,
    }

    window.addEventListener('mousemove', handleResizeMouseMove)
    window.addEventListener('mouseup', handleResizeMouseUp)
  }

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      handleResizeMouseUp()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleResetSize = () => {
    setIsFullscreen(false)
    setChatSize(DEFAULT_CHAT_SIZE)
  }

  const handleFullscreenToggle = () => {
    if (!isFullscreen) {
      prevSizeBeforeFullscreenRef.current = chatSize
      setIsFullscreen(true)
    } else {
      setIsFullscreen(false)
      setChatSize(prevSizeBeforeFullscreenRef.current)
    }
  }

  const handleContainerMouseDown = (e) => {
    if (isFullscreen) return
    handleResizeMouseDown(e)
  }

  // Kursor resize saat hover di tepi (kiri, atas, kanan, bawah, pojok)
  const handleContainerMouseMove = (e) => {
    if (isFullscreen || resizeStateRef.current.resizing) {
      setEdgeCursor('default')
      return
    }
    const el = containerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const fromLeft = e.clientX - rect.left
    const fromRight = rect.right - e.clientX
    const fromTop = e.clientY - rect.top
    const fromBottom = rect.bottom - e.clientY
    const hitLeft = fromLeft >= 0 && fromLeft <= EDGE_SIZE
    const hitRight = fromRight >= 0 && fromRight <= EDGE_SIZE
    const hitTop = fromTop >= 0 && fromTop <= EDGE_SIZE
    const hitBottom = fromBottom >= 0 && fromBottom <= EDGE_SIZE
    if (hitLeft && hitTop) setEdgeCursor('nwse-resize')
    else if (hitLeft && hitBottom) setEdgeCursor('nesw-resize')
    else if (hitRight && hitTop) setEdgeCursor('nesw-resize')
    else if (hitRight && hitBottom) setEdgeCursor('nwse-resize')
    else if (hitLeft) setEdgeCursor('ew-resize')
    else if (hitRight) setEdgeCursor('ew-resize')
    else if (hitTop) setEdgeCursor('ns-resize')
    else if (hitBottom) setEdgeCursor('ns-resize')
    else setEdgeCursor('default')
  }

  const handleContainerMouseLeave = () => {
    setEdgeCursor('default')
  }

  const sendMessage = async () => {
    const message = inputValue.trim()
    if (!message || isLoading) return

    // Add user message to chat
    const userMessage = { type: 'user', content: message }  
    setMessages(prev => [...prev, userMessage])
    setInputValue('')
    setIsLoading(true)

    try {
      console.log('Sending message:', message)
      
      let apiUrl = "http://localhost:8000/api/v1/ai/chat"

      const user_location = getPageName(location.pathname)
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message, user_location })
      })

      console.log('Response status:', response.status)

      if (!response.ok) {
        const text = await response.text().catch(() => "Unknown error")
        throw new Error(`HTTP ${response.status}: ${text}`)
      }

      const data = await response.json()
      console.log('Response data:', data)
      
      // Add text response if exists
      if (data.response) {
        const assistantMessage = { 
          type: 'assistant', 
          content: data.response
        }
        setMessages(prev => [...prev, assistantMessage])
      }

      // Add buttons as separate bubble if exists
      if (data.buttons && data.buttons.length > 0) {
        const buttonMessage = {
          type: 'buttons',
          buttons: data.buttons
        }
        setMessages(prev => [...prev, buttonMessage])
      }

      // Handle case when no response or buttons
      if (!data.response && (!data.buttons || data.buttons.length === 0)) {
        const errorMessage = { 
          type: 'assistant', 
          content: data.error || 'No response received'
        }
        setMessages(prev => [...prev, errorMessage])
      }
      
    } catch (error) {
      console.error("Fetch error:", error)
      const errorMessage = { 
        type: 'assistant', 
        content: `Error: ${error.message}. Make sure the server is running on ${apiUrl}`,
        isError: true
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="bg-gray-50">
      {/* Chat Toggle Button */}
      <button 
        onClick={toggleChat}
        className="fixed bottom-4 right-4 bg-black text-white px-6 py-3 rounded-full shadow-lg hover:bg-white hover:text-black font-light transition-colors z-40 border cursor-pointer"
      >
        💬 {isChatOpen ? 'Close Chat' : 'Chat with Bot'}
      </button>

      {/* Chat Container */}
      {isChatOpen && (
        <div
          ref={containerRef}
          className="fixed bottom-20 right-4 bg-white border border-gray-300 rounded-lg shadow-2xl flex flex-col z-40"
          style={
            isFullscreen
              ? { width: '100vw', height: '100vh', right: 0, bottom: 0 }
              : { width: chatSize.width, height: chatSize.height, cursor: edgeCursor }
          }
          onMouseDown={handleContainerMouseDown}
          onMouseMove={handleContainerMouseMove}
          onMouseLeave={handleContainerMouseLeave}
        >
          {/* Resize handles di tepi + pojok (hanya mode jendela) - tidak stopPropagation agar klik sampai ke container */}
          {!isFullscreen && (
            <>
              {/* Tepi */}
              <div className="absolute left-0 top-0 bottom-0 w-3 z-10" style={{ cursor: 'ew-resize' }} aria-hidden />
              <div className="absolute left-0 top-0 right-0 h-3 z-10" style={{ cursor: 'ns-resize' }} aria-hidden />
              <div className="absolute right-0 top-0 bottom-0 w-3 z-10" style={{ cursor: 'ew-resize' }} aria-hidden />
              <div className="absolute left-0 bottom-0 right-0 h-3 z-10" style={{ cursor: 'ns-resize' }} aria-hidden />
              {/* Pojok: diagonal kiri-atas ke kanan-bawah (nwse) & diagonal kanan-atas ke kiri-bawah (nesw) */}
              <div className="absolute left-0 top-0 w-3 h-3 z-20" style={{ cursor: 'nwse-resize' }} aria-hidden />
              <div className="absolute right-0 top-0 w-3 h-3 z-20" style={{ cursor: 'nesw-resize' }} aria-hidden />
              <div className="absolute left-0 bottom-0 w-3 h-3 z-20" style={{ cursor: 'nesw-resize' }} aria-hidden />
              <div className="absolute right-0 bottom-0 w-3 h-3 z-20" style={{ cursor: 'nwse-resize' }} aria-hidden />
            </>
          )}
          {/* Chat Header - stopPropagation agar klik tombol tidak memicu resize */}
          <div className="bg-black text-white px-4 py-3 rounded-t-lg flex justify-between items-center" onMouseDown={(e) => e.stopPropagation()}>
            {/* Tombol kontrol di pojok kiri atas */}
            <div className="flex items-center space-x-2">
              <button
                onClick={handleResetSize}
                className="text-xs px-2 py-1 bg-gray-700 hover:bg-gray-600 rounded"
                title="Reset to default size"
              >
                Default
              </button>
              <button
                onClick={handleFullscreenToggle}
                className="text-xs px-2 py-1 bg-gray-700 hover:bg-gray-600 rounded"
                title={isFullscreen ? 'Exit full screen' : 'Full screen'}
              >
                {isFullscreen ? 'Window' : 'Full'}
              </button>
              <button 
                className="hover:bg-blue-600 px-2 py-1 rounded text-lg"
                onClick={toggleChat}
                title="Close chat"
              >
                ✖
              </button>
            </div>
            {/* Info nama di kanan */}
            <div className="flex items-center space-x-2">
              <span className="font-light">Arthur Tirtajaya Jehuda</span>
              <span className="w-2 h-2 bg-green-400 rounded-full"></span>
            </div>
          </div>

          {/* Chat Messages - stopPropagation agar klik tidak memicu resize */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50" onMouseDown={(e) => e.stopPropagation()}>
            {messages.length === 0 && (
              <div className="text-gray-500 text-center py-8">
                <div className="text-2xl mb-2">👋</div>
                <div>Hi! I'm Arthur. Feel free to ask about my background, skills, or experience!</div>
              </div>
            )}
            
            {messages.map((msg, index) => (
              <div key={index}>
                {/* User Message */}
                {msg.type === 'user' && (
                  <div className="flex justify-end">
                    <div className="max-w-[80%] px-4 py-2 rounded-lg bg-white text-black border rounded-br-sm">
                      <div className="text-sm font-normal mb-1">You</div>
                      <div className="whitespace-pre-wrap">{msg.content}</div>
                    </div>
                  </div>
                )}

                {/* Assistant Text Message */}
                {msg.type === 'assistant' && (
                  <div className="flex justify-start">
                    <div className={`max-w-[80%] px-4 py-2 rounded-lg ${
                      msg.isError
                        ? 'bg-red-100 text-red-800 border border-red-300 rounded-bl-sm'
                        : 'bg-white text-gray-800 shadow-sm border rounded-bl-sm'
                    }`}>
                      <div className="text-sm font-normal mb-1">Arthur</div>
                      <div className="whitespace-pre-wrap">{msg.content}</div>
                    </div>
                  </div>
                )}

                {/* Buttons Bubble */}
                {msg.type === 'buttons' && (
                  <div className="flex justify-start">
                    <div className="max-w-[85%] px-3 py-2 rounded-lg bg-white shadow-sm border rounded-bl-sm">
                      <div className="text-sm font-normal mb-2 text-gray-600">Quick Actions:</div>
                      <div className="flex flex-col gap-2">
                        {msg.buttons.map((button, btnIndex) => (
                          <button
                            key={btnIndex}
                            onClick={() => handleButtonClick(button.url)}
                            className="w-full px-4 py-2 bg-black text-white rounded-md hover:bg-gray-800 transition-colors text-sm text-left flex items-center justify-between group"
                          >
                            <span>{button.text}</span>
                            <svg 
                              className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" 
                              fill="none" 
                              stroke="currentColor" 
                              viewBox="0 0 24 24"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
            
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white text-gray-800 px-4 py-2 rounded-lg shadow-sm border rounded-bl-sm flex flex-col items-start">
                  <div className="text-sm font-medium mb-1">Arthur</div>
                  <video
                    src={loadingVideo}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="w-32 h-16 object-contain rounded"
                  />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Chat Input - stopPropagation agar bisa fokus & ketik di mode jendela */}
          <div className="border-t border-gray-200 p-3 bg-white rounded-b-lg" onMouseDown={(e) => e.stopPropagation()}>
            <div className="flex gap-2">
              <textarea
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Lets asking something..."
                disabled={isLoading}
                rows="1"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black resize-none disabled:bg-gray-100"
                style={{minHeight: '40px', maxHeight: '100px'}}
              />
              <button
                onClick={sendMessage}
                disabled={isLoading || !inputValue.trim()}
                className="bg-black text-white px-4 py-2 rounded-lg hover:bg-white hover:text-black border cursor-pointer disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading ? '...' : 'Send'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AI