import React, { useRef, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Terminal as TerminalIcon } from 'lucide-react';

/* ── Typing animation component ─────────────────────────────────── */
const TypeWriter = ({ text, speed = 18, onDone }) => {
  const [displayed, setDisplayed] = useState('');
  const idx = useRef(0);

  useEffect(() => {
    idx.current = 0;
    setDisplayed('');
    const timer = setInterval(() => {
      idx.current++;
      setDisplayed(text.slice(0, idx.current));
      if (idx.current >= text.length) {
        clearInterval(timer);
        onDone?.();
      }
    }, speed);
    return () => clearInterval(timer);
  }, [text, speed]);

  return (
    <>
      {displayed}
      {displayed.length < text.length && (
        <span className="tw-cursor">▊</span>
      )}
    </>
  );
};

/* ── Timestamp helper ────────────────────────────────────────────── */
const fmtTime = () => {
  const d = new Date();
  return d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
};

/* ── Terminal ─────────────────────────────────────────────────────── */
const Terminal = ({ messages, interim, isThinking }) => {
  const endRef = useRef(null);
  const boxId = "terminal-box";
  const [lastTyped, setLastTyped] = useState(-1);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, interim, isThinking]);

  // Track which message is the newest jarvis message to typewrite
  const latestJarvisIdx = messages.reduce(
    (acc, m, i) => (m.role === 'jarvis' ? i : acc), -1
  );

  return (
    <div
      id={boxId}
      className="terminal-container glass-v2"
      style={{
        clipPath: 'polygon(0 0, calc(100% - 20px) 0, 100% 20px, 100% 100%, 20px 100%, 0 calc(100% - 20px))',
      }}
    >
      {/* HUD Corner Brackets */}
      <div className="corner-bracket top-left" />
      <div className="corner-bracket top-right" />
      <div className="corner-bracket bottom-left" />
      <div className="corner-bracket bottom-right" />

      {/* Ambient glow */}
      <div className="terminal-glow" />

      {/* Header bar */}
      <div className="terminal-header">
        <div className="terminal-header-left">
          <div className="terminal-dot red" />
          <div className="terminal-dot yellow" />
          <div className="terminal-dot green" />
        </div>
        <div className="terminal-title sci-fi-text">
          <motion.span 
            animate={{ opacity: [1, 0.4, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="terminal-rec-dot" 
          />
          NEURAL_UPLINK 
          <span style={{ color: 'rgba(0, 255, 225, 0.3)', marginLeft: 8 }}>v4.0.2</span>
        </div>
        <div className="terminal-header-right">
          <span className="terminal-ts mono-text">{fmtTime()}</span>
        </div>
      </div>

      {/* Divider */}
      <div className="terminal-divider" />

      {/* Message area */}
      <div className="terminal-body">
        {messages.length === 0 && !interim && !isThinking && (
          <div className="terminal-empty">
            <span className="terminal-empty-icon">⟐</span>
            Awaiting voice input…
          </div>
        )}

        {messages.map((msg, idx) => {
          const isUser = msg.role === 'user';
          const isSystem = msg.role === 'system';
          const isLatestJarvis = !isUser && !isSystem && idx === latestJarvisIdx && idx > lastTyped;

          const roleClass = isSystem ? 'msg-system' : isUser ? 'msg-user' : 'msg-jarvis';

          return (
            <div key={idx} className={`terminal-msg ${roleClass} msg-enter`}>
              <div className="msg-badge">
                {isSystem ? (
                  <span className="badge-system">⚡ SYSTEM</span>
                ) : isUser ? (
                  <span className="badge-user">USER</span>
                ) : (
                  <span className="badge-jarvis">J.A.R.V.I.S</span>
                )}
              </div>
              <div className="msg-content">
                {isLatestJarvis ? (
                  <TypeWriter
                    text={msg.content}
                    speed={16}
                    onDone={() => setLastTyped(idx)}
                  />
                ) : (
                  msg.content
                )}
              </div>
            </div>
          );
        })}

        {/* Thinking indicator */}
        {isThinking && (
          <div className="terminal-msg msg-jarvis msg-enter">
            <div className="msg-badge">
              <span className="badge-jarvis">J.A.R.V.I.S</span>
            </div>
            <div className="msg-content thinking-dots">
              <span /><span /><span />
            </div>
          </div>
        )}

        {/* Live interim transcript */}
        {interim && (
          <div className="terminal-msg msg-user msg-enter">
            <div className="msg-badge">
              <span className="badge-user">USER</span>
            </div>
            <div className="msg-content interim-text">
              {interim}
              <span className="tw-cursor">▊</span>
            </div>
          </div>
        )}
      </div>

      {/* Scroll anchor */}
      <div ref={endRef} />

      {/* ── Scoped Styles ──────────────────────────────────────────── */}
      <style>{`
        .terminal-container {
          position: absolute;
          bottom: 28px;
          right: 28px;
          width: 420px;
          max-height: 320px;
          background: var(--panel-bg);
          backdrop-filter: blur(20px);
          border: 1px solid var(--border-cyan);
          border-radius: 12px;
          color: #e2e8f0;
          font-family: 'JetBrains Mono', monospace;
          font-size: 0.82rem;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          z-index: 150;
          animation: termSlideIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        .corner-bracket {
          position: absolute;
          width: 10px;
          height: 10px;
          border-color: #00ffe1;
          border-style: solid;
          opacity: 0.6;
          z-index: 2;
        }
        .top-left { top: 10px; left: 10px; border-width: 2px 0 0 2px; }
        .top-right { top: 10px; right: 10px; border-width: 2px 2px 0 0; }
        .bottom-left { bottom: 10px; left: 10px; border-width: 0 0 2px 2px; }
        .bottom-right { bottom: 10px; right: 10px; border-width: 0 2px 2px 0; }

        @keyframes termSlideIn {
          from { opacity: 0; transform: translateY(20px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }

        .terminal-glow {
          position: absolute;
          top: -40px; right: -40px;
          width: 120px; height: 120px;
          background: radial-gradient(circle, rgba(0,255,225,0.08) 0%, transparent 70%);
          pointer-events: none;
          z-index: 0;
        }

        /* ── Header ── */
        .terminal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 14px;
          position: relative;
          z-index: 1;
        }
        .terminal-header-left {
          display: flex;
          gap: 6px;
        }
        .terminal-dot {
          width: 10px; height: 10px;
          border-radius: 50%;
          opacity: 0.8;
        }
        .terminal-dot.red    { background: #ff5f57; }
        .terminal-dot.yellow { background: #febc2e; }
        .terminal-dot.green  { background: #28c840; }

        .terminal-title {
          display: flex;
          align-items: center;
          gap: 8px;
          font-family: 'Orbitron', sans-serif;
          font-size: 0.65rem;
          letter-spacing: 2.5px;
          color: rgba(0, 255, 225, 0.7);
          text-transform: uppercase;
          text-shadow: 0 0 8px rgba(0,255,225,0.3);
        }
        .terminal-rec-dot {
          width: 6px; height: 6px;
          border-radius: 50%;
          background: #ff0055;
          box-shadow: 0 0 8px #ff0055;
          animation: recPulse 1.5s ease-in-out infinite;
        }
        @keyframes recPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50%      { opacity: 0.4; transform: scale(0.8); }
        }

        .terminal-header-right { }
        .terminal-ts {
          font-size: 0.6rem;
          color: rgba(255,255,255,0.3);
          font-family: 'JetBrains Mono', monospace;
        }

        /* ── Divider ── */
        .terminal-divider {
          height: 1px;
          background: linear-gradient(90deg, transparent 0%, rgba(0,255,225,0.3) 50%, transparent 100%);
          margin: 0;
        }

        /* ── Body ── */
        .terminal-body {
          flex: 1;
          overflow-y: auto;
          padding: 12px 14px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          max-height: 230px;
        }

        .terminal-empty {
          display: flex;
          align-items: center;
          gap: 8px;
          color: rgba(255,255,255,0.25);
          font-style: italic;
          font-size: 0.78rem;
          padding: 20px 0;
          justify-content: center;
        }
        .terminal-empty-icon {
          font-size: 1.1rem;
          animation: emptyPulse 2s ease-in-out infinite;
        }
        @keyframes emptyPulse {
          0%, 100% { opacity: 0.3; }
          50%      { opacity: 0.8; }
        }

        /* ── Messages ── */
        .terminal-msg {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .msg-enter {
          animation: msgFade 0.35s ease-out both;
        }
        @keyframes msgFade {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        .msg-badge {
          display: flex;
        }
        .badge-user, .badge-jarvis {
          font-family: 'Orbitron', sans-serif;
          font-size: 0.55rem;
          letter-spacing: 1.5px;
          text-transform: uppercase;
          padding: 2px 8px;
          border-radius: 4px;
          font-weight: 700;
        }
        .badge-user {
          color: #60a5fa;
          background: rgba(96, 165, 250, 0.1);
          border: 1px solid rgba(96, 165, 250, 0.2);
        }
        .badge-jarvis {
          color: #fcd34d;
          background: rgba(252, 211, 77, 0.08);
          border: 1px solid rgba(252, 211, 77, 0.15);
        }
        .badge-system {
          color: #00ffe1;
          background: rgba(0, 255, 225, 0.08);
          border: 1px solid rgba(0, 255, 225, 0.2);
        }

        .msg-content {
          line-height: 1.6;
          word-wrap: break-word;
          padding-left: 2px;
        }

        .msg-user .msg-content {
          color: #f1f5f9;
        }
        .msg-jarvis .msg-content {
          color: #a7f3d0;
        }
        .msg-system .msg-content {
          color: #00ffe1;
          font-style: italic;
          font-size: 0.78rem;
        }

        .interim-text {
          color: rgba(203, 213, 225, 0.6) !important;
          font-style: italic;
        }

        /* ── Typing cursor ── */
        .tw-cursor {
          color: #00ffe1;
          animation: cursorBlink 0.8s step-end infinite;
          font-weight: 400;
          margin-left: 1px;
        }
        @keyframes cursorBlink {
          0%, 100% { opacity: 1; }
          50%      { opacity: 0; }
        }

        /* ── Thinking dots ── */
        .thinking-dots {
          display: flex;
          gap: 4px;
          padding: 4px 0;
        }
        .thinking-dots span {
          width: 6px; height: 6px;
          border-radius: 50%;
          background: #00ffe1;
          animation: dotBounce 1.2s ease-in-out infinite;
        }
        .thinking-dots span:nth-child(2) { animation-delay: 0.15s; }
        .thinking-dots span:nth-child(3) { animation-delay: 0.3s; }
        @keyframes dotBounce {
          0%, 80%, 100% { opacity: 0.2; transform: scale(0.8); }
          40%           { opacity: 1; transform: scale(1.2); }
        }

        /* ── Scrollbar ── */
        .terminal-body::-webkit-scrollbar        { width: 4px; }
        .terminal-body::-webkit-scrollbar-track  { background: transparent; }
        .terminal-body::-webkit-scrollbar-thumb  { background: rgba(0,255,225,0.2); border-radius: 4px; }
        .terminal-body::-webkit-scrollbar-thumb:hover { background: rgba(0,255,225,0.4); }
      `}</style>
    </div>
  );
};

export default Terminal;