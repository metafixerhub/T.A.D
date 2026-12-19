import React, { useState, useEffect, useRef } from 'react';
import { Lock, Eye, EyeOff, X, User, ArrowRight } from 'lucide-react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebaseConfig';
import { useNavigate } from 'react-router-dom';

const API_URL =
  import.meta.env.VITE_BACKEND_URL ||
  (window.location.hostname === 'localhost'
    ? 'http://localhost:5000/api'
    : 'https://t-a-d.onrender.com/api');

const RECAPTCHA_SITE_KEY =
  import.meta.env.VITE_RECAPTCHA_SITE_KEY ||
  '6Ldf40suAAAAANfCt7WSc4y5O9Ndb4HOnqia7Tpb';

let recaptchaScriptPromise = null;

const loadRecaptchaScript = () => {
  if (window.grecaptcha && typeof window.grecaptcha.render === 'function') {
    return Promise.resolve(window.grecaptcha);
  }
  if (recaptchaScriptPromise) {
    return recaptchaScriptPromise;
  }

  recaptchaScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-recaptcha="explicit"]');
    if (existing) {
      const checkReady = () => {
        if (window.grecaptcha && typeof window.grecaptcha.render === 'function') {
          resolve(window.grecaptcha);
        } else {
          setTimeout(checkReady, 100);
        }
      };
      checkReady();
      return;
    }

    window.__onRecaptchaLoadCallback = () => {
      if (window.grecaptcha && typeof window.grecaptcha.render === 'function') {
        resolve(window.grecaptcha);
      } else {
        reject(new Error('reCAPTCHA loaded without render API'));
      }
    };

    const script = document.createElement('script');
    script.src = 'https://www.google.com/recaptcha/api.js?onload=__onRecaptchaLoadCallback&render=explicit';
    script.async = true;
    script.defer = true;
    script.setAttribute('data-recaptcha', 'explicit');
    script.onerror = () => {
      recaptchaScriptPromise = null;
      reject(new Error('Failed to load Google reCAPTCHA script.'));
    };
    document.head.appendChild(script);
  });

  return recaptchaScriptPromise;
};

const LoginBar = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [captchaReady, setCaptchaReady] = useState(false);

  const captchaContainerRef = useRef(null);
  const widgetIdRef = useRef(null);
  const pendingCaptchaRef = useRef(null);

  const rejectPendingCaptcha = (message) => {
    if (pendingCaptchaRef.current) {
      pendingCaptchaRef.current.reject(new Error(message));
      pendingCaptchaRef.current = null;
    }
  };

  useEffect(() => {
    if (!isOpen) {
      rejectPendingCaptcha('Verification cancelled.');
      widgetIdRef.current = null;
      setCaptchaReady(false);
      setError('');
      setLoading(false);
      return;
    }

    let cancelled = false;

    loadRecaptchaScript()
      .then((grecaptcha) => {
        if (cancelled || !captchaContainerRef.current) return;

        grecaptcha.ready(() => {
          if (cancelled || !captchaContainerRef.current || widgetIdRef.current !== null) return;
          captchaContainerRef.current.innerHTML = '';
          widgetIdRef.current = grecaptcha.render(captchaContainerRef.current, {
            sitekey: RECAPTCHA_SITE_KEY,
            size: 'invisible',
            badge: 'inline',
            callback: (token) => {
              if (pendingCaptchaRef.current) {
                pendingCaptchaRef.current.resolve(token);
                pendingCaptchaRef.current = null;
              }
            },
            'expired-callback': () => {
              rejectPendingCaptcha('reCAPTCHA expired. Please click Sign in again.');
            },
            'error-callback': () => {
              rejectPendingCaptcha('reCAPTCHA failed to verify. Check your connection or ad blocker.');
            }
          });
          setCaptchaReady(true);
        });
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('reCAPTCHA load error:', err);
          setError('Could not load reCAPTCHA. Please refresh and try again.');
        }
      });

    return () => {
      cancelled = true;
      rejectPendingCaptcha('Verification cancelled.');
    };
  }, [isOpen]);

  const resetCaptcha = () => {
    if (window.grecaptcha && widgetIdRef.current !== null) {
      try {
        window.grecaptcha.reset(widgetIdRef.current);
      } catch {
        // Ignore reset errors if widget was unmounted
      }
    }
  };

  const executeInvisibleCaptcha = () => {
    return new Promise((resolve, reject) => {
      if (!window.grecaptcha || widgetIdRef.current === null) {
        reject(new Error('reCAPTCHA is still loading. Please try again in a moment.'));
        return;
      }
      pendingCaptchaRef.current = { resolve, reject };
      try {
        window.grecaptcha.reset(widgetIdRef.current);
        window.grecaptcha.execute(widgetIdRef.current);
      } catch (err) {
        pendingCaptchaRef.current = null;
        reject(err);
      }
    });
  };

  if (!isOpen) return null;

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // 1. Run invisible reCAPTCHA v2 to obtain token
      const token = await executeInvisibleCaptcha();

      // 2. Verify token on the backend
      const verifyRes = await fetch(`${API_URL}/verify-recaptcha`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token })
      });

      const verifyData = await verifyRes.json().catch(() => ({}));
      if (!verifyRes.ok || !verifyData.success) {
        resetCaptcha();
        setError(verifyData.error || 'reCAPTCHA verification failed. Please try again.');
        return;
      }

      // 3. Authenticate with Firebase Email/Password
      await signInWithEmailAndPassword(auth, email, password);
      onClose();
      navigate('/dashboard');
    } catch (err) {
      resetCaptcha();
      if (err?.code === 'auth/invalid-credential' || err?.code === 'auth/wrong-password' || err?.code === 'auth/user-not-found') {
        setError('Invalid email or password.');
      } else if (err?.code === 'auth/too-many-requests') {
        setError('Too many failed attempts. Please wait and try again.');
      } else if (err?.message?.includes('Failed to fetch')) {
        setError('Could not reach verification server. Please try again later.');
      } else if (err?.message && !err?.code) {
        setError(err.message);
      } else {
        setError('Invalid email or password. Check Firebase Config.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', zIndex: 999, display: 'flex', justifyContent: 'center', alignItems: 'center', backdropFilter: 'blur(10px)' }}>
      {/* Outer Glow */}
      <div style={{ position: 'absolute', width: '300px', height: '300px', background: 'radial-gradient(circle, rgba(139,92,246,0.5) 0%, transparent 70%)', filter: 'blur(40px)', zIndex: 0 }}></div>

      <div style={{ position: 'relative', zIndex: 1, maxWidth: '450px', width: '90%', margin: '20px', padding: '44px 36px', background: 'rgba(20, 20, 30, 0.85)', backdropFilter: 'blur(25px)', WebkitBackdropFilter: 'blur(25px)', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)', borderRadius: '24px', color: 'white', fontFamily: '"Outfit", sans-serif' }}>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close login modal"
          style={{ position: 'absolute', top: '20px', right: '20px', background: 'rgba(255,255,255,0.1)', border: 'none', color: '#cbd5e1', cursor: 'pointer', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.2s' }}
          onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.2)'; }}
          onMouseOut={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; }}
        >
          <X size={20} />
        </button>

        <h2 style={{ margin: 0, fontSize: '2.3rem', color: '#ffffff', fontWeight: 700, marginBottom: '10px', textAlign: 'center', textShadow: '0 2px 10px rgba(0,0,0,0.3)' }}>Welcome Back</h2>
        <p style={{ color: '#94a3b8', textAlign: 'center', marginBottom: '32px', fontSize: '0.98rem' }}>Enter your credentials to access the portal.</p>

        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', padding: '12px 16px', marginBottom: '18px', transition: 'border-color 0.2s' }}>
            <User size={22} color="#8b5cf6" style={{ marginRight: '15px' }} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '2px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Email Address</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.05rem', color: '#ffffff', width: '100%', boxShadow: 'none' }}
                required
              />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', padding: '12px 16px', marginBottom: '24px', transition: 'border-color 0.2s' }}>
            <Lock size={22} color="#3b82f6" style={{ marginRight: '15px' }} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '2px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Password</span>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.05rem', color: '#ffffff', width: '100%', boxShadow: 'none' }}
                required
              />
            </div>
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, marginLeft: '10px' }}
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>

          <button
            type="submit"
            disabled={loading || !captchaReady}
            style={{ background: (loading || !captchaReady) ? 'rgba(99,102,241,0.45)' : 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)', color: 'white', border: 'none', padding: '16px', borderRadius: '12px', fontSize: '1.1rem', fontWeight: 700, cursor: (loading || !captchaReady) ? 'not-allowed' : 'pointer', transition: 'transform 0.2s', boxShadow: '0 10px 20px rgba(99,102,241,0.35)', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}
            onMouseOver={(e) => { if (!loading && captchaReady) e.currentTarget.style.transform = 'translateY(-2px)'; }}
            onMouseOut={(e) => { e.currentTarget.style.transform = 'translateY(0)'; }}
          >
            {loading ? 'Verifying & Signing in...' : !captchaReady ? 'Loading security...' : <>Sign in <ArrowRight size={18} /></>}
          </button>

          {/* Inline Google reCAPTCHA v2 Invisible Badge */}
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '18px' }}>
            <div ref={captchaContainerRef} />
          </div>

          {error && <div style={{ color: '#f87171', fontSize: '0.9rem', marginTop: '14px', textAlign: 'center', background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.25)', padding: '10px', borderRadius: '8px' }}>{error}</div>}
        </form>
      </div>
    </div>
  );
};

export default LoginBar;
