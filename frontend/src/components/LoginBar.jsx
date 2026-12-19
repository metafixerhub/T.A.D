import React, { useState, useEffect, useRef } from 'react';
import {
  Phone,
  Lock,
  Eye,
  EyeOff,
  X,
  User,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  RefreshCw
} from 'lucide-react';
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithEmailAndPassword
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, firestore } from '../firebaseConfig';
import { useNavigate } from 'react-router-dom';

const COUNTRY_CODES = [
  { code: '+91', label: 'IN +91' },
  { code: '+1', label: 'US +1' },
  { code: '+44', label: 'UK +44' },
  { code: '+971', label: 'AE +971' },
  { code: '+966', label: 'SA +966' },
  { code: '+880', label: 'BD +880' },
  { code: '+92', label: 'PK +92' },
  { code: '+977', label: 'NP +977' },
  { code: '+61', label: 'AU +61' },
  { code: '+65', label: 'SG +65' }
];

const getFriendlyAuthError = (err) => {
  const code = err?.code || '';
  switch (code) {
    case 'auth/invalid-phone-number':
      return 'Please enter a valid phone number.';
    case 'auth/missing-phone-number':
      return 'Please enter your phone number first.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/invalid-verification-code':
      return 'Incorrect OTP. Please check the 6-digit code and try again.';
    case 'auth/code-expired':
      return 'This OTP has expired. Please request a new one.';
    case 'auth/quota-exceeded':
      return 'SMS quota exceeded for now. Please try again later.';
    case 'auth/operation-not-allowed':
      return 'Phone sign-in is not enabled in Firebase Console.';
    case 'auth/captcha-check-failed':
    case 'auth/invalid-app-credential':
      return 'Verification failed. Ensure this domain is added to Authorized Domains in Firebase Console.';
    case 'auth/billing-not-enabled':
      return 'Firebase Phone Auth needs a billing plan (Blaze) or configured test phone numbers in Firebase Console.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection and try again.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password.';
    default:
      return err?.message || 'Authentication failed. Please try again.';
  }
};

const formatPhoneNumber = (rawInput, countryCode) => {
  const cleaned = rawInput.replace(/[\s\-()]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('+')) {
    return '+' + cleaned.slice(1).replace(/\D/g, '');
  }
  return `${countryCode}${cleaned.replace(/\D/g, '')}`;
};

const LoginBar = ({ isOpen, onClose }) => {
  const navigate = useNavigate();

  // Auth mode: 'phone' (default, no name/email needed) or 'email'
  const [authMode, setAuthMode] = useState('phone');

  // Phone OTP states
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneInput, setPhoneInput] = useState('');
  const [sentToPhone, setSentToPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState('phone'); // 'phone' | 'otp'
  const [confirmationResult, setConfirmationResult] = useState(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Email states (for existing email/password accounts)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Shared states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const recaptchaRef = useRef(null);
  const recaptchaContainerRef = useRef(null);

  const clearRecaptcha = () => {
    if (recaptchaRef.current) {
      try {
        recaptchaRef.current.clear();
      } catch {
        // Ignore cleanup errors if element was already detached
      }
      recaptchaRef.current = null;
    }
    if (recaptchaContainerRef.current) {
      recaptchaContainerRef.current.innerHTML = '';
    }
  };

  // Cleanup reCAPTCHA when modal closes or unmounts
  useEffect(() => {
    if (!isOpen) {
      clearRecaptcha();
      setError('');
      setInfo('');
      setLoading(false);
      setStep('phone');
      setOtp('');
      setConfirmationResult(null);
      setResendCooldown(0);
    }
    return () => {
      clearRecaptcha();
    };
  }, [isOpen]);

  // Resend OTP countdown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  if (!isOpen) return null;

  const initRecaptcha = () => {
    clearRecaptcha();
    if (!recaptchaContainerRef.current) {
      throw new Error('Verification container is not ready. Please try again.');
    }
    const verifier = new RecaptchaVerifier(auth, recaptchaContainerRef.current, {
      size: 'invisible',
      callback: () => {
        // reCAPTCHA solved automatically
      },
      'expired-callback': () => {
        clearRecaptcha();
        setError('Verification expired. Please tap Send OTP again.');
      }
    });
    recaptchaRef.current = verifier;
    return verifier;
  };

  const sendOtpToPhone = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setInfo('');

    const formatted = formatPhoneNumber(phoneInput, countryCode);
    if (!/^\+[1-9]\d{6,14}$/.test(formatted)) {
      setError('Please enter a valid phone number (e.g. 9876543210).');
      return;
    }

    setLoading(true);
    try {
      const verifier = initRecaptcha();
      const result = await signInWithPhoneNumber(auth, formatted, verifier);
      setConfirmationResult(result);
      setSentToPhone(formatted);
      setStep('otp');
      setOtp('');
      setResendCooldown(30);
      setInfo(`OTP sent to ${formatted}`);
    } catch (err) {
      console.error('Phone OTP send error:', err);
      clearRecaptcha();
      setError(getFriendlyAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    const code = otp.replace(/\D/g, '');
    if (code.length !== 6) {
      setError('Please enter the 6-digit OTP.');
      return;
    }
    if (!confirmationResult) {
      setError('Session expired. Please request a new OTP.');
      setStep('phone');
      return;
    }

    setLoading(true);
    try {
      const userCredential = await confirmationResult.confirm(code);
      const signedInUser = userCredential?.user;

      // Save/update basic phone record in Firestore without blocking login if rules deny
      if (signedInUser?.uid) {
        try {
          await setDoc(
            doc(firestore, 'users', signedInUser.uid),
            {
              phoneNumber: signedInUser.phoneNumber || sentToPhone,
              lastLogin: Date.now()
            },
            { merge: true }
          );
        } catch {
          // Non-fatal: user is already authenticated
        }
      }

      clearRecaptcha();
      onClose();
      navigate('/dashboard');
    } catch (err) {
      console.error('OTP verify error:', err);
      setError(getFriendlyAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setInfo('');
    try {
      await signInWithEmailAndPassword(auth, email, password);
      onClose();
      navigate('/dashboard');
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleChangePhone = () => {
    clearRecaptcha();
    setStep('phone');
    setOtp('');
    setConfirmationResult(null);
    setError('');
    setInfo('');
  };

  const switchMode = (mode) => {
    clearRecaptcha();
    setAuthMode(mode);
    setStep('phone');
    setOtp('');
    setConfirmationResult(null);
    setError('');
    setInfo('');
  };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.65)', zIndex: 999, display: 'flex', justifyContent: 'center', alignItems: 'center', backdropFilter: 'blur(10px)' }}>
      {/* Outer Glow */}
      <div style={{ position: 'absolute', width: '320px', height: '320px', background: 'radial-gradient(circle, rgba(59,130,246,0.45) 0%, transparent 70%)', filter: 'blur(45px)', zIndex: 0 }}></div>

      <div style={{ position: 'relative', zIndex: 1, maxWidth: '450px', width: '92%', margin: '20px', padding: '44px 36px', background: 'rgba(15, 23, 42, 0.92)', backdropFilter: 'blur(25px)', WebkitBackdropFilter: 'blur(25px)', border: '1px solid rgba(59,130,246,0.28)', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.65)', borderRadius: '24px', color: 'white', fontFamily: '"Inter", "Outfit", sans-serif' }}>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close login modal"
          style={{ position: 'absolute', top: '18px', right: '18px', background: 'rgba(255,255,255,0.08)', border: 'none', color: '#cbd5e1', cursor: 'pointer', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.2s' }}
          onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.18)'; }}
          onMouseOut={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; }}
        >
          <X size={20} />
        </button>

        {/* Hidden Firebase reCAPTCHA mount point */}
        <div id="recaptcha-container" ref={recaptchaContainerRef} />

        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
          <div style={{ width: '54px', height: '54px', borderRadius: '16px', background: 'linear-gradient(135deg, rgba(59,130,246,0.25), rgba(139,92,246,0.25))', border: '1px solid rgba(59,130,246,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {authMode === 'phone' ? (
              step === 'phone' ? <Phone size={26} color="#38bdf8" /> : <ShieldCheck size={26} color="#34d399" />
            ) : (
              <User size={26} color="#8b5cf6" />
            )}
          </div>
        </div>

        <h2 style={{ margin: 0, fontSize: '2rem', color: '#ffffff', fontWeight: 800, marginBottom: '8px', textAlign: 'center', letterSpacing: '-0.02em' }}>
          {authMode === 'phone'
            ? (step === 'phone' ? 'Login with Phone' : 'Verify OTP')
            : 'Email Sign In'}
        </h2>
        <p style={{ color: '#94a3b8', textAlign: 'center', margin: '0 0 28px 0', fontSize: '0.94rem', lineHeight: 1.5 }}>
          {authMode === 'phone'
            ? (step === 'phone'
                ? 'Enter your phone number to receive a one-time password.'
                : <>Enter the 6-digit code sent to <strong style={{ color: '#e2e8f0' }}>{sentToPhone}</strong></>)
            : 'Enter your email and password to access the portal.'}
        </p>

        {/* PHONE AUTH: STEP 1 (ENTER PHONE NUMBER) */}
        {authMode === 'phone' && step === 'phone' && (
          <form onSubmit={sendOtpToPhone} style={{ display: 'flex', flexDirection: 'column' }}>
            <label style={{ fontSize: '0.74rem', color: '#94a3b8', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.6px', fontWeight: 600 }}>
              Phone Number
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px' }}>
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                aria-label="Country code"
                style={{ background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(255,255,255,0.14)', borderRadius: '12px', padding: '14px 10px', color: '#f8fafc', fontSize: '0.95rem', fontWeight: 600, outline: 'none', cursor: 'pointer', flexShrink: 0 }}
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code} style={{ background: '#0f172a', color: '#f8fafc' }}>
                    {c.label}
                  </option>
                ))}
              </select>

              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                placeholder="98765 43210"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                autoFocus
                required
                style={{ flex: 1, minWidth: 0, background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(255,255,255,0.14)', borderRadius: '12px', padding: '14px 16px', fontSize: '1.08rem', color: '#ffffff', outline: 'none', letterSpacing: '0.5px' }}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{ background: loading ? 'rgba(59,130,246,0.5)' : 'linear-gradient(135deg, #2563eb 0%, #3b82f6 50%, #7c3aed 100%)', color: 'white', border: 'none', padding: '15px', borderRadius: '12px', fontSize: '1.05rem', fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', transition: 'transform 0.2s', boxShadow: '0 10px 22px rgba(37,99,235,0.4)', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}
              onMouseOver={(e) => { if (!loading) e.currentTarget.style.transform = 'translateY(-2px)'; }}
              onMouseOut={(e) => { e.currentTarget.style.transform = 'translateY(0)'; }}
            >
              {loading ? 'Sending OTP...' : <>Send OTP <ArrowRight size={18} /></>}
            </button>
          </form>
        )}

        {/* PHONE AUTH: STEP 2 (ENTER OTP) */}
        {authMode === 'phone' && step === 'otp' && (
          <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column' }}>
            <label style={{ fontSize: '0.74rem', color: '#94a3b8', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.6px', fontWeight: 600 }}>
              6-Digit OTP Code
            </label>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="• • • • • •"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              autoFocus
              required
              style={{ width: '100%', boxSizing: 'border-box', background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(56,189,248,0.4)', borderRadius: '12px', padding: '16px', fontSize: '1.5rem', fontWeight: 700, color: '#ffffff', textAlign: 'center', letterSpacing: '0.45em', outline: 'none', marginBottom: '20px' }}
            />

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              style={{ background: (loading || otp.length !== 6) ? 'rgba(16,185,129,0.45)' : 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: 'white', border: 'none', padding: '15px', borderRadius: '12px', fontSize: '1.05rem', fontWeight: 700, cursor: (loading || otp.length !== 6) ? 'not-allowed' : 'pointer', transition: 'transform 0.2s', boxShadow: '0 10px 22px rgba(16,185,129,0.35)', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}
            >
              {loading ? 'Verifying...' : <>Verify &amp; Log In <ArrowRight size={18} /></>}
            </button>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '18px', fontSize: '0.86rem' }}>
              <button
                type="button"
                onClick={handleChangePhone}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px', padding: 0, fontWeight: 600 }}
              >
                <ArrowLeft size={14} /> Change number
              </button>

              <button
                type="button"
                disabled={resendCooldown > 0 || loading}
                onClick={sendOtpToPhone}
                style={{ background: 'none', border: 'none', color: resendCooldown > 0 ? '#64748b' : '#38bdf8', cursor: resendCooldown > 0 || loading ? 'not-allowed' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px', padding: 0, fontWeight: 600 }}
              >
                <RefreshCw size={14} />
                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
              </button>
            </div>
          </form>
        )}

        {/* OPTIONAL EMAIL LOGIN FOR EXISTING ACCOUNTS */}
        {authMode === 'email' && (
          <form onSubmit={handleEmailLogin} style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '12px', padding: '12px 16px', marginBottom: '16px' }}>
              <User size={20} color="#8b5cf6" style={{ marginRight: '14px', flexShrink: 0 }} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '0.7rem', color: '#94a3b8', marginBottom: '2px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Email Address</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1rem', color: '#ffffff', width: '100%', boxShadow: 'none' }}
                  required
                />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '12px', padding: '12px 16px', marginBottom: '24px' }}>
              <Lock size={20} color="#3b82f6" style={{ marginRight: '14px', flexShrink: 0 }} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '0.7rem', color: '#94a3b8', marginBottom: '2px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Password</span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1rem', color: '#ffffff', width: '100%', boxShadow: 'none' }}
                  required
                />
              </div>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, marginLeft: '10px' }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{ background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)', color: 'white', border: 'none', padding: '15px', borderRadius: '12px', fontSize: '1.05rem', fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', boxShadow: '0 10px 20px rgba(99,102,241,0.4)', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}
            >
              {loading ? 'Authenticating...' : <>Sign in <ArrowRight size={18} /></>}
            </button>
          </form>
        )}

        {info && !error && (
          <div style={{ color: '#34d399', fontSize: '0.88rem', marginTop: '16px', textAlign: 'center', background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.28)', padding: '10px 12px', borderRadius: '10px' }}>
            {info}
          </div>
        )}

        {error && (
          <div style={{ color: '#fca5a5', fontSize: '0.88rem', marginTop: '16px', textAlign: 'center', background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.28)', padding: '10px 12px', borderRadius: '10px' }}>
            {error}
          </div>
        )}

        {/* Mode toggle */}
        <div style={{ marginTop: '24px', paddingTop: '18px', borderTop: '1px solid rgba(255,255,255,0.08)', textAlign: 'center' }}>
          <button
            type="button"
            onClick={() => switchMode(authMode === 'phone' ? 'email' : 'phone')}
            style={{ background: 'none', border: 'none', color: '#60a5fa', fontSize: '0.86rem', fontWeight: 600, cursor: 'pointer', padding: 0 }}
          >
            {authMode === 'phone' ? 'Use email & password instead' : '← Login with Phone OTP'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default LoginBar;
