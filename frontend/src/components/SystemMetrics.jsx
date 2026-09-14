import React, { useState, useEffect, useRef } from 'react';

const SystemMetrics = () => {
  const [uptime, setUptime] = useState(0);
  const [metrics, setMetrics] = useState({
    cpu: 0,
    memory: 0,
    network: 0,
    processes: 0,
  });
  const [cpuHistory, setCpuHistory] = useState(new Array(30).fill(0));
  const canvasRef = useRef(null);

  // Simulate uptime
  useEffect(() => {
    const t = setInterval(() => setUptime(prev => prev + 1), 1000);
    return () => clearInterval(t);
  }, []);

  // Simulate system metrics with realistic patterns
  useEffect(() => {
    const t = setInterval(() => {
      setMetrics(prev => {
        const newCpu = Math.max(5, Math.min(95, prev.cpu + (Math.random() - 0.48) * 15));
        const newMem = Math.max(30, Math.min(85, prev.memory + (Math.random() - 0.5) * 3));
        const newNet = Math.max(0, Math.min(100, prev.network + (Math.random() - 0.45) * 20));
        const newProc = Math.max(80, Math.min(250, prev.processes + Math.floor((Math.random() - 0.5) * 10)));
        return { cpu: newCpu, memory: newMem, network: newNet, processes: newProc };
      });
      setCpuHistory(prev => {
        const next = [...prev.slice(1), metrics.cpu];
        return next;
      });
    }, 1500);
    return () => clearInterval(t);
  }, [metrics.cpu]);

  // Draw CPU sparkline
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    // Grid
    ctx.strokeStyle = 'rgba(0, 255, 225, 0.06)';
    ctx.lineWidth = 0.5;
    for (let y = 0; y < h; y += 10) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Line chart
    const points = cpuHistory;
    const stepX = w / (points.length - 1);

    // Fill area
    ctx.beginPath();
    ctx.moveTo(0, h);
    points.forEach((val, i) => {
      const x = i * stepX;
      const y = h - (val / 100) * h;
      if (i === 0) ctx.lineTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.lineTo(w, h);
    ctx.closePath();

    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, 'rgba(0, 255, 225, 0.15)');
    gradient.addColorStop(1, 'rgba(0, 255, 225, 0)');
    ctx.fillStyle = gradient;
    ctx.fill();

    // Line
    ctx.beginPath();
    points.forEach((val, i) => {
      const x = i * stepX;
      const y = h - (val / 100) * h;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = '#00ffe1';
    ctx.lineWidth = 1.5;
    ctx.shadowColor = '#00ffe1';
    ctx.shadowBlur = 4;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Current point dot
    const lastX = (points.length - 1) * stepX;
    const lastY = h - (points[points.length - 1] / 100) * h;
    ctx.fillStyle = '#00ffe1';
    ctx.shadowColor = '#00ffe1';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(lastX, lastY, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }, [cpuHistory]);

  const fmtUptime = (s) => {
    const h = Math.floor(s / 3600).toString().padStart(2, '0');
    const m = Math.floor((s % 3600) / 60).toString().padStart(2, '0');
    const sec = (s % 60).toString().padStart(2, '0');
    return `${h}:${m}:${sec}`;
  };

  const getBarColor = (val) => {
    if (val > 80) return '#ef4444';
    if (val > 60) return '#fbbf24';
    return '#00ffe1';
  };

  return (
    <div id="system-metrics-widget" style={{
      color: '#00ffe1',
      fontFamily: 'Orbitron, sans-serif',
      textTransform: 'uppercase',
      width: '100%',
    }}>
      {/* Header telemetry */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <div style={{
          fontSize: '0.65rem', color: '#22c55e', letterSpacing: '1px',
          fontFamily: 'JetBrains Mono, monospace',
        }}>
          UPTIME: {fmtUptime(uptime)}
        </div>
      </div>

      {/* CPU Sparkline */}
      <div style={{ marginBottom: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
          <span style={{ fontSize: '0.55rem', color: 'rgba(255,255,255,0.5)', letterSpacing: '1px', fontFamily: 'monospace' }}>CPU LOAD</span>
          <span style={{ fontSize: '0.75rem', fontFamily: 'JetBrains Mono, monospace', color: getBarColor(metrics.cpu), fontWeight: 700 }}>
            {Math.round(metrics.cpu)}%
          </span>
        </div>
        <div style={{
          borderRadius: '4px', overflow: 'hidden',
          border: '1px solid rgba(0,255,225,0.15)', background: 'rgba(0,0,0,0.4)',
        }}>
          <canvas ref={canvasRef} width={220} height={45} style={{ width: '100%', height: 45, display: 'block' }} />
        </div>
      </div>

      {/* Metric bars */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* Memory */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
            <span style={{ fontSize: '0.55rem', color: 'rgba(255,255,255,0.5)', letterSpacing: '1px', fontFamily: 'monospace' }}>MEMORY</span>
            <span style={{ fontSize: '0.65rem', fontFamily: 'JetBrains Mono, monospace', color: getBarColor(metrics.memory) }}>
              {Math.round(metrics.memory)}%
            </span>
          </div>
          <div style={{ height: 4, background: 'rgba(0,0,0,0.5)', borderRadius: 2, overflow: 'hidden' }}>
            <div style={{
              height: '100%', width: `${metrics.memory}%`,
              background: `linear-gradient(90deg, ${getBarColor(metrics.memory)}, ${getBarColor(metrics.memory)}88)`,
              borderRadius: 2, transition: 'width 1.5s ease',
              boxShadow: `0 0 8px ${getBarColor(metrics.memory)}`,
            }} />
          </div>
        </div>

        {/* Network */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
            <span style={{ fontSize: '0.55rem', color: 'rgba(255,255,255,0.5)', letterSpacing: '1px', fontFamily: 'monospace' }}>NETWORK I/O</span>
            <span style={{ fontSize: '0.65rem', fontFamily: 'JetBrains Mono, monospace', color: '#60a5fa' }}>
              {Math.round(metrics.network)} Mbps
            </span>
          </div>
          <div style={{ height: 4, background: 'rgba(0,0,0,0.5)', borderRadius: 2, overflow: 'hidden' }}>
            <div style={{
              height: '100%', width: `${metrics.network}%`,
              background: 'linear-gradient(90deg, #3b82f6, #60a5fa88)',
              borderRadius: 2, transition: 'width 1.5s ease',
              boxShadow: '0 0 8px #3b82f6',
            }} />
          </div>
        </div>

        {/* Processes */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          background: 'rgba(0,0,0,0.4)', padding: '6px 8px', borderLeft: '2px solid rgba(168,85,247,0.5)',
        }}>
          <span style={{ fontSize: '0.55rem', color: 'rgba(255,255,255,0.4)', letterSpacing: '1px', fontFamily: 'monospace' }}>THREADS</span>
          <span style={{ fontSize: '0.7rem', fontFamily: 'JetBrains Mono, monospace', color: '#a855f7' }}>
            {Math.round(metrics.processes)}
          </span>
        </div>
      </div>
    </div>
  );
};

export default SystemMetrics;
