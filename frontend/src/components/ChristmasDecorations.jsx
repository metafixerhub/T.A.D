import React, { useEffect, useState } from 'react';

export default function ChristmasDecorations() {
  const [snowflakes, setSnowflakes] = useState([]);

  useEffect(() => {
    const flakes = Array.from({ length: 40 }).map((_, i) => ({
      id: i,
      left: Math.random() * 100,
      size: Math.random() * 8 + 4,
      duration: Math.random() * 5 + 5,
      delay: Math.random() * 5,
      opacity: Math.random() * 0.7 + 0.3
    }));
    setSnowflakes(flakes);
  }, []);

  return (
    <>
      <style>{`
        @keyframes snowfall {
          0% { transform: translateY(-10vh) translateX(0); }
          50% { transform: translateY(50vh) translateX(20px); }
          100% { transform: translateY(105vh) translateX(-20px); }
        }
        @keyframes twinkle {
          0%, 100% { opacity: 0.3; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1.2); filter: drop-shadow(0 0 8px #f4d03f); }
        }
        .christmas-lights {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          height: 30px;
          z-index: 9999;
          pointer-events: none;
          display: flex;
          justify-content: space-around;
          padding: 0 10px;
        }
        .light-bulb {
          width: 10px;
          height: 14px;
          border-radius: 50%;
          animation: twinkle 1.5s infinite alternate;
        }
      `}</style>

      {/* Christmas Lights Garland */}
      <div className="christmas-lights">
        {Array.from({ length: 30 }).map((_, idx) => {
          const colors = ['#d93829', '#f4d03f', '#2ecc71', '#3498db', '#e74c3c'];
          const color = colors[idx % colors.length];
          return (
            <div
              key={idx}
              className="light-bulb"
              style={{
                backgroundColor: color,
                animationDelay: `${(idx * 0.2) % 2}s`,
                boxShadow: `0 0 10px ${color}`
              }}
            />
          );
        })}
      </div>

      {/* Falling Snowflakes */}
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
              boxShadow: '0 0 6px #ffffff',
              animation: `snowfall ${flake.duration}s linear infinite`,
              animationDelay: `${flake.delay}s`
            }}
          />
        ))}
      </div>
    </>
  );
}
