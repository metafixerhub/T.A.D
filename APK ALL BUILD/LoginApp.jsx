import React, { useState } from 'react';
import './login.css';

export default function LoginApp({ onBack }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  const handleLogin = (e) => {
    e.preventDefault();
    if (!email || !password) {
      alert("Please enter both email and password.");
      return;
    }
    alert(`Successfully logged in with ${email}!`);
  };

  return (
    <div className="mobile-container">
      <div className="status-bar">
        <span>9:41</span>
        <div className="status-icons">
          <span>📶</span>
          <span>🔋</span>
        </div>
      </div>

      <div className="content-screen login-screen">
        <button className="back-btn" onClick={onBack} title="Back to Welcome">
          ←
        </button>

        <div className="login-header">
          <div className="logo-badge">🔐</div>
          <h2>Welcome Back!</h2>
          <p>Sign in to continue exploring your account</p>
        </div>

        <form className="login-form" onSubmit={handleLogin}>
          <div className="input-group">
            <label>Email Address</label>
            <div className="input-field-wrapper">
              <span className="input-icon">✉️</span>
              <input 
                type="email" 
                placeholder="name@example.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="input-group">
            <label>Password</label>
            <div className="input-field-wrapper">
              <span className="input-icon">🔒</span>
              <input 
                type="password" 
                placeholder="••••••••" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-options">
            <label className="remember-me">
              <input 
                type="checkbox" 
                checked={rememberMe} 
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>Remember me</span>
            </label>
            <a href="#forgot" onClick={(e) => { e.preventDefault(); alert("Password reset link sent!"); }} className="forgot-link">
              Forgot Password?
            </a>
          </div>

          <button type="submit" className="primary-btn login-submit-btn">
            Sign In
          </button>

          <div className="signup-prompt">
            Don't have an account? <a href="#signup" onClick={(e) => { e.preventDefault(); alert("Redirecting to Sign Up..."); }}>Sign Up</a>
          </div>
        </form>
      </div>
    </div>
  );
}
