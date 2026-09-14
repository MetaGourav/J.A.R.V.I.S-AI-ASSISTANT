import React, { useState, useRef, useCallback, useEffect } from 'react';
import 'regenerator-runtime/runtime';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import './App.css';
import Navbar from './components/Navbar';
import Blob from './components/blob';
import Terminal from './components/Terminal';
import Status from './components/Status';
import ClockWidget from './components/ClockWidget';
import WeatherWidget from './components/WeatherWidget';
import LocationMap from './components/LocationMap';
import SystemMetrics from './components/SystemMetrics';
import NeuralBackground from './components/NeuralBackground';
import AdvancedHUDFrame from './components/AdvancedHUDFrame';
import { motion, AnimatePresence } from 'framer-motion';

const BACKEND_URL = 'http://localhost:8000';

const getSaved = (key, fallback) => {
  if (typeof window === 'undefined') return fallback;
  const item = window.localStorage.getItem('jarvis-blob-' + key);
  try { return item ? JSON.parse(item) : fallback; } catch { return fallback; }
};

// Helper for initial drag positions
const getSavedPos = (key, fallback) => {
  if (typeof window === 'undefined') return fallback;
  const item = window.localStorage.getItem('jarvis-pos-' + key);
  try { return item ? JSON.parse(item) : fallback; } catch { return fallback; }
};

function App() {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [blobSize, setBlobSize] = useState(() => getSaved('size', 300));
  const [blobColor, setBlobColor] = useState(() => getSaved('color', "#0084ff"));
  const [blobSensitivity, setBlobSensitivity] = useState(() => getSaved('sensitivity', 5));
  const sensitivityRef = useRef(blobSensitivity);
  
  const [speechLang, setSpeechLang] = useState(() => getSaved('language', 'en-US'));
  const [isInitialized, setIsInitialized] = useState(false);

  // Conversation logs
  const [messages, setMessages] = useState([]);
  const [groqOnline, setGroqOnline] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [ttsOnline, setTtsOnline] = useState(true);
  const silenceTimerRef = useRef(null);
  const audioRef = useRef(null);

  const [blobPos, setBlobPos] = useState(() => getSaved('pos', {
    x: typeof window !== 'undefined' ? window.innerWidth / 2 - 150 : 400,
    y: typeof window !== 'undefined' ? window.innerHeight / 2 - 150 : 300,
  }));
  const [positions, setPositions] = useState({
    clock: getSavedPos('clock', { x: 30, y: 100 }),
    map: getSavedPos('map', { x: 30, y: 260 }),
    metrics: getSavedPos('metrics', { x: typeof window !== 'undefined' ? window.innerWidth - 320 : 800, y: 420 }),
    weather: getSavedPos('weather', { x: 30, y: typeof window !== 'undefined' ? window.innerHeight - 300 : 600 }),
    settings: { x: typeof window !== 'undefined' ? window.innerWidth - 310 : 800, y: 80 }
  });
  
  // Settings always opens right below the ⚙ gear icon (top-right navbar)
  const SETTINGS_HOME = typeof window !== 'undefined'
    ? { x: window.innerWidth - 310, y: 80 }
    : { x: 800, y: 80 };
  
  const [isDragging, setIsDragging] = useState(null); // which widget is being dragged, or null
  const [savedText, setSavedText] = useState("Set as Default");

  const [contextMenu, setContextMenu] = useState({ visible: false, x: 0, y: 0, target: null });
  const [unlockedWidgets, setUnlockedWidgets] = useState({
    clock: false, map: false, metrics: false, weather: false, settings: false, blob: false
  });

  const handleContextMenu = (e, targetKey) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ visible: true, x: e.clientX, y: e.clientY, target: targetKey });
  };

  const closeContextMenu = () => {
    setContextMenu({ visible: false, x: 0, y: 0, target: null });
  };

  useEffect(() => {
    const handleClick = () => {
      if (contextMenu.visible) closeContextMenu();
    };
    window.addEventListener('click', handleClick);
    return () => window.removeEventListener('click', handleClick);
  }, [contextMenu.visible]);

  // Speech Recognition Hook
  const {
    transcript,
    listening,
    resetTranscript,
    browserSupportsSpeechRecognition
  } = useSpeechRecognition();

  // Unified pointer drag state
  const widgetDragRef = useRef({ key: null, startX: 0, startY: 0, initX: 0, initY: 0 });
  const blobDragRef = useRef({ startX: 0, startY: 0, initX: 0, initY: 0, active: false });
  const volumeRef = useRef(0);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const dataArrayRef = useRef(null);
  const sourceRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => { sensitivityRef.current = blobSensitivity; }, [blobSensitivity]);

  // ── Widget pointer drag ────────────────────────────────────────────────────
  const handleWidgetPointerDown = (e, key) => {
    if (!unlockedWidgets[key]) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    widgetDragRef.current = {
      key,
      startX: e.clientX,
      startY: e.clientY,
      initX: positions[key].x,
      initY: positions[key].y,
    };
    setIsDragging(key);
  };

  const handleWidgetPointerMove = (e, key) => {
    if (isDragging !== key) return;
    const dx = e.clientX - widgetDragRef.current.startX;
    const dy = e.clientY - widgetDragRef.current.startY;
    setPositions(prev => ({
      ...prev,
      [key]: { x: widgetDragRef.current.initX + dx, y: widgetDragRef.current.initY + dy }
    }));
  };

  const handleWidgetPointerUp = (e, key) => {
    if (isDragging !== key) return;
    e.currentTarget.releasePointerCapture(e.pointerId);
    setIsDragging(null);
  };

  // ── Blob pointer drag ─────────────────────────────────────────────────────
  const handlePointerDown = (e) => {
    if (!unlockedWidgets.blob) return;
    blobDragRef.current = {
      active: true,
      startX: e.clientX, startY: e.clientY,
      initX: blobPos.x, initY: blobPos.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!blobDragRef.current.active) return;
    setBlobPos({
      x: blobDragRef.current.initX + (e.clientX - blobDragRef.current.startX),
      y: blobDragRef.current.initY + (e.clientY - blobDragRef.current.startY),
    });
  };

  const handlePointerUp = (e) => {
    blobDragRef.current.active = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  // ── Save defaults ───────────────────────────────────────────────────────
  const handleSaveDefaults = () => {
    localStorage.setItem('jarvis-blob-size', JSON.stringify(blobSize));
    localStorage.setItem('jarvis-blob-color', JSON.stringify(blobColor));
    localStorage.setItem('jarvis-blob-sensitivity', JSON.stringify(blobSensitivity));
    localStorage.setItem('jarvis-blob-language', JSON.stringify(speechLang));
    localStorage.setItem('jarvis-blob-pos', JSON.stringify(blobPos));
    Object.keys(positions).forEach(key => {
      localStorage.setItem('jarvis-pos-' + key, JSON.stringify(positions[key]));
    });
    setSavedText("Locked & Saved!");
    setTimeout(() => setSavedText("Set as Default"), 2000);
  };

  // ── Web Audio for Visualizer ────────────────────────────────────────────
  const startAudioAnalyzer = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = audioContext;

      if (audioContext.state === 'suspended') {
        await audioContext.resume();
      }

      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;

      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      sourceRef.current = source;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      dataArrayRef.current = dataArray;

      const updateVolume = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArrayRef.current);

        let sum = 0;
        for (let i = 0; i < bufferLength; i++) sum += dataArrayRef.current[i];
        const average = sum / bufferLength;

        const divisor = 55 - (sensitivityRef.current * 5); // sens 1→50, 10→5
        let normalized = 0;
        if (average > 5) {
          normalized = Math.min((average - 5) / Math.max(divisor, 1), 1.5);
        }
        volumeRef.current = normalized;

        rafRef.current = requestAnimationFrame(updateVolume);
      };
      rafRef.current = requestAnimationFrame(updateVolume);
      console.log("[J.A.R.V.I.S] Audio Analyzer Started.");

    } catch (err) {
      console.error("[J.A.R.V.I.S] Mic Analyzer Error:", err);
    }
  };

  const stopAudioAnalyzer = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    analyserRef.current = null;
    dataArrayRef.current = null;
    volumeRef.current = 0;
  };

  // Start Mic & Hook
  const startListening = () => {
    console.log("[J.A.R.V.I.S] Initializing speech systems...");
    setIsInitialized(true);
    resetTranscript();
    startAudioAnalyzer();
    SpeechRecognition.startListening({ continuous: true, language: speechLang });
  };

  // Stop Mic & Hook
  const stopListening = () => {
    stopAudioAnalyzer();
    SpeechRecognition.stopListening();
  };

  // Auto-start on mount + greeting
  useEffect(() => {
    if (!isInitialized) return;

    // J.A.R.V.I.S startup greeting
    const greetTimer = setTimeout(() => {
      const greeting = "J.A.R.V.I.S. online. Good morning, sir. How may I assist you today?";
      setMessages(prev => {
        if (prev.some(m => m.content === greeting)) return prev;
        return [...prev, { role: 'jarvis', content: greeting }];
      });
      speakText(greeting);
    }, 1200);

    return () => {
      clearTimeout(greetTimer);
    };
  }, [isInitialized]);

  // ── TTS Playback ─────────────────────────────────────────────────────────
  const speakText = async (text) => {
    try {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }

      const ttsUrl = `${BACKEND_URL}/api/tts?text=${encodeURIComponent(text)}`;
      const audio = new Audio(ttsUrl);
      audioRef.current = audio;

      audio.onplay = () => setIsSpeaking(true);
      audio.onended = () => { setIsSpeaking(false); audioRef.current = null; };
      audio.onerror = () => { 
        setIsSpeaking(false); 
        setTtsOnline(false);
        audioRef.current = null; 
      };

      await audio.play();
      setTtsOnline(true);
    } catch (e) {
      console.error("TTS Error:", e);
      setIsSpeaking(false);
      setTtsOnline(false);
    }
  };

  // ── GROQ Integration (via Backend) ─────────────────────────────────────
  const fetchGroqResponse = async (chatHistory) => {
    setIsThinking(true);
    try {
      console.log("[J.A.R.V.I.S] Requesting chat completion...");
      const response = await fetch(`${BACKEND_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: chatHistory.map(m => ({ role: m.role, content: m.content }))
        })
      });
      const data = await response.json();
      console.log("[J.A.R.V.I.S] Backend response received.");
      setIsThinking(false);
      if (data.response) {
        const aiMsg = data.response;
        setMessages(prev => [...prev, { role: 'jarvis', content: aiMsg }]);
        speakText(aiMsg);

        if (data.actions && data.actions.length > 0) {
          data.actions.forEach(action => {
            const actionLabel = action.type === 'OPEN_WEBSITE'
              ? `🌐 Opened: ${action.value}`
              : '🔒 Closed browser tab';
            console.log(`[J.A.R.V.I.S ACTION] ${actionLabel} — Success: ${action.success}`);
            setMessages(prev => [...prev, { role: 'system', content: actionLabel }]);
          });
        }
      }
      setGroqOnline(true);
    } catch (e) {
      console.error("Backend Error:", e);
      setIsThinking(false);
      setGroqOnline(false);
      setMessages(prev => [...prev, { role: 'jarvis', content: 'Sir, I am unable to connect to the Groq Mainframe at this time.' }]);
    }
  };

  // Track messages for stale closures
  const messagesRef = useRef(messages);
  useEffect(() => { messagesRef.current = messages; }, [messages]);

  // Silence Detection & Log Submission
  useEffect(() => {
    if (!transcript) return;
    
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    
    silenceTimerRef.current = setTimeout(() => {
       const userMsg = transcript.trim();
       if (userMsg) {
          console.log("[J.A.R.V.I.S] User message captured:", userMsg);
          const newHistory = [...messagesRef.current, { role: 'user', content: userMsg }];
          setMessages(newHistory);
          
          resetTranscript();

          fetchGroqResponse(newHistory);
       }
    }, 1200); 
    
  }, [transcript, resetTranscript]);

  const getVolume = useCallback(() => volumeRef.current, []);
  const blobColors = [blobColor, blobColor + "99"];

  return (
    <>
      <Navbar 
        onOpenSettings={() => {
          setIsSettingsOpen(prev => {
            const opening = !prev;
            if (opening) {
              // Always snap settings to below the gear icon on open
              setPositions(p => ({ ...p, settings: SETTINGS_HOME }));
            }
            return opening;
          });
        }} 
        onInitialize={startListening}
        isInitialized={isInitialized}
      />

      <NeuralBackground />

      <div
        className="app-container"
        style={{
          display: 'flex', flexDirection: 'column',
          justifyContent: 'center', alignItems: 'center',
          height: '100vh', width: '100vw',
          position: 'relative', overflow: 'hidden',
        }}
      >
        <Status 
          jarvisOnline={isInitialized && browserSupportsSpeechRecognition} 
          micActive={listening} 
          groqOnline={groqOnline} 
          ttsOnline={ttsOnline}
          isSpeaking={isSpeaking}
        />

        {/* ── HUD Widgets — pointer-driven absolute positioning ── */}
        {[  
          { key: 'clock',   title: 'Temporal Data',    sub: 'Syncing with atomic core',  status: 'SYNCHRONIZED', zIndex: 140, children: <ClockWidget /> },
          { key: 'map',     title: 'Geo-Spatial Link',  sub: 'Satellite uplink',           status: isInitialized ? 'LOCKED' : 'STANDBY', zIndex: 140, children: <LocationMap /> },
          { key: 'metrics', title: 'System Vitality',   sub: 'Neuro-link integrity',       status: 'OPTIMAL',       zIndex: 140, children: <SystemMetrics /> },
          { key: 'weather', title: 'Atmospheric Data',  sub: 'Environmental analysis',     status: 'STABLE',        zIndex: 140, children: <WeatherWidget /> },
        ].map(({ key, title, sub, status, zIndex, children }) => (
          <div
            key={key}
            onPointerDown={(e) => handleWidgetPointerDown(e, key)}
            onPointerMove={(e) => handleWidgetPointerMove(e, key)}
            onPointerUp={(e) => handleWidgetPointerUp(e, key)}
            onPointerCancel={(e) => handleWidgetPointerUp(e, key)}
            onContextMenu={(e) => handleContextMenu(e, key)}
            style={{
              position: 'absolute',
              left: positions[key].x,
              top: positions[key].y,
              zIndex,
              cursor: isDragging === key ? 'grabbing' : unlockedWidgets[key] ? 'grab' : 'default',
              touchAction: 'none',
              userSelect: 'none',
              outline: unlockedWidgets[key] ? '2px dashed rgba(0,255,225,0.5)' : 'none',
              borderRadius: '12px',
            }}
          >
            <AdvancedHUDFrame title={title} subTitle={sub} status={status}>
              {children}
            </AdvancedHUDFrame>
          </div>
        ))}

        {/* ── Settings Panel ── */}
        <AnimatePresence>
        {isSettingsOpen && (
          <div
            onPointerDown={(e) => handleWidgetPointerDown(e, 'settings')}
            onPointerMove={(e) => handleWidgetPointerMove(e, 'settings')}
            onPointerUp={(e) => handleWidgetPointerUp(e, 'settings')}
            onPointerCancel={(e) => handleWidgetPointerUp(e, 'settings')}
            onContextMenu={(e) => handleContextMenu(e, 'settings')}
            style={{
              position: 'absolute',
              left: positions.settings.x,
              top: positions.settings.y,
              zIndex: 200,
              cursor: isDragging === 'settings' ? 'grabbing' : unlockedWidgets.settings ? 'grab' : 'default',
              touchAction: 'none',
              userSelect: 'none',
              outline: unlockedWidgets.settings ? '2px dashed rgba(0,255,225,0.5)' : 'none',
              borderRadius: '12px',
            }}
          >
            <AdvancedHUDFrame title="System Configuration" subTitle="Personalization Matrix" status="USER ACCESS">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', width: '240px' }}>
                {/* Color */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className="mono-text" style={{ fontSize: '0.7rem', color: '#00ffe1' }}>CORE COLOR</label>
                    <button
                      onClick={() => setBlobColor("#0084ff")}
                      style={{ background: 'transparent', border: '1px solid rgba(0,255,225,0.3)', color: '#00ffe1', cursor: 'pointer', fontSize: '0.6rem', padding: '2px 8px', borderRadius: '2px' }}
                    >
                      RESET
                    </button>
                  </div>
                  <input type="color" value={blobColor} onChange={e => setBlobColor(e.target.value)}
                    style={{ width: '100%', cursor: 'pointer', height: '35px', border: '1px solid rgba(0,255,225,0.3)', borderRadius: '2px', background: 'rgba(0,0,0,0.5)' }} />
                </div>

                {/* Size */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label className="mono-text" style={{ fontSize: '0.7rem', color: '#00ffe1' }}>HOLO SIZE: {blobSize}PX</label>
                  <input type="range" min="100" max="800" value={blobSize}
                    onChange={e => setBlobSize(Number(e.target.value))}
                    style={{ width: '100%', cursor: 'pointer', accentColor: '#00ffe1' }} />
                </div>

                {/* Sensitivity */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label className="mono-text" style={{ fontSize: '0.7rem', color: '#00ffe1' }}>MIC SENSITIVITY: {blobSensitivity}</label>
                  <input type="range" min="1" max="10" value={blobSensitivity}
                    onChange={e => setBlobSensitivity(Number(e.target.value))}
                    style={{ width: '100%', cursor: 'pointer', accentColor: '#00ffe1' }} />
                </div>

                {/* Language */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label className="mono-text" style={{ fontSize: '0.7rem', color: '#00ffe1' }}>LANGUAGE UPLINK</label>
                  <select 
                    value={speechLang} 
                    onChange={e => {
                      setSpeechLang(e.target.value);
                      if (listening) {
                        SpeechRecognition.stopListening();
                      }
                    }}
                    style={{ 
                      width: '100%', cursor: 'pointer', padding: '6px', 
                      background: 'rgba(0, 15, 30, 0.8)', border: '1px solid rgba(0,255,225,0.3)', 
                      borderRadius: '2px', color: '#00ffe1', fontFamily: 'Orbitron, sans-serif',
                      fontSize: '0.8rem'
                    }}
                  >
                    <option value="en-US">ENGLISH (US)</option>
                    <option value="en-IN">ENGLISH (INDIA)</option>
                    <option value="hi-IN">HINDI</option>
                  </select>
                </div>

                {/* Mic toggle */}
                <button
                  onClick={() => listening ? stopListening() : startListening()}
                  style={{
                    cursor: 'pointer', padding: '8px',
                    background: listening ? 'rgba(239,68,68,0.2)' : 'rgba(0,255,225,0.1)',
                    border: `1px solid ${listening ? 'rgba(239,68,68,0.5)' : 'rgba(0,255,225,0.5)'}`,
                    borderRadius: '2px', color: listening ? '#ef4444' : '#00ffe1', fontFamily: 'Orbitron, sans-serif',
                    fontSize: '0.8rem', letterSpacing: '1px'
                  }}
                >
                  {listening ? '⏹ TERMINATE UPLINK' : '🎤 INITIATE UPLINK'}
                </button>
                
                {!browserSupportsSpeechRecognition && (
                  <p style={{ color: '#ef4444', fontSize: '0.7rem', margin: '0' }} className="mono-text">HARDWARE NOT SUPPORTED</p>
                )}

                <button
                  onClick={handleSaveDefaults}
                  style={{
                    cursor: 'pointer', padding: '8px', width: '100%',
                    background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.5)',
                    borderRadius: '2px', color: '#3b82f6', fontFamily: 'Orbitron, sans-serif',
                    fontSize: '0.8rem', letterSpacing: '1px'
                  }}
                >
                  {savedText.toUpperCase()}
                </button>
              </div>
            </AdvancedHUDFrame>
          </div>
        )}
        </AnimatePresence>

        {/* ── Draggable Blob ── */}
        <div
          style={{
            position: 'absolute',
            left: `${blobPos.x}px`,
            top: `${blobPos.y}px`,
            zIndex: 160,
            cursor: blobDragRef.current?.active ? 'grabbing' : unlockedWidgets.blob ? 'grab' : 'default',
            touchAction: 'none',
            userSelect: 'none',
            outline: unlockedWidgets.blob ? '2px dashed rgba(0,255,225,0.5)' : 'none',
            borderRadius: '50%',
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onContextMenu={(e) => handleContextMenu(e, 'blob')}
        >
          <Blob
            size={blobSize}
            colors={blobColors}
            agentState={isSpeaking ? "speaking" : "listening"}
            getInputVolume={getVolume}
          />
          {!isInitialized && (
            <div 
              onClick={startListening}
              style={{
                position: 'absolute',
                top: 'calc(100% + 50px)',
                left: '50%',
                transform: 'translateX(-50%)',
                background: 'rgba(59, 130, 246, 0.8)',
                padding: '10px 20px',
                borderRadius: '30px',
                color: 'white',
                cursor: 'pointer',
                fontFamily: 'Orbitron, sans-serif',
                fontSize: '0.8rem',
                border: '1px solid rgba(255,255,255,0.3)',
                whiteSpace: 'nowrap',
                transition: 'all 0.3s ease',
                zIndex: 170
              }}
              onMouseEnter={(e) => e.target.style.background = 'rgba(59, 130, 246, 1)'}
              onMouseLeave={(e) => e.target.style.background = 'rgba(59, 130, 246, 0.8)'}
            >
              INITIALIZE J.A.R.V.I.S
            </div>
          )}
        </div>

        {/* ── Context Menu ── */}
        <AnimatePresence>
          {contextMenu.visible && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.1 }}
              style={{
                position: 'fixed',
                top: contextMenu.y,
                left: contextMenu.x,
                background: 'rgba(0, 15, 30, 0.95)',
                border: '1px solid rgba(0,255,225,0.5)',
                borderRadius: '6px',
                padding: '4px',
                zIndex: 9999,
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0px 0px 15px rgba(0,255,225,0.2)',
                minWidth: '150px',
                backdropFilter: 'blur(10px)',
              }}
              onClick={(e) => e.stopPropagation()}
              onContextMenu={(e) => e.preventDefault()}
            >
              <button
                className="context-menu-btn"
                onClick={() => {
                  if (contextMenu.target) {
                    setUnlockedWidgets(prev => ({ ...prev, [contextMenu.target]: true }));
                  }
                  closeContextMenu();
                }}
              >
                ✥ Move
              </button>
              <button
                className="context-menu-btn"
                onClick={() => {
                  const t = contextMenu.target;
                  if (t === 'blob') {
                    localStorage.setItem('jarvis-blob-pos', JSON.stringify(blobPos));
                  } else if (t) {
                    // positions[t] is already the exact absolute x/y in the DOM
                    localStorage.setItem('jarvis-pos-' + t, JSON.stringify(positions[t]));
                  }
                  if (t) setUnlockedWidgets(prev => ({ ...prev, [t]: false }));
                  closeContextMenu();
                }}
              >
                💾 Save
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Terminal ── */}
        <Terminal messages={messages} interim={transcript} isThinking={isThinking} />
      </div>
    </>
  );
}

export default App;