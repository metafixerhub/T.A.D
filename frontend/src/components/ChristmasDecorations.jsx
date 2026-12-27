import React, { useEffect } from 'react';
import { createSnowfall } from '../snowfall-effect';

export default function ChristmasDecorations() {
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const isMobile = window.innerWidth < 768;
    const snowfall = createSnowfall({
      snowflakeCount: isMobile ? 120 : 250,
      color: '#dee4fd',
      radius: [0.5, 1.6],
      speed: [0.5, 2],
      wind: [-0.5, 4],
      opacity: [0.5, 1],
      zIndex: 9996,
    });

    return () => {
      if (snowfall && typeof snowfall.destroy === 'function') snowfall.destroy();
    };
  }, []);

  return (
    <>
      <style>{`
        @keyframes bulb-twinkle {
          0%, 100% { opacity: 0.55; filter: brightness(0.9); }
          50% { opacity: 1; filter: brightness(1.4); }
        }
        .xmas-glow {
          position: fixed; inset: 0; pointer-events: none; z-index: 1;
          background:
            radial-gradient(ellipse 60% 40% at 10% 0%, rgba(56,189,248,0.08), transparent 70%),
            radial-gradient(ellipse 50% 35% at 90% 0%, rgba(244,208,63,0.07), transparent 70%);
        }
        .pine-branch {
          position: fixed; top: -10px; pointer-events: none; z-index: 9998;
          width: 320px; height: auto; opacity: 0.92;
        }
        .pine-branch.left { left: -30px; transform: rotate(-8deg); }
        .pine-branch.right { right: -30px; transform: scaleX(-1) rotate(-8deg); }
        .pine-branch svg { width: 100%; height: auto; filter: drop-shadow(0 4px 8px rgba(0,0,0,0.4)); }
        .bulb-wire {
          position: fixed; top: 0; left: 0; right: 0; height: 40px; z-index: 9999; pointer-events: none;
        }
        .bulb-wire svg { width: 100%; height: 100%; }
        .light-bulb {
          width: 10px; height: 14px; border-radius: 50% 50% 45% 45%;
          animation: bulb-twinkle var(--dur, 2s) ease-in-out infinite alternate;
          box-shadow: 0 0 10px var(--c), 0 0 4px #fff;
        }
        @media (prefers-reduced-motion: reduce) {
          .light-bulb { animation: none; }
        }
        @media (max-width: 768px) {
          .pine-branch { width: 200px; }
        }
      `}</style>

      <div className="xmas-glow" />

      <div className="pine-branch left">
        <svg viewBox="0 0 320 140" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="needle" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1f4d2e" />
              <stop offset="100%" stopColor="#0f2e1c" />
            </linearGradient>
          </defs>
          <path d="M0,0 Q40,20 80,15 Q120,10 160,25 Q200,18 240,30 Q280,22 320,35 L320,0 Z" fill="url(#needle)" />
          <g fill="#2d6a3f" opacity="0.9">
            {Array.from({ length: 18 }).map((_, i) => (
              <ellipse key={i} cx={10 + i * 17} cy={18 + (i % 3) * 6} rx={14} ry={6} transform={`rotate(${(i % 5) * 8 - 20} ${10 + i * 17} ${18 + (i % 3) * 6})`} />
            ))}
          </g>
          <g fill="#ffffff" opacity="0.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <ellipse key={i} cx={20 + i * 36} cy={12 + (i % 2) * 4} rx={6} ry={2.5} />
            ))}
          </g>
        </svg>
      </div>
      <div className="pine-branch right">
        <svg viewBox="0 0 320 140" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="needle2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1f4d2e" />
              <stop offset="100%" stopColor="#0f2e1c" />
            </linearGradient>
          </defs>
          <path d="M0,0 Q40,20 80,15 Q120,10 160,25 Q200,18 240,30 Q280,22 320,35 L320,0 Z" fill="url(#needle2)" />
          <g fill="#2d6a3f" opacity="0.9">
            {Array.from({ length: 18 }).map((_, i) => (
              <ellipse key={i} cx={10 + i * 17} cy={18 + (i % 3) * 6} rx={14} ry={6} transform={`rotate(${(i % 5) * 8 - 20} ${10 + i * 17} ${18 + (i % 3) * 6})`} />
            ))}
          </g>
          <g fill="#ffffff" opacity="0.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <ellipse key={i} cx={20 + i * 36} cy={12 + (i % 2) * 4} rx={6} ry={2.5} />
            ))}
          </g>
        </svg>
      </div>

      <div className="bulb-wire">
        <svg viewBox="0 0 1200 40" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M0,8 Q300,32 600,18 Q900,4 1200,22" stroke="#2a2a2a" strokeWidth="1.5" fill="none" />
        </svg>
      </div>
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, height: 40, zIndex: 9999, pointerEvents: 'none', display: 'flex', justifyContent: 'space-around', alignItems: 'flex-start', padding: '0 2%' }}>
        {Array.from({ length: 24 }).map((_, idx) => {
          const colors = ['#ef4444', '#f4d03f', '#22c55e', '#fbbf24', '#38bdf8', '#f97316'];
          const color = colors[idx % colors.length];
          const dur = 1.6 + (idx % 5) * 0.35;
          return (
            <div
              key={idx}
              className="light-bulb"
              style={{
                '--c': color,
                '--dur': `${dur}s`,
                backgroundColor: color,
                animationDelay: `${(idx * 0.18) % 2.2}s`,
                marginTop: `${4 + (idx % 4) * 3}px`,
              }}
            />
          );
        })}
      </div>

      {/* Snowfall provided by waveswan/snowfall-effect (canvas auto-created) */}
    </>
  );
}