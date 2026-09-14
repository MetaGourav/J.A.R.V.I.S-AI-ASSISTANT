import React, { useState, useEffect } from 'react';

const Status = ({ jarvisOnline, micActive, groqOnline, ttsOnline = true, isSpeaking = false }) => {
  const [dataStream, setDataStream] = useState('0x0000');

  useEffect(() => {
    const rx = setInterval(() => {
      setDataStream('0x' + Math.floor(Math.random() * 16777215).toString(16).toUpperCase().padStart(6, '0'));
    }, 150);
    return () => clearInterval(rx);
  }, []);

  return (
    <div style={{
      position: 'absolute',
      top: '80px',
      right: '25px',
      width: '260px',
      background: 'rgba(5, 10, 20, 0.85)',
      // Holographic grid background
      backgroundImage: `
        linear-gradient(rgba(0, 255, 225, 0.05) 1px, transparent 1px),
        linear-gradient(90deg, rgba(0, 255, 225, 0.05) 1px, transparent 1px)
      `,
      backgroundSize: '15px 15px',
      backdropFilter: 'blur(15px)',
      // Complex sci-fi cutouts
      clipPath: 'polygon(20px 0, 100% 0, 100% calc(100% - 20px), calc(100% - 20px) 100%, 0 100%, 0 20px)',
      border: '1px solid rgba(0, 255, 225, 0.5)',
      padding: '18px 25px',
      color: '#00ffe1',
      fontFamily: 'Orbitron, sans-serif',
      textTransform: 'uppercase',
      zIndex: 140,
      boxShadow: '0 0 30px rgba(0, 255, 225, 0.1) inset'
    }}>

      {/* Decorative Corner Accents */}
      <div className="corner-accent top-left" />
      <div className="corner-accent bottom-right" />

      {/* Scanning Line overlay */}
      <div className="scanner" />

      {/* Header telemetry */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '15px' }}>
        <h2 style={{
          margin: '0',
          fontSize: '0.95rem',
          letterSpacing: '3px',
          color: '#fff',
          textShadow: '0 0 8px rgba(0,255,225,0.8)'
        }}>
          DIAGNOSTICS
        </h2>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '0.5rem', color: '#60a5fa', letterSpacing: '1px' }}>HUD v2.4</div>
          <div style={{ fontSize: '0.55rem', color: 'rgba(255,255,255,0.7)', marginTop: '2px', fontFamily: 'monospace' }}>
            {dataStream}
          </div>
        </div>
      </div>

      <div style={{
        height: '2px',
        width: '100%',
        background: 'linear-gradient(90deg, rgba(0,255,225,0.8) 0%, transparent 100%)',
        marginBottom: '20px'
      }} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', fontSize: '0.75rem', letterSpacing: '1.5px' }}>

        {/* System Node */}
        <div className="status-row">
          <span className="status-label">SYS_MATRIX</span>
          <div className="status-value-box border-cyan">
            <span>ONLINE</span>
            <div className="indicator online" />
          </div>
        </div>

        {/* J.A.R.V.I.S */}
        <div className="status-row">
          <span className="status-label">CORE_AI</span>
          <div className={`status-value-box ${jarvisOnline ? 'border-cyan' : 'border-red'}`}>
            <span style={{ color: jarvisOnline ? '#fff' : '#ef4444' }}>
              {jarvisOnline ? 'READY' : 'ERROR'}
            </span>
            <div className={`indicator ${jarvisOnline ? 'online' : 'offline'}`} />
          </div>
        </div>

        {/* Microphones */}
        <div className="status-row">
          <span className="status-label">MIC_ARR</span>
          <div className={`status-value-box ${micActive ? 'border-cyan' : 'border-blue'}`}>
            <span style={{ color: micActive ? '#fff' : '#60a5fa' }}>
              {micActive ? 'ACTIVE' : 'STNDBY'}
            </span>
            <div className={`indicator ${micActive ? 'online' : 'standby'}`} />
          </div>
        </div>

        {/* API Uplink */}
        <div className="status-row">
          <span className="status-label">GROQ_LNK</span>
          <div className={`status-value-box ${groqOnline ? 'border-cyan' : 'border-red'}`}>
            <span style={{ color: groqOnline ? '#fff' : '#ef4444' }}>
              {groqOnline ? 'SECURE' : 'ERROR'}
            </span>
            <div className={`indicator ${groqOnline ? 'online' : 'offline'}`} />
          </div>
        </div>

        {/* Voice Synthesis */}
        <div className="status-row">
          <span className="status-label">TTS_VOX</span>
          <div className={`status-value-box ${!ttsOnline ? 'border-red' : isSpeaking ? 'border-green' : 'border-cyan'}`}>
            <span style={{ color: !ttsOnline ? '#ef4444' : isSpeaking ? '#22c55e' : '#fff' }}>
              {!ttsOnline ? 'ERROR' : isSpeaking ? 'SPEAK' : 'READY'}
            </span>
            <div className={`indicator ${!ttsOnline ? 'offline' : isSpeaking ? 'speaking' : 'online'}`} />
          </div>
        </div>

      </div>

      <style>{`
        .status-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .status-label {
          opacity: 0.7;
          font-family: monospace;
          font-size: 0.7rem;
        }
        .status-value-box {
          display: flex;
          align-items: center;
          gap: 10px;
          background: rgba(0,0,0,0.4);
          padding: 4px 8px;
          border-left: 2px solid transparent;
        }
        .border-cyan { border-left-color: #00ffe1; }
        .border-red { border-left-color: #ef4444; }
        .border-blue { border-left-color: #3b82f6; }
        .border-green { border-left-color: #22c55e; }

        .indicator {
          width: 6px;
          height: 6px;
          border-radius: 50%;
        }
        .online {
          background: #00ffe1;
          box-shadow: 0 0 10px #00ffe1, 0 0 20px #00ffe1;
          animation: pulseGlow 1.2s ease-in-out infinite alternate;
        }
        .offline {
          background: #ef4444;
          box-shadow: 0 0 10px #ef4444;
          animation: blinkFast 0.3s infinite;
        }
        .standby {
          background: transparent;
          border: 1px solid #60a5fa;
        }
        .speaking {
          background: #22c55e;
          box-shadow: 0 0 10px #22c55e, 0 0 20px #22c55e;
          animation: pulseGlow 0.6s ease-in-out infinite alternate;
        }
        
        .corner-accent {
          position: absolute;
          width: 20px;
          height: 20px;
          border: 2px solid #00ffe1;
          opacity: 0.5;
        }
        .top-left {
          top: 0; left: 0;
          border-right: none;
          border-bottom: none;
        }
        .bottom-right {
          bottom: 0; right: 0;
          border-left: none;
          border-top: none;
        }

        .scanner {
          position: absolute;
          top: 0; left: 0;
          width: 100%; height: 2px;
          background: rgba(0, 255, 225, 0.6);
          box-shadow: 0 0 15px rgba(0, 255, 225, 1);
          animation: scan 4s linear infinite;
        }

        @keyframes pulseGlow {
          from { opacity: 0.6; transform: scale(0.9); }
          to   { opacity: 1; transform: scale(1.2); }
        }
        @keyframes scan {
          0%   { top: -10%; opacity: 0; }
          10%  { opacity: 1; }
          90%  { opacity: 1; }
          100% { top: 110%; opacity: 0; }
        }
        @keyframes blinkFast {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.1; }
        }
      `}</style>
    </div>
  );
};

export default Status;
