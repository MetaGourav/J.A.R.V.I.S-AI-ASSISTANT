import React, { useState, useEffect } from 'react';

const WeatherWidget = () => {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [coords, setCoords] = useState(null);

  // Get user location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
        () => {
          // Default to New Delhi if denied
          setCoords({ lat: 28.6139, lon: 77.2090 });
        },
        { timeout: 5000 }
      );
    } else {
      setCoords({ lat: 28.6139, lon: 77.2090 });
    }
  }, []);

  // Fetch weather from Open-Meteo (free, no API key)
  useEffect(() => {
    if (!coords) return;

    const fetchWeather = async () => {
      try {
        setLoading(true);
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl&timezone=auto`;
        const resp = await fetch(url);
        const data = await resp.json();
        setWeather(data);
        setError(null);
      } catch (e) {
        setError('Unable to fetch weather data');
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    fetchWeather();
    const interval = setInterval(fetchWeather, 300000); // Refresh every 5 mins
    return () => clearInterval(interval);
  }, [coords]);

  const getWeatherInfo = (code) => {
    const map = {
      0: { icon: '☀', label: 'CLEAR SKY', color: '#fbbf24' },
      1: { icon: '🌤', label: 'MAINLY CLR', color: '#fbbf24' },
      2: { icon: '⛅', label: 'PARTLY CLD', color: '#94a3b8' },
      3: { icon: '☁', label: 'OVERCAST', color: '#64748b' },
      45: { icon: '🌫', label: 'FOG', color: '#94a3b8' },
      48: { icon: '🌫', label: 'RIME FOG', color: '#94a3b8' },
      51: { icon: '🌦', label: 'LT DRIZZLE', color: '#60a5fa' },
      53: { icon: '🌦', label: 'DRIZZLE', color: '#3b82f6' },
      55: { icon: '🌧', label: 'HV DRIZZLE', color: '#2563eb' },
      61: { icon: '🌧', label: 'LT RAIN', color: '#60a5fa' },
      63: { icon: '🌧', label: 'RAIN', color: '#3b82f6' },
      65: { icon: '🌧', label: 'HEAVY RAIN', color: '#2563eb' },
      71: { icon: '🌨', label: 'LT SNOW', color: '#e2e8f0' },
      73: { icon: '❄', label: 'SNOW', color: '#e2e8f0' },
      75: { icon: '❄', label: 'HEAVY SNOW', color: '#cbd5e1' },
      77: { icon: '❄', label: 'SNOW GRAIN', color: '#cbd5e1' },
      80: { icon: '🌧', label: 'SHOWERS', color: '#60a5fa' },
      81: { icon: '🌧', label: 'MOD SHWRS', color: '#3b82f6' },
      82: { icon: '⛈', label: 'VIO SHWRS', color: '#2563eb' },
      95: { icon: '⛈', label: 'THNDRSTORM', color: '#a855f7' },
      96: { icon: '⛈', label: 'T-STORM+HL', color: '#8b5cf6' },
      99: { icon: '⛈', label: 'HVY T-STRM', color: '#7c3aed' },
    };
    return map[code] || { icon: '🌡', label: 'UNKNOWN', color: '#94a3b8' };
  };

  const current = weather?.current;
  const weatherInfo = current ? getWeatherInfo(current.weather_code) : null;

  return (
    <div id="weather-widget" style={{
      color: '#00ffe1',
      fontFamily: 'Orbitron, sans-serif',
      textTransform: 'uppercase',
      width: '100%',
    }}>
      {loading && (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          padding: '20px 0', color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem',
        }}>
          Acquiring telemetry...
        </div>
      )}

      {error && (
        <div style={{ color: '#ef4444', fontSize: '0.65rem', padding: '10px 0', textAlign: 'center' }}>
          {error}
        </div>
      )}

      {current && weatherInfo && (
        <>
          <div style={{
            display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '14px',
          }}>
            <div style={{
              fontSize: '2.2rem', lineHeight: 1,
              filter: 'grayscale(0.2)',
            }}>{weatherInfo.icon}</div>
            <div>
              <div style={{
                fontSize: '1.8rem', fontWeight: 700, color: '#fff',
                fontFamily: 'JetBrains Mono, monospace',
                textShadow: '0 0 15px rgba(0,255,225,0.4)',
                lineHeight: 1,
              }}>
                {Math.round(current.temperature_2m)}°
              </div>
              <div style={{
                fontSize: '0.55rem', color: weatherInfo.color, letterSpacing: '1.5px',
                marginTop: 4,
              }}>
                {weatherInfo.label}
              </div>
            </div>
          </div>

          <div style={{
            display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px',
          }}>
            <div style={{
              background: 'rgba(0,0,0,0.4)', padding: '8px', borderLeft: '2px solid rgba(0,255,225,0.3)',
            }}>
              <div style={{ fontSize: '0.5rem', color: 'rgba(255,255,255,0.4)', letterSpacing: '1px', marginBottom: 3 }}>FEELS LIKE</div>
              <div style={{ fontSize: '0.85rem', fontFamily: 'JetBrains Mono, monospace', color: '#fff' }}>
                {Math.round(current.apparent_temperature)}°C
              </div>
            </div>

            <div style={{
              background: 'rgba(0,0,0,0.4)', padding: '8px', borderLeft: '2px solid rgba(96,165,250,0.5)',
            }}>
              <div style={{ fontSize: '0.5rem', color: 'rgba(255,255,255,0.4)', letterSpacing: '1px', marginBottom: 3 }}>HUMIDITY</div>
              <div style={{ fontSize: '0.85rem', fontFamily: 'JetBrains Mono, monospace', color: '#60a5fa' }}>
                {current.relative_humidity_2m}%
              </div>
            </div>

            <div style={{
              background: 'rgba(0,0,0,0.4)', padding: '8px', borderLeft: '2px solid rgba(34,197,94,0.5)',
            }}>
              <div style={{ fontSize: '0.5rem', color: 'rgba(255,255,255,0.4)', letterSpacing: '1px', marginBottom: 3 }}>WIND</div>
              <div style={{ fontSize: '0.85rem', fontFamily: 'JetBrains Mono, monospace', color: '#22c55e' }}>
                {Math.round(current.wind_speed_10m)}<span style={{ fontSize: '0.55rem', opacity: 0.6 }}>km/h</span>
              </div>
            </div>

            <div style={{
              background: 'rgba(0,0,0,0.4)', padding: '8px', borderLeft: '2px solid rgba(168,85,247,0.5)',
            }}>
              <div style={{ fontSize: '0.5rem', color: 'rgba(255,255,255,0.4)', letterSpacing: '1px', marginBottom: 3 }}>PRESSURE</div>
              <div style={{ fontSize: '0.85rem', fontFamily: 'JetBrains Mono, monospace', color: '#a855f7' }}>
                {Math.round(current.pressure_msl)}<span style={{ fontSize: '0.55rem', opacity: 0.6 }}>hPa</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default WeatherWidget;
