import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import LoginBar from './components/LoginBar';
import Footer from './components/Footer';
import Certificate from './components/Certificate';
import LiveSession from './components/LiveSession';
import AFP from './components/AFP';
import Leaderboard from './components/Leaderboard';
import Dashboard from './components/Dashboard';
import Project from './components/Project';
import AdminPanel from './components/AdminPanel';
import StoryCorner from './components/StoryCorner';
import HalloG from './components/HalloG';
import Recordings from './components/Recordings';
import DashboardHome from './components/DashboardHome';
import PublicQuiz from './components/PublicQuiz';
import NotesUpload from './components/NotesUpload';
import NotesAdmin from './components/NotesAdmin';
import CertificateVerificationAdmin from './components/CertificateVerificationAdmin';
import PublicCertificateVerify from './components/PublicCertificateVerify';
import PreExamPortal from './components/PreExamPortal';
import PreExamAdmin from './components/PreExamAdmin';
import ChristmasDecorations from './components/ChristmasDecorations';

function AppContent() {
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const location = useLocation();
  const isPasskeyRoute = location.pathname.startsWith('/admin/passkey');
  const isDashboard = location.pathname.startsWith('/dashboard') || isPasskeyRoute;

  return (
    <>
      <ChristmasDecorations />
      {isDashboard ? (
        <>
          <Routes>
            <Route path="/dashboard" element={<Dashboard />}>
              <Route index element={<DashboardHome />} />
              <Route path="admin" element={<AdminPanel />} />
              <Route path="story-corner" element={<StoryCorner />} />
              <Route path="live" element={<LiveSession />} />
              <Route path="afp" element={<AFP />} />
              <Route path="afp/:id" element={<AFP />} />
              <Route path="afp/:id/:mode" element={<AFP />} />
              <Route path="leaderboard" element={<Leaderboard />} />
              <Route path="project" element={<Project />} />
              <Route path="certificate" element={<Certificate />} />
              <Route path="certificate-verification" element={<CertificateVerificationAdmin />} />
              <Route path="recordings" element={<Recordings />} />
            </Route>
            {/* Direct Admin Passkey Route (No Password, No Login Required) */}
            <Route path="/admin/passkey" element={<Dashboard isPasskey={true} />}>
              <Route index element={<AdminPanel isPasskey={true} />} />
              <Route path="certificate-verification" element={<CertificateVerificationAdmin />} />
            </Route>
          </Routes>
          <LoginBar isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
        </>
      ) : location.pathname.startsWith('/national/participation/know-our-india') ? (
        <Routes>
          <Route path="/national/participation/know-our-india/quiz/online" element={<PublicQuiz />} />
        </Routes>
      ) : location.pathname.startsWith('/test') ? (
        <Routes>
          <Route path="/test/001-haited/-Pre-exams-recommended-by-the-center/14-nov-26/admin" element={<PreExamAdmin />} />
          <Route path="/test/001-haited/-pre-exams-recommended-by-the-center/14-nov-26/admin" element={<PreExamAdmin />} />
          <Route path="/test/14-nov-26/admin" element={<PreExamAdmin />} />
          <Route path="/test/admin" element={<PreExamAdmin />} />
          <Route path="/test/001-haited/-Pre-exams-recommended-by-the-center/14-nov-26" element={<PreExamPortal />} />
          <Route path="/test/001-haited/-pre-exams-recommended-by-the-center/14-nov-26" element={<PreExamPortal />} />
          <Route path="/test/14-nov-26" element={<PreExamPortal />} />
          <Route path="/test" element={<PreExamPortal />} />
          <Route path="/test/*" element={<PreExamPortal />} />
        </Routes>
      ) : location.pathname.startsWith('/notes') ? (
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: '#0b1329', color: '#f8fafc' }}>
          <Navbar onLoginClick={() => setIsLoginOpen(true)} />
          <main className="content-wrapper" style={{ flexGrow: 1, padding: '20px 0' }}>
            <Routes>
              <Route path="/notes" element={<NotesUpload />} />
              <Route path="/notes/admin" element={<NotesAdmin />} />
            </Routes>
          </main>
          <Footer />
          <LoginBar isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: '#070d1e' }}>
          <Navbar onLoginClick={() => setIsLoginOpen(true)} />
          <main className="content-wrapper" style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
            <Routes>
              <Route path="/" element={<HeroSection onLoginClick={() => setIsLoginOpen(true)} />} />
              <Route path="/verify-certificate" element={<PublicCertificateVerify />} />
            </Routes>
          </main>
          <Footer />
          <LoginBar isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
        </div>
      )}
      
      {/* Global AI Chatbot */}
      {!location.pathname.startsWith('/national/participation/know-our-india') && !location.pathname.startsWith('/test') && <HalloG />}
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
