import React, { useEffect, useState } from 'react';

export default function ChristmasDecorations() {
  const [snowflakes, setSnowflakes] = useState([]);

  useEffect(() => {
    const flakes = Array.from({ length: 50 }).map((_, i) => ({
      id: i,
      left: Math.random() * 100,
      size: Math.random() * 6 + 3,
      duration: Math.random() * 6 + 4,
      delay: Math.random() * 5,
      opacity: Math.random() * 0.8 + 0.2
    }));
    setSnowflakes(flakes);
  }, []);

  return (
    <>
      <style>{`
        @keyframes snowfall {
          0% { transform: translateY(-10vh) translateX(0); }
          50% { transform: translateY(50vh) translateX(15px); }
          100% { transform: translateY(105vh) translateX(-15px); }
        }
        @keyframes twinkle {
          0%, 100% { opacity: 0.4; transform: scale(0.85); filter: drop-shadow(0 0 2px rgba(56,189,248,0.5)); }
          50% { opacity: 1; transform: scale(1.25); filter: drop-shadow(0 0 12px #f4d03f) drop-shadow(0 0 5px #38bdf8); }
        }
        .christmas-lights {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          height: 35px;
          z-index: 9999;
          pointer-events: none;
          display: flex;
          justify-content: space-around;
          padding: 0 10px;
        }
        .light-bulb {
          width: 9px;
          height: 13px;
          border-radius: 50%;
          animation: twinkle 1.8s infinite alternate;
        }
      `}</style>

      {/* Glowing Neon Blue & Golden Holiday Lights */}
      <div className="christmas-lights">
        {Array.from({ length: 35 }).map((_, idx) => {
          const colors = ['#38bdf8', '#f4d03f', '#ef4444', '#60a5fa', '#fbbf24', '#34d399'];
          const color = colors[idx % colors.length];
          return (
            <div
              key={idx}
              className="light-bulb"
              style={{
                backgroundColor: color,
                animationDelay: `${(idx * 0.15) % 2}s`,
                boxShadow: `0 0 12px ${color}, 0 0 4px #ffffff`
              }}
            />
          );
        })}
      </div>

      {/* Realistic Snowfall */}
      <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', pointerEvents: 'none', zIndex: 9998, overflow: 'hidden' }}>
        {snowflakes.map(flake => (
          <div
            key={flake.id}
            style={{
              position: 'absolute',
              top: '-20px',
              left: `${flake.left}%`,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              backgroundColor: '#ffffff',
              borderRadius: '50%',
              opacity: flake.opacity,
              boxShadow: '0 0 8px #38bdf8, 0 0 4px #ffffff',
              animation: `snowfall ${flake.duration}s linear infinite`,
              animationDelay: `${flake.delay}s`
            }}
          />
        ))}
      </div>
    </>
  );
}
