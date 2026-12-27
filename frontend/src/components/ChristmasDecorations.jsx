import React, { useEffect, useRef } from 'react';

export default function ChristmasDecorations() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 768;
    const count = reducedMotion ? 0 : (isMobile ? 60 : 140);

    let width = window.innerWidth;
    let height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    const flakes = Array.from({ length: count }).map(() => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 3.5 + 1,
      depth: Math.random(),
      speed: 0.3 + Math.random() * 1.6,
      drift: (Math.random() - 0.5) * 0.6,
      sway: Math.random() * Math.PI * 2,
      swaySpeed: 0.005 + Math.random() * 0.015,
      opacity: 0.3 + Math.random() * 0.7,
    }));

    let raf;
    let running = true;
    const wind = 0.15;

    function draw() {
      if (!running) return;
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        f.sway += f.swaySpeed;
        f.x += f.drift + Math.sin(f.sway) * 0.4 + wind * (0.5 + f.depth * 0.5);
        f.y += f.speed * (0.6 + f.depth * 0.8);

        if (f.y > height + 10) {
          f.y = -10;
          f.x = Math.random() * width;
        }
        if (f.x > width + 10) f.x = -10;
        if (f.x < -10) f.x = width + 10;

        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 2.2);
        g.addColorStop(0, `rgba(255,255,255,${f.opacity})`);
        g.addColorStop(0.5, `rgba(200,230,255,${f.opacity * 0.6})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    }
    draw();

    function onResize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    }
    window.addEventListener('resize', onResize);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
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

      <canvas
        ref={canvasRef}
        style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', pointerEvents: 'none', zIndex: 9996 }}
      />
    </>
  );
}