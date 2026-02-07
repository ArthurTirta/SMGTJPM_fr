import React, { useState, useRef, useEffect } from 'react';

const SpeechToSpeechComponent = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [status, setStatus] = useState('Disconnected');
  const [messages, setMessages] = useState([]);

  const wsRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioContextRef = useRef(null);
  const audioQueueRef = useRef([]);
  const audioBufferRef = useRef(null);
  const audioSourceRef = useRef(null);

  // Initialize audio context
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (mediaRecorderRef.current) {
        mediaRecorderRef.current.stop();
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  // Audio processing functions
  const startRecording = async () => {
    try {
      // Request audio with specific constraints for better compatibility
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          sampleRate: 16000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
      
      // Try to use WebM format first, fallback to default
      let mediaRecorder;
      try {
        mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=opus' });
      } catch (e) {
        console.warn('WebM not supported, using default format');
        mediaRecorder = new MediaRecorder(stream);
      }
      
      mediaRecorder.ondataavailable = async (event) => {
        if (event.data.size > 0 && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          try {
            const arrayBuffer = await event.data.arrayBuffer();
            const base64 = arrayBufferToBase64(arrayBuffer);
            
            wsRef.current.send(JSON.stringify({
              type: 'audio_input',
              data: base64,
              mimeType: event.data.type || 'audio/webm'
            }));
            
            console.log('Sent audio chunk:', arrayBuffer.byteLength, 'bytes');
          } catch (error) {
            console.error('Error processing audio data:', error);
          }
        }
      };

      mediaRecorder.onerror = (event) => {
        console.error('MediaRecorder error:', event.error);
        setStatus('Recording error');
      };

      mediaRecorder.start(500); // Send chunks every 500ms for better responsiveness
      mediaRecorderRef.current = mediaRecorder;
      setIsRecording(true);
      setStatus('Recording...');
    } catch (error) {
      console.error('Error starting recording:', error);
      setStatus('Error starting recording');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
      setStatus('Connected');
    }
  };

  const connect = () => {
    if (wsRef.current && wsRef.current.readyState !== WebSocket.CLOSED) {
      wsRef.current.close();
    }

    const ws = new WebSocket('ws://localhost:8765');
    wsRef.current = ws;

    ws.onopen = () => {
      setIsConnected(true);
      setStatus('Connected');
      setMessages(prev => [...prev, { type: 'system', text: 'Connected to Gemini' }]);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        switch (data.type) {
          case 'connected':
            setStatus('Connected');
            break;
          case 'text':
            setMessages(prev => [...prev, { type: 'text', text: data.text }]);
            break;
          case 'audio':
            // Handle audio data if sent from server
            playAudio(data.data);
            break;
          case 'error':
            setStatus(`Error: ${data.error}`);
            break;
          default:
            console.log('Unknown message type:', data);
        }
      } catch (error) {
        console.error('Error parsing message:', error);
      }
    };

    ws.onclose = () => {
      setIsConnected(false);
      setIsRecording(false);
      setStatus('Disconnected');
      setMessages(prev => [...prev, { type: 'system', text: 'Disconnected' }]);
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      setStatus('Connection error');
    };
  };

  const disconnect = () => {
    if (wsRef.current) {
      wsRef.current.close();
    }
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
    setIsConnected(false);
    setIsRecording(false);
    setStatus('Disconnected');
  };

  const playAudio = async (audioData) => {
    try {
      // Decode base64 audio data
      const binaryString = atob(audioData);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      // Initialize audio context if needed
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }

      // Resume audio context if suspended (required by some browsers)
      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }

      // For PCM audio data, we need to create a buffer manually
      // Assuming 16-bit PCM, 24kHz sample rate, mono
      const sampleRate = 24000;
      const channels = 1;
      const frameCount = bytes.length / 2; // 16-bit = 2 bytes per sample
      
      const audioBuffer = audioContextRef.current.createBuffer(channels, frameCount, sampleRate);
      const channelData = audioBuffer.getChannelData(0);
      
      // Convert 16-bit PCM to float32
      for (let i = 0; i < frameCount; i++) {
        const sample = (bytes[i * 2] | (bytes[i * 2 + 1] << 8));
        // Convert from signed 16-bit to float32 (-1.0 to 1.0)
        channelData[i] = sample < 0x8000 ? sample / 0x8000 : (sample - 0x10000) / 0x8000;
      }

      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContextRef.current.destination);
      source.start(0);
      
      setIsPlaying(true);
      source.onended = () => setIsPlaying(false);
      
      console.log('Playing audio:', frameCount, 'samples at', sampleRate, 'Hz');
    } catch (error) {
      console.error('Error playing audio:', error);
    }
  };

  const arrayBufferToBase64 = (buffer) => {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-8 text-center">Speech-to-Speech Communication</h1>
        
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex flex-wrap gap-4 justify-center mb-6">
            <button 
              onClick={connect} 
              disabled={isConnected}
              className={`px-6 py-3 rounded-lg font-medium transition-all duration-200 ${
                isConnected 
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                  : 'bg-green-500 hover:bg-green-600 text-white shadow-md hover:shadow-lg transform hover:-translate-y-0.5'
              }`}
            >
              Connect
            </button>
            
            <button 
              onClick={disconnect} 
              disabled={!isConnected}
              className={`px-6 py-3 rounded-lg font-medium transition-all duration-200 ${
                isConnected 
                  ? 'bg-red-500 hover:bg-red-600 text-white shadow-md hover:shadow-lg transform hover:-translate-y-0.5' 
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              Disconnect
            </button>
            
            <button 
              onClick={toggleRecording} 
              disabled={!isConnected}
              className={`px-6 py-3 rounded-lg font-medium transition-all duration-200 ${
                isRecording 
                  ? 'bg-red-500 hover:bg-red-600 text-white shadow-md hover:shadow-lg transform hover:-translate-y-0.5 animate-pulse' 
                  : 'bg-blue-500 hover:bg-blue-600 text-white shadow-md hover:shadow-lg transform hover:-translate-y-0.5'
              }`}
            >
              {isRecording ? (
                <span className="flex items-center">
                  <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1zm4 0a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  Stop Recording
                </span>
              ) : (
                <span className="flex items-center">
                  <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" />
                  </svg>
                  Start Recording
                </span>
              )}
            </button>
          </div>

          <div className="bg-gray-50 rounded-lg p-4 mb-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className={`w-3 h-3 rounded-full mr-3 ${
                  status.includes('Connected') ? 'bg-green-500 animate-pulse' : 
                  status.includes('Error') ? 'bg-red-500' : 'bg-yellow-500'
                }`}></div>
                <span className="font-medium text-gray-700">Status:</span>
                <span className="ml-2 text-gray-600">{status}</span>
              </div>
              {isPlaying && (
                <div className="flex items-center text-blue-600">
                  <svg className="w-4 h-4 mr-2 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h1m4 0h1m6-7a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-sm font-medium">Playing Audio</span>
                </div>
              )}
            </div>
          </div>

          <div className="bg-green-50 rounded-lg p-4 border border-green-200 max-h-60 overflow-y-auto">
            <h3 className="font-semibold text-green-800 mb-2">Messages:</h3>
            <ul className="space-y-2">
              {messages.map((msg, index) => (
                <li key={index} className="text-sm text-gray-700 p-2 bg-white rounded border-l-4 border-green-400">
                  <span className="font-medium text-green-600">{msg.type}:</span> {msg.text}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="font-semibold text-gray-800 mb-3">Instructions:</h3>
          <ul className="space-y-2 text-gray-600">
            <li className="flex items-start">
              <span className="text-blue-500 font-bold mr-2">•</span>
              Click "Connect" to establish connection with the Gemini API
            </li>
            <li className="flex items-start">
              <span className="text-blue-500 font-bold mr-2">•</span>
              Click "Start Recording" to begin speaking
            </li>
            <li className="flex items-start">
              <span className="text-blue-500 font-bold mr-2">•</span>
              Speak naturally - your voice will be processed and responded to in real-time
            </li>
            <li className="flex items-start">
              <span className="text-blue-500 font-bold mr-2">•</span>
              Click "Stop Recording" when finished speaking
            </li>
            <li className="flex items-start">
              <span className="text-blue-500 font-bold mr-2">•</span>
              Click "Disconnect" when done
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default SpeechToSpeechComponent;