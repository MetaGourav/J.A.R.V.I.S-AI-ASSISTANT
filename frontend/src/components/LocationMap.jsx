import React, { useState, useEffect, useRef } from 'react';

const LocationMap = () => {
  const [location, setLocation] = useState(null);
  const [city, setCity] = useState('Acquiring...');
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!navigator.geolocation) {
      setLocation({ lat: 28.6139, lon: 77.2090 });
      setCity('New Delhi');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        setLocation({ lat, lon });

        // Reverse geocode via Open-Meteo geocoding (free)
        try {
          const resp = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=&latitude=${lat}&longitude=${lon}&count=1`);
          // Open-Meteo geocoding doesn't support reverse, so use nominatim
          const nomResp = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10`);
          const nomData = await nomResp.json();
          setCity(nomData.address?.city || nomData.address?.town || nomData.address?.state || 'Unknown');
        } catch {
          setCity('Unknown');
        }
      },
      () => {
        setLocation({ lat: 28.6139, lon: 77.2090 });
        setCity('New Delhi');
      },
      { timeout: 5000 }
    );
  }, []);

  // Draw radar-style mini map
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;

    let frame = 0;
    let animId;

    const draw = () => {
      frame++;
      ctx.clearRect(0, 0, w, h);

      // Background
      ctx.fillStyle = 'rgba(0, 5, 15, 0.8)';
      ctx.fillRect(0, 0, w, h);

      // Grid lines
      ctx.strokeStyle = 'rgba(0, 255, 225, 0.08)';
      ctx.lineWidth = 0.5;
      for (let i = 0; i < w; i += 15) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, h);
        ctx.stroke();
      }
      for (let j = 0; j < h; j += 15) {
        ctx.beginPath();
        ctx.moveTo(0, j);
        ctx.lineTo(w, j);
        ctx.stroke();
      }

      // Concentric radar rings
      for (let r = 20; r < 80; r += 20) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(0, 255, 225, 0.12)';
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }

      // Crosshair
      ctx.strokeStyle = 'rgba(0, 255, 225, 0.2)';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(w, cy);
      ctx.stroke();

      // Rotating sweep line
      const sweepAngle = (frame * 0.02) % (Math.PI * 2);
      const gradient = ctx.createConicGradient(sweepAngle - 0.5, cx, cy);
      gradient.addColorStop(0, 'rgba(0, 255, 225, 0)');
      gradient.addColorStop(0.08, 'rgba(0, 255, 225, 0.15)');
      gradient.addColorStop(0.1, 'rgba(0, 255, 225, 0)');
      
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(cx, cy, 75, 0, Math.PI * 2);
      ctx.fill();

      // Sweep line
      ctx.strokeStyle = 'rgba(0, 255, 225, 0.6)';
      ctx.lineWidth = 1;
      ctx.shadowColor = '#00ffe1';
      ctx.shadowBlur = 5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(sweepAngle) * 75, cy + Math.sin(sweepAngle) * 75);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Center dot (user location)
      ctx.fillStyle = '#00ffe1';
      ctx.shadowColor = '#00ffe1';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(cx, cy, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Pulse ring
      const pulseRadius = (frame % 60) * 1.5;
      const pulseAlpha = Math.max(0, 1 - pulseRadius / 90);
      ctx.strokeStyle = `rgba(0, 255, 225, ${pulseAlpha * 0.5})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, pulseRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Random blips
      if (frame % 30 === 0) {
        for (let k = 0; k < 3; k++) {
          const angle = Math.random() * Math.PI * 2;
          const dist = 20 + Math.random() * 50;
          ctx.fillStyle = `rgba(0, 255, 225, ${0.3 + Math.random() * 0.4})`;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(angle) * dist, cy + Math.sin(angle) * dist, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      animId = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <div id="location-map-widget" style={{
      color: '#00ffe1',
      fontFamily: 'Orbitron, sans-serif',
      textTransform: 'uppercase',
      width: '100%',
    }}>
      {/* Radar canvas */}
      <div style={{
        width: '100%', display: 'flex', justifyContent: 'center', marginBottom: '12px',
        borderRadius: '4px', overflow: 'hidden', border: '1px solid rgba(0, 255, 225, 0.15)',
      }}>
        <canvas ref={canvasRef} width={200} height={110} style={{ width: '100%', height: 'auto' }} />
      </div>

      {/* City name */}
      <div style={{
        background: 'rgba(0,0,0,0.4)', padding: '6px 10px', borderLeft: '2px solid #00ffe1',
        fontFamily: 'JetBrains Mono, monospace', fontSize: '0.7rem', color: '#fff',
        marginBottom: '8px', letterSpacing: '2px',
      }}>
        📍 {city}
      </div>

      {/* Coordinates */}
      {location && (
        <div style={{ display: 'flex', gap: '6px' }}>
          <div style={{
            flex: 1, background: 'rgba(0,0,0,0.4)', padding: '6px 8px', borderLeft: '2px solid rgba(0, 255, 225, 0.3)',
            fontFamily: 'JetBrains Mono, monospace', fontSize: '0.55rem',
          }}>
            <div style={{ color: 'rgba(255,255,255,0.4)', marginBottom: 2, letterSpacing: '1px' }}>LAT</div>
            <div style={{ color: '#fff' }}>{location.lat.toFixed(4)}°</div>
          </div>
          <div style={{
            flex: 1, background: 'rgba(0,0,0,0.4)', padding: '6px 8px', borderLeft: '2px solid rgba(96,165,250,0.5)',
            fontFamily: 'JetBrains Mono, monospace', fontSize: '0.55rem',
          }}>
            <div style={{ color: 'rgba(255,255,255,0.4)', marginBottom: 2, letterSpacing: '1px' }}>LON</div>
            <div style={{ color: '#60a5fa' }}>{location.lon.toFixed(4)}°</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LocationMap;
