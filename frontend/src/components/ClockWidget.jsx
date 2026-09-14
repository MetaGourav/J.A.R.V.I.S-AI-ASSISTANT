import React, { useState, useEffect, useRef } from 'react';

const ClockWidget = () => {
  const [now, setNow] = useState(new Date());
  const canvasRef = useRef(null);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Draw seconds arc
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    const center = size / 2;
    const radius = center - 4;

    ctx.clearRect(0, 0, size, size);

    // Background ring
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0, 255, 225, 0.08)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Seconds arc
    const seconds = now.getSeconds() + now.getMilliseconds() / 1000;
    const angle = (seconds / 60) * Math.PI * 2 - Math.PI / 2;

    ctx.beginPath();
    ctx.arc(center, center, radius, -Math.PI / 2, angle);
    ctx.strokeStyle = '#00ffe1';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.shadowColor = '#00ffe1';
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Tick marks
    for (let i = 0; i < 60; i++) {
      const tickAngle = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const isMajor = i % 5 === 0;
      const innerR = radius - (isMajor ? 8 : 4);
      const outerR = radius - 2;
      ctx.beginPath();
      ctx.moveTo(center + Math.cos(tickAngle) * innerR, center + Math.sin(tickAngle) * innerR);
      ctx.lineTo(center + Math.cos(tickAngle) * outerR, center + Math.sin(tickAngle) * outerR);
      ctx.strokeStyle = isMajor ? 'rgba(0, 255, 225, 0.4)' : 'rgba(0, 255, 225, 0.12)';
      ctx.lineWidth = isMajor ? 1.5 : 0.5;
      ctx.stroke();
    }
  }, [now]);

  const hours = now.getHours().toString().padStart(2, '0');
  const minutes = now.getMinutes().toString().padStart(2, '0');
  const seconds = now.getSeconds().toString().padStart(2, '0');
  const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const monthNames = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const day = dayNames[now.getDay()];
  const date = `${now.getDate().toString().padStart(2, '0')} ${monthNames[now.getMonth()]} ${now.getFullYear()}`;
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop().replace('_', ' ');

  return (
    <div id="clock-widget" style={{
      color: '#00ffe1',
      fontFamily: 'Orbitron, sans-serif',
      textTransform: 'uppercase',
      width: '100%',
    }}>
      {/* Clock face with canvas ring */}
      <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '14px' }}>
        <div style={{ position: 'relative', width: 80, height: 80, flexShrink: 0 }}>
          <canvas ref={canvasRef} width={80} height={80} style={{ width: 80, height: 80 }} />
          <div style={{
            position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
            fontSize: '0.62rem', color: '#fff', fontFamily: 'JetBrains Mono, monospace', textAlign: 'center',
          }}>
            <div style={{ fontSize: '1.1rem', fontWeight: 700, letterSpacing: '1px', textShadow: '0 0 10px rgba(0,255,225,0.6)' }}>
              {hours}:{minutes}
            </div>
            <div style={{ fontSize: '0.55rem', color: '#00ffe1', opacity: 0.7, marginTop: 1 }}>
              :{seconds}
            </div>
          </div>
        </div>

        {/* Date info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{
            background: 'rgba(0,0,0,0.4)', padding: '4px 10px', borderLeft: '2px solid #00ffe1',
            fontFamily: 'JetBrains Mono, monospace', fontSize: '0.65rem', color: '#fff',
          }}>
            {day}
          </div>
          <div style={{
            background: 'rgba(0,0,0,0.4)', padding: '4px 10px', borderLeft: '2px solid rgba(0,255,225,0.3)',
            fontFamily: 'JetBrains Mono, monospace', fontSize: '0.6rem', color: 'rgba(255,255,255,0.7)',
          }}>
            {date}
          </div>
          <div style={{
            background: 'rgba(0,0,0,0.4)', padding: '4px 10px', borderLeft: '2px solid rgba(96,165,250,0.5)',
            fontFamily: 'JetBrains Mono, monospace', fontSize: '0.55rem', color: '#60a5fa',
            letterSpacing: '1px',
          }}>
            UTC{now.getTimezoneOffset() <= 0 ? '+' : '-'}{Math.abs(Math.floor(now.getTimezoneOffset() / 60)).toString().padStart(2, '0')}:{Math.abs(now.getTimezoneOffset() % 60).toString().padStart(2, '0')}
          </div>
        </div>
      </div>

      {/* Milliseconds ticker */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '6px 8px', background: 'rgba(0,0,0,0.3)', borderRadius: '4px',
        fontFamily: 'JetBrains Mono, monospace', fontSize: '0.55rem',
      }}>
        <span style={{ color: 'rgba(255,255,255,0.4)', letterSpacing: '1px' }}>EPOCH</span>
        <span style={{ color: '#00ffe1', opacity: 0.6 }}>{Math.floor(now.getTime() / 1000)}</span>
      </div>
    </div>
  );
};

export default ClockWidget;
