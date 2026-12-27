import React, { useState } from 'react';
import './welcome.css';
import LoginApp from './LoginApp';

export default function WelcomeApp() {
  const [step, setStep] = useState(0);
  const [showLogin, setShowLogin] = useState(false);

  const handleNext = () => {
    setStep(prev => prev + 1);
  };

  const handleGetStarted = () => {
    setShowLogin(true);
  };

  if (showLogin) {
    return <LoginApp onBack={() => setShowLogin(false)} />;
  }

  return (
    <div className="mobile-container">
      <div className="status-bar">
        <span>9:41</span>
        <div className="status-icons">
          <span>📶</span>
          <span>🔋</span>
        </div>
      </div>

      <div className="content-screen">
        {step === 0 && (
          <div className="screen welcome-screen animate-fade">
            <div className="illustration-container">
              <div className="circle-bg">
                <div className="shield-icon">🛡️</div>
              </div>
            </div>
            <h1 className="title">Discover Your Ultimate Experience</h1>
            <p className="subtitle">Explore modern purple & white sleek mobile prototypes designed for perfection.</p>
            
            <div className="dots">
              <span className="dot active"></span>
              <span className="dot"></span>
              <span className="dot"></span>
            </div>

            <button className="primary-btn" onClick={handleNext}>
              Next ➔
            </button>
          </div>
        )}

        {step === 1 && (
          <div className="screen features-screen animate-fade">
            <div className="illustration-container">
              <div className="circle-bg secondary">
                <div className="shield-icon">⚡</div>
              </div>
            </div>
            <h1 className="title">Lightning Fast & Secure</h1>
            <p className="subtitle">Enjoy seamless performance with top-tier security standards built specifically for mobile.</p>
            
            <div className="dots">
              <span className="dot"></span>
              <span className="dot active"></span>
              <span className="dot"></span>
            </div>

            <button className="primary-btn" onClick={handleNext}>
              Continue ➔
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="screen final-screen animate-fade">
            <div className="illustration-container">
              <div className="circle-bg accent">
                <div className="shield-icon">🚀</div>
              </div>
            </div>
            <h1 className="title">Ready to Get Started?</h1>
            <p className="subtitle">Jump right in and experience the future of mobile UI design today.</p>
            
            <div className="dots">
              <span className="dot"></span>
              <span className="dot"></span>
              <span className="dot active"></span>
            </div>

            <button className="primary-btn get-started-btn" onClick={handleGetStarted}>
              Get Started ➔
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
