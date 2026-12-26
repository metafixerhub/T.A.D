import React, { useState, useEffect, useRef } from 'react';
import { MessageCircle, X, Send, Bot, User, Sparkles, Code, Trash2, Mic, MicOff } from 'lucide-react';

const API_URL = import.meta.env.VITE_BACKEND_URL || (window.location.hostname === 'localhost' ? 'http://localhost:5000/api' : 'https://t-a-d.onrender.com/api');

const HalloG = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('hallog_messages')) || [{
        role: 'assistant',
        content: "Hi! I'm Hello G, your HAITED AI teaching assistant. How can I help you understand code and learn today?"
      }];
    } catch {
      return [{
        role: 'assistant',
        content: "Hi! I'm Hello G, your HAITED AI teaching assistant. How can I help you understand code and learn today?"
      }];
    }
  });

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const recognitionRef = useRef(null);

  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    window.addEventListener('open-hellog', handleOpen);
    return () => window.removeEventListener('open-hellog', handleOpen);

    // Initialize Speech Recognition for English voice-to-text
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      setVoiceSupported(true);
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US'; // English language support
      recognition.onstart = () => setIsRecording(true);
      recognition.onend = () => setIsRecording(false);
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        // Automatically send transcribed text to AI
        handleSend(transcript);
      };
      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsRecording(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          alert('Microphone access denied. Please allow microphone access to use voice recording.');
        }
      };
      recognitionRef.current = recognition;
    }
  }, []);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    localStorage.setItem('hallog_messages', JSON.stringify(messages));
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const handleSend = async (text) => {
    if (!text.trim()) return;
    
    const newMessages = [...messages, { role: 'user', content: text }];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch(`${API_URL}/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages.map(m => ({ role: m.role, content: m.content }))
        })
      });
      
      if (!response.ok) throw new Error('API Error');
      const data = await response.json();
      
      setMessages([...newMessages, { role: 'assistant', content: data.message }]);
    } catch (err) {
      console.error(err);
      setMessages([...newMessages, { role: 'assistant', content: "**Error:** I'm having trouble connecting to my servers right now. Please try again later." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleRecord = async () => {
    if (!voiceSupported) {
      alert('Voice recording is not supported in this browser. Please use Chrome, Edge, or Safari.');
      return;
    }
    const recognition = recognitionRef.current;
    if (!recognition) return;

    if (isRecording) {
      recognition.stop();
      setIsRecording(false);
    } else {
      try {
        setInput('');
        recognition.start();
      } catch (err) {
        console.error('Failed to start recording:', err);
        setIsRecording(false);
        alert('Unable to start voice recording. Please try again.');
      }
    }
  };

  const clearChat = () => {
    if(window.confirm('Clear conversation history?')) {
      setMessages([{
        role: 'assistant',
        content: "Hi! I'm Hello G, your HAITED AI teaching assistant. How can I help you understand code and learn today?"
      }]);
    }
  };

  const quickReplies = [
    "Explain this code to me",
    "Help me debug",
    "What should I learn next?",
    "Quiz me on HTML"
  ];

  const formatText = (text) => {
    // Basic formatting for code blocks and bold text since we don't have react-markdown installed.
    const parts = text.split('```');
    return parts.map((part, index) => {
      if (index % 2 !== 0) {
        return (
          <div key={index} style={{ background: '#0f172a', padding: '10px', borderRadius: '6px', margin: '8px 0', overflowX: 'auto', fontFamily: 'monospace', fontSize: '0.85rem', color: '#38bdf8', border: '1px solid rgba(255,255,255,0.1)' }}>
            <pre style={{ margin: 0 }}><code>{part.replace(/^[\w-]+\n/, '')}</code></pre>
          </div>
        );
      }
      
      return <span key={index}>{part.split('**').map((boldPart, i) => i % 2 !== 0 ? <strong key={i} style={{ color: '#fff' }}>{boldPart}</strong> : boldPart)}</span>;
    });
  };

  if (!isOpen) {
    return (
      <button 
        id="hellog-floating-toggle"
        aria-label="Open Hello G AI Assistant"
        onClick={() => setIsOpen(true)}
        style={{
          position: 'fixed', bottom: '30px', right: '30px', width: '70px', height: '70px',
          borderRadius: '50%', background: 'transparent',
          border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
          cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 9999, transition: 'transform 0.3s', padding: 0, overflow: 'hidden'
        }}
        onMouseOver={e => e.currentTarget.style.transform = 'scale(1.1)'}
        onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
      >
        <img src="/CHATBOT.LOGO.png" alt="Hallo G" style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </button>
    );
  }

  return (
    <div style={{
      position: 'fixed', bottom: '30px', right: '30px', width: '380px', height: '600px', maxHeight: '85vh',
      background: 'rgba(30, 41, 59, 0.75)', backdropFilter: 'blur(20px)', borderRadius: '20px', display: 'flex', flexDirection: 'column',
      boxShadow: '0 15px 50px rgba(0,0,0,0.5)', zIndex: 9999, overflow: 'hidden',
      border: '1px solid rgba(255,255,255,0.1)'
    }}>
      {/* Header */}
      <div style={{ background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.6), rgba(124, 58, 237, 0.6))', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '15px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'white' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ background: 'rgba(255,255,255,0.2)', padding: '6px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <img src="/CHATBOT.LOGO.png" alt="Hallo G" style={{width: 24, height: 24, objectFit: 'contain'}} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 'bold' }}>Chat with Hallo G</h3>
            <span style={{ fontSize: '0.75rem', color: '#cbd5e1' }}>Online • AI Teaching Assistant</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={clearChat} style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.7)', cursor: 'pointer' }}><Trash2 size={18} /></button>
          <button onClick={() => setIsOpen(false)} style={{ background: 'transparent', border: 'none', color: 'white', cursor: 'pointer' }}><X size={20} /></button>
        </div>
      </div>

      {/* Messages Area */}
      <div style={{ flex: 1, padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '15px' }}>
        {messages.map((msg, i) => (
          <div key={i} style={{ display: 'flex', gap: '10px', alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '85%' }}>
            {msg.role === 'assistant' && (
              <div style={{ width: '30px', height: '30px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', flexShrink: 0 }}>
                <img src="/CHATBOT.LOGO.png" alt="Hallo G" style={{width: 18, height: 18, objectFit: 'contain'}} />
              </div>
            )}
            <div style={{
              background: msg.role === 'user' ? '#3b82f6' : 'rgba(255,255,255,0.05)',
              color: msg.role === 'user' ? 'white' : '#e2e8f0',
              padding: '12px 16px', borderRadius: '16px',
              borderBottomRightRadius: msg.role === 'user' ? '4px' : '16px',
              borderBottomLeftRadius: msg.role === 'assistant' ? '4px' : '16px',
              fontSize: '0.9rem', lineHeight: '1.5', wordBreak: 'break-word', whiteSpace: 'pre-wrap'
            }}>
              {formatText(msg.content)}
            </div>
            {msg.role === 'user' && (
              <div style={{ width: '30px', height: '30px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', flexShrink: 0 }}>
                <User size={16} />
              </div>
            )}
          </div>
        ))}
        {isLoading && (
          <div style={{ display: 'flex', gap: '10px', alignSelf: 'flex-start', maxWidth: '85%' }}>
            <div style={{ width: '30px', height: '30px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', flexShrink: 0 }}>
              <img src="/CHATBOT.LOGO.png" alt="Hallo G" style={{width: 18, height: 18, objectFit: 'contain'}} />
            </div>
            <div style={{ background: 'rgba(255,255,255,0.05)', padding: '12px 16px', borderRadius: '16px', borderBottomLeftRadius: '4px', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <span className="dot-flashing" style={{ letterSpacing: '2px' }}>•••</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Replies (only show if no user messages yet or just 1 message) */}
      {messages.length < 3 && (
        <div style={{ padding: '0 20px 10px', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {quickReplies.map((reply, i) => (
            <button key={i} onClick={() => handleSend(reply)} style={{
              background: 'transparent', border: '1px solid #3b82f6', color: '#3b82f6',
              padding: '6px 12px', borderRadius: '20px', fontSize: '0.8rem', cursor: 'pointer',
              transition: 'background 0.2s'
            }} onMouseOver={e => e.currentTarget.style.background = 'rgba(59,130,246,0.1)'} onMouseOut={e => e.currentTarget.style.background = 'transparent'}>
              {reply}
            </button>
          ))}
        </div>
      )}

      {/* Input Area */}
      <div style={{ padding: '15px 20px', borderTop: '1px solid rgba(255,255,255,0.1)', background: 'transparent' }}>
        <form onSubmit={e => { e.preventDefault(); handleSend(input); }} style={{ display: 'flex', gap: '10px' }}>
          <input 
            type="text" 
            value={input} 
            onChange={e => setInput(e.target.value)}
            placeholder="Ask Hallo G anything..."
            disabled={isLoading}
            style={{
              flex: 1, background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)',
              padding: '12px 15px', borderRadius: '20px', color: 'white', outline: 'none'
            }}
          />
          <button type="submit" disabled={!input.trim() || isLoading} style={{
            background: input.trim() && !isLoading ? '#3b82f6' : 'rgba(255,255,255,0.1)',
            color: 'white', border: 'none', width: '42px', height: '42px', borderRadius: '50%',
            display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: input.trim() && !isLoading ? 'pointer' : 'not-allowed',
            transition: 'background 0.3s'
          }}>
            <Send size={18} style={{ marginLeft: '2px' }} />
          </button>
          {/* Voice Recording Button */}
          <button
            type="button"
            onClick={toggleRecord}
            disabled={!voiceSupported || isLoading}
            style={{
              background: isRecording ? '#ef4444' : 'rgba(255,255,255,0.1)',
              color: isRecording ? '#ffffff' : '#94a3b8',
              border: 'none', width: '42px', height: '42px', borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: (!voiceSupported || isLoading) ? 'not-allowed' : 'pointer',
              transition: 'all 0.3s ease', animation: isRecording ? 'pulse 1.5s infinite' : 'none'
            }}
            title={isRecording ? 'Recording... Click to stop' : voiceSupported ? 'Click to record voice (English)' : 'Voice not supported'}
          >
            {isRecording ? <MicOff size={18} style={{ color: '#ffffff' }} /> : <Mic size={18} style={{ color: isRecording ? '#ffffff' : '#94a3b8' }} />}
          </button>
          {isRecording && (
            <span style={{ color: '#ef4444', fontSize: '0.75rem', fontWeight: '600', marginLeft: '8px', animation: 'pulse 1.5s infinite' }}>
              Recording (English)
            </span>
          )}
        </form>
        <div style={{ textAlign: 'center', marginTop: '10px', fontSize: '0.65rem', color: '#64748b' }}>
          Powered by <strong>HAITED AI</strong>
        </div>
      </div>
    </div>
  );
};

export default HalloG;
