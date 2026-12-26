import React, { useState, useRef, useEffect } from 'react';
import { Volume2, VolumeX, Play, Pause, RotateCcw, Sparkles } from 'lucide-react';

const PLAYLIST = [
  {
    id: 0,
    src: '/videos/haited-intro-1.mp4',
    chapter: '01 · The Future of Education',
    caption: 'Education is more than textbooks, examinations and classrooms — it is about discovering potential.'
  },
  {
    id: 1,
    src: '/videos/haited-intro-2.mp4',
    chapter: '02 · Introducing HAITED',
    caption: 'A complete 360° learning ecosystem for innovation, technology, education and development.'
  }
];

const IntroVideoShowcase = () => {
  const videoRef = useRef(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [needsAudioUnlock, setNeedsAudioUnlock] = useState(false);

  const currentVideo = PLAYLIST[currentIndex];

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.load();
    // Try unmuted autoplay first; if blocked by browser policy, play muted and prompt to enable audio
    video.muted = isMuted;
    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          setIsPlaying(true);
          if (!video.muted) {
            setNeedsAudioUnlock(false);
          }
        })
        .catch(() => {
          video.muted = true;
          setIsMuted(true);
          setNeedsAudioUnlock(true);
          video
            .play()
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));
        });
    }
  }, [currentIndex]);

  const handleEnded = () => {
    setCurrentIndex((prev) => (prev + 1) % PLAYLIST.length);
  };

  const handleEnableAudio = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = false;
    setIsMuted(false);
    setNeedsAudioUnlock(false);
    video.play().then(() => setIsPlaying(true)).catch(() => {});
  };

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !isMuted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted) {
      setNeedsAudioUnlock(false);
      if (video.paused) {
        video.play().then(() => setIsPlaying(true)).catch(() => {});
      }
    }
  };

  const handleReplayAll = () => {
    const video = videoRef.current;
    setCurrentIndex(0);
    if (video) {
      video.currentTime = 0;
      video.muted = false;
      setIsMuted(false);
      setNeedsAudioUnlock(false);
      video.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  return (
    <section
      id="story"
      style={{
        padding: '70px 24px',
        background: 'linear-gradient(180deg, #070d1e 0%, #0a142e 50%, #070d1e 100%)',
        position: 'relative'
      }}
    >
      <div style={{ maxWidth: '1080px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 16px',
              borderRadius: '9999px',
              background: 'rgba(56, 189, 248, 0.12)',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              color: '#38bdf8',
              fontSize: '0.78rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginBottom: '12px'
            }}
          >
            <Sparkles size={14} /> Official Vision Film
          </span>
          <h2
            style={{
              fontSize: 'clamp(1.7rem, 3.2vw, 2.5rem)',
              fontWeight: 800,
              color: '#ffffff',
              margin: '0 0 8px 0',
              letterSpacing: '-0.02em'
            }}
          >
            From Textbooks to Infinite Possibilities
          </h2>
          <p style={{ color: '#94a3b8', fontSize: '0.98rem', margin: 0 }}>
            {currentVideo.caption}
          </p>
        </div>

        {/* Video Frame */}
        <div
          style={{
            position: 'relative',
            borderRadius: '22px',
            overflow: 'hidden',
            border: '1px solid rgba(59, 130, 246, 0.4)',
            boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.8), 0 0 40px rgba(37, 99, 235, 0.2)',
            background: '#020617',
            aspectRatio: '16 / 9'
          }}
        >
          <video
            ref={videoRef}
            src={currentVideo.src}
            autoPlay
            playsInline
            muted={isMuted}
            onEnded={handleEnded}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onClick={togglePlay}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
              cursor: 'pointer'
            }}
          />

          {/* Chapter pill (top-left) */}
          <div
            style={{
              position: 'absolute',
              top: '16px',
              left: '16px',
              background: 'rgba(7, 13, 30, 0.78)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.16)',
              color: '#f8fafc',
              padding: '6px 14px',
              borderRadius: '9999px',
              fontSize: '0.78rem',
              fontWeight: 700,
              letterSpacing: '0.03em'
            }}
          >
            {currentVideo.chapter}
          </div>

          {/* Floating "Enable Audio" button if browser blocked unmuted autoplay */}
          {needsAudioUnlock && (
            <button
              type="button"
              onClick={handleEnableAudio}
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '10px',
                padding: '14px 26px',
                borderRadius: '9999px',
                background: 'linear-gradient(135deg, #2563eb 0%, #38bdf8 100%)',
                color: '#ffffff',
                fontSize: '0.96rem',
                fontWeight: 700,
                border: '1px solid rgba(255, 255, 255, 0.3)',
                boxShadow: '0 12px 30px rgba(37, 99, 235, 0.6)',
                cursor: 'pointer',
                zIndex: 4
              }}
            >
              <Volume2 size={20} /> Tap for Sound
            </button>
          )}

          {/* Bottom Controls Bar */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              padding: '14px 18px',
              background: 'linear-gradient(180deg, transparent 0%, rgba(2, 6, 23, 0.88) 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {PLAYLIST.map((item) => {
                const active = item.id === currentIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrentIndex(item.id)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '9999px',
                      border: active
                        ? '1px solid rgba(56, 189, 248, 0.8)'
                        : '1px solid rgba(255, 255, 255, 0.18)',
                      background: active
                        ? 'rgba(56, 189, 248, 0.25)'
                        : 'rgba(15, 23, 42, 0.65)',
                      color: active ? '#e0f2fe' : '#cbd5e1',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    {item.chapter}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause video' : 'Play video'}
                style={controlBtnStyle}
              >
                {isPlaying ? <Pause size={16} /> : <Play size={16} />}
              </button>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                style={controlBtnStyle}
              >
                {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </button>
              <button
                type="button"
                onClick={handleReplayAll}
                aria-label="Replay from start"
                style={controlBtnStyle}
              >
                <RotateCcw size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const controlBtnStyle = {
  width: '36px',
  height: '36px',
  borderRadius: '50%',
  border: '1px solid rgba(255, 255, 255, 0.22)',
  background: 'rgba(15, 23, 42, 0.78)',
  color: '#f8fafc',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer'
};

export default IntroVideoShowcase;
