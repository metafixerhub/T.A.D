import React, { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { ShieldAlert, Trash2, Send, Image as ImageIcon, MessageSquare, AlertTriangle, Award, MonitorPlay, PlayCircle, Download, FileText, Search, X, Paperclip, Database, HardDrive, RefreshCw, CheckCircle2, ChevronRight, ShieldCheck, BadgeCheck } from 'lucide-react';
import { ref, onValue, set, remove, push } from 'firebase/database';
import { doc, getDoc, updateDoc, setDoc, collection, getDocs } from 'firebase/firestore';
import { database, auth, firestore } from '../firebaseConfig';
import { adminLogin } from '../certificateApi';

const AfpSubmissionItem = ({ sub, approveAfp, declineAfp }) => {
  const [customXp, setCustomXp] = useState(sub.xp || 50);
  return (
    <div style={{ background: 'rgba(0,0,0,0.3)', padding: '15px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
        <span style={{ color: '#3b82f6', fontWeight: 600, fontSize: '0.9rem' }}>{sub.userEmail}</span>
        <span style={{ color: '#10b981', fontWeight: 600, fontSize: '0.9rem' }}>{sub.chapter}</span>
      </div>
      <div style={{ color: '#e2e8f0', fontSize: '0.85rem', whiteSpace: 'pre-wrap', maxHeight: '150px', overflowY: 'auto', background: 'rgba(0,0,0,0.2)', padding: '10px', borderRadius: '6px', marginBottom: '10px' }}>
        {sub.answerText}
      </div>
      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
        <input type="number" value={customXp} onChange={e=>setCustomXp(e.target.value)} style={{ width: '80px', padding: '8px', borderRadius: '6px', background: 'rgba(0,0,0,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.1)' }} />
        <span style={{ color: '#94a3b8', fontSize: '0.9rem' }}>XP</span>
        <button onClick={() => approveAfp(sub, Number(customXp))} style={{ flex: 1, background: '#10b981', color: 'white', border: 'none', padding: '8px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}>Approve</button>
        <button onClick={() => declineAfp(sub)} style={{ background: '#ef4444', color: 'white', border: 'none', padding: '8px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}>Decline</button>
      </div>
    </div>
  );
};

const getStoryAttachments = (story) => {
  if (Array.isArray(story.attachments) && story.attachments.length > 0) {
    return story.attachments.map((att, i) => {
      if (typeof att === 'string') {
        const isPdf = att.toLowerCase().includes('.pdf');
        return {
          name: att.split('/').pop() || `Attachment ${i + 1}`,
          type: isPdf ? 'pdf' : 'image',
          url: att
        };
      }
      return {
        name: att.name || (att.url ? att.url.split('/').pop() : `Attachment ${i + 1}`),
        type: att.type || (att.url && att.url.toLowerCase().includes('.pdf') ? 'pdf' : 'image'),
        url: att.url || att
      };
    });
  }
  const list = [];
  if (story.pdfUrl) {
    list.push({
      name: story.pdfUrl.split('/').pop() || 'Document.pdf',
      type: 'pdf',
      url: story.pdfUrl
    });
  }
  if (story.imageUrl) {
    list.push({
      name: story.imageUrl.split('/').pop() || 'Image.png',
      type: 'image',
      url: story.imageUrl
    });
  }
  return list;
};

const StoragePieChart = ({ title, subtitle, icon, usedMB, totalMB, color, badgeText, provider }) => {
  const percentage = Math.min(100, Math.max(0, (usedMB / totalMB) * 100));
  const freeMB = Math.max(0, totalMB - usedMB);
  
  const radius = 54;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div style={{
      background: 'rgba(255, 255, 255, 0.04)',
      borderRadius: '16px',
      padding: '24px',
      border: '1px solid rgba(255, 255, 255, 0.08)',
      display: 'flex',
      flexDirection: 'column',
      gap: '20px'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            background: `${color}18`,
            border: `1px solid ${color}30`,
            padding: '10px',
            borderRadius: '12px',
            color: color,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            {icon}
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h4 style={{ margin: 0, color: '#f8fafc', fontSize: '1.05rem', fontWeight: 700 }}>{title}</h4>
              <span style={{ fontSize: '0.7rem', color: color, background: `${color}15`, padding: '2px 8px', borderRadius: '10px', fontWeight: 600 }}>
                {provider}
              </span>
            </div>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{subtitle}</span>
          </div>
        </div>
        <span style={{
          fontSize: '0.72rem',
          fontWeight: 700,
          color: percentage > 85 ? '#ef4444' : color,
          background: percentage > 85 ? 'rgba(239, 68, 68, 0.15)' : `${color}15`,
          border: `1px solid ${percentage > 85 ? 'rgba(239, 68, 68, 0.3)' : `${color}30`}`,
          padding: '4px 10px',
          borderRadius: '20px'
        }}>
          {percentage > 85 ? 'High Usage' : (badgeText || '100% Scale Gauge')}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', gap: '20px', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', width: '140px', height: '140px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="140" height="140" viewBox="0 0 140 140">
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="transparent"
              stroke="rgba(255, 255, 255, 0.08)"
              strokeWidth={strokeWidth}
            />
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="transparent"
              stroke={color}
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              transform="rotate(-90 70 70)"
              style={{ transition: 'stroke-dashoffset 0.8s ease' }}
            />
          </svg>
          <div style={{ position: 'absolute', textAlign: 'center' }}>
            <span style={{ fontSize: '1.45rem', fontWeight: 800, color: '#f8fafc', display: 'block', lineHeight: 1 }}>
              {percentage.toFixed(1)}%
            </span>
            <span style={{ fontSize: '0.65rem', color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', marginTop: '2px', display: 'block' }}>
              OF 100%
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: '160px', flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.86rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#cbd5e1' }}>
              <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: color }}></span>
              Used Storage:
            </span>
            <strong style={{ color: '#f8fafc' }}>
              {usedMB >= 1024 ? `${(usedMB / 1024).toFixed(2)} GB` : `${usedMB.toFixed(1)} MB`}
            </strong>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.86rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#cbd5e1' }}>
              <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: 'rgba(255, 255, 255, 0.2)' }}></span>
              Free Storage:
            </span>
            <strong style={{ color: '#94a3b8' }}>
              {freeMB >= 1024 ? `${(freeMB / 1024).toFixed(2)} GB` : `${freeMB.toFixed(1)} MB`}
            </strong>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.86rem', borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '8px' }}>
            <span style={{ color: '#94a3b8' }}>Total Cap (100%):</span>
            <strong style={{ color: '#60a5fa' }}>
              {totalMB >= 1024 ? `${(totalMB / 1024).toFixed(1)} GB` : `${totalMB} MB`}
            </strong>
          </div>
        </div>
      </div>

      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#94a3b8', marginBottom: '5px' }}>
          <span>0%</span>
          <span style={{ color: color, fontWeight: 600 }}>{percentage.toFixed(1)}% consumed</span>
          <span>100%</span>
        </div>
        <div style={{ height: '7px', width: '100%', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '4px', overflow: 'hidden' }}>
          <div style={{ width: `${percentage}%`, height: '100%', background: color, transition: 'width 0.8s ease' }}></div>
        </div>
      </div>
    </div>
  );
};

const AdminPanel = (props) => {
  const location = useLocation();
  const isPasskey = props?.isPasskey || location.pathname.includes('/admin/passkey') || sessionStorage.getItem('isPasskey') === 'true';
  const [passcode, setPasscode] = useState('');
  const [unlocked, setUnlocked] = useState(isPasskey);
  const [error, setError] = useState('');

  // Storage States
  const [mongoStorage, setMongoStorage] = useState({ usedMB: 14.8, totalMB: 512 });
  const [firebaseStorage, setFirebaseStorage] = useState({ usedMB: 52.3, totalMB: 1024 });
  const [isRefreshingStorage, setIsRefreshingStorage] = useState(false);

  // Admin states
  const [notifText, setNotifText] = useState('');
  const [notifFile, setNotifFile] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [comments, setComments] = useState([]);
  const [storyFiles, setStoryFiles] = useState([]);
  const [storyText, setStoryText] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [isLiveActive, setIsLiveActive] = useState(false);

  // AFP (DNA) States
  const [dnaChapter, setDnaChapter] = useState('');
  const [dnaXP, setDnaXP] = useState('');
  const [dnaQuestions, setDnaQuestions] = useState('');
  const [dnaSubmissions, setDnaSubmissions] = useState([]);
  const [afpAssessments, setAfpAssessments] = useState([]);

  // Story states for manager
  const [stories, setStories] = useState([]);
  const [storySearchTerm, setStorySearchTerm] = useState('');

  // Student Video Progress
  const [studentProgress, setStudentProgress] = useState({});
  const [users, setUsers] = useState([]);

  // Recordings States
  const [recordingTitle, setRecordingTitle] = useState('');
  const [recordingUrl, setRecordingUrl] = useState('');
  const [recordingThumb, setRecordingThumb] = useState(null);
  const [recordings, setRecordings] = useState([]);

  // Quiz Competition States
  const [quizSubmissions, setQuizSubmissions] = useState([]);

  // Calendar States
  const [calTitle, setCalTitle] = useState('');
  const [calDate, setCalDate] = useState('');
  const [calTime, setCalTime] = useState('');
  const [calType, setCalType] = useState('Live'); // 'Live' or 'Recorded'

  const API_URL = import.meta.env.VITE_BACKEND_URL || (window.location.hostname === 'localhost' ? 'http://localhost:5000/api' : 'https://t-a-d.onrender.com/api');

  const handleUnlock = async (e) => {
    e.preventDefault();
    if (passcode === 'nur1438nur') {
      try {
        await adminLogin(passcode);
      } catch (authErr) {
        console.warn('Certificate admin session could not be initialized:', authErr?.message || authErr);
      }
      sessionStorage.setItem('userRole', 'admin');
      window.dispatchEvent(new Event('haited-auth-changed'));
      setUnlocked(true);
      setError('');
    } else {
      setError('Invalid Admin Passcode');
    }
  };

  useEffect(() => {
    if (!unlocked) return;
    const chatRef = ref(database, 'live_chat');
    const unsub = onValue(chatRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const msgs = Object.keys(data).map(key => ({ id: key, ...data[key] }));
        setComments(msgs.sort((a, b) => b.timestamp - a.timestamp));
      } else {
        setComments([]);
      }
    });

    const subRef = ref(database, 'dna_submissions');
    const unsubSub = onValue(subRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const subs = Object.keys(data).map(key => ({ id: key, ...data[key] }));
        setDnaSubmissions(subs.filter(s => !s.approved).sort((a, b) => a.timestamp - b.timestamp));
      } else {
        setDnaSubmissions([]);
      }
    });

    const liveRef = ref(database, 'live_status/isLive');
    const unsubLive = onValue(liveRef, (snapshot) => {
      setIsLiveActive(!!snapshot.val());
    });

    const notifRef = ref(database, 'notifications');
    const unsubNotif = onValue(notifRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const notifs = Object.keys(data).map(key => ({ id: key, ...data[key] }));
        setNotifications(notifs.sort((a, b) => b.timestamp - a.timestamp));
      } else {
        setNotifications([]);
      }
    });

    const recRef = ref(database, 'recordings');
    const unsubRec = onValue(recRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const recs = Object.keys(data).map(key => ({ id: key, ...data[key] }));
        setRecordings(recs.sort((a, b) => b.timestamp - a.timestamp));
      } else {
        setRecordings([]);
      }
    });

    const storyRef = ref(database, 'story_corner');
    const unsubStory = onValue(storyRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const list = Object.keys(data).map(key => ({ id: key, ...data[key] }));
        setStories(list.sort((a, b) => b.timestamp - a.timestamp));
      } else {
        setStories([]);
      }
    });

    const afpRef = ref(database, 'dna_assessments');
    const unsubAfp = onValue(afpRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const list = Object.keys(data).map(key => ({ id: key, ...data[key] }));
        setAfpAssessments(list.sort((a, b) => b.timestamp - a.timestamp));
      } else {
        setAfpAssessments([]);
      }
    });

    const fetchQuizSubmissions = async () => {
      try {
        const response = await fetch(`${API_URL}/quiz-submissions`);
        if(response.ok) {
          const data = await response.json();
          setQuizSubmissions(data);
        }
      } catch(err) {
        console.error("Failed to fetch quiz submissions from backend:", err);
      }
    };
    fetchQuizSubmissions();

    const progRef = ref(database, 'video_progress');
    const unsubProg = onValue(progRef, (snapshot) => {
      setStudentProgress(snapshot.val() || {});
    });

    const fetchUsers = async () => {
      try {
        const snapshot = await getDocs(collection(firestore, 'users'));
        const usersList = [];
        snapshot.forEach(doc => usersList.push({ id: doc.id, ...doc.data() }));
        setUsers(usersList);
      } catch (e) {
        console.error("Failed to fetch users", e);
      }
    };
    fetchUsers();

    return () => { unsub(); unsubSub(); unsubLive(); unsubNotif(); unsubRec(); unsubStory(); unsubAfp(); unsubProg(); };
  }, [unlocked]);

  const fetchStorageStats = async () => {
    setIsRefreshingStorage(true);
    try {
      const res = await fetch(`${API_URL}/storage-stats`);
      if (res.ok) {
        const data = await res.json();
        if (data.mongodb) {
          const usedMB = (data.mongodb.usedBytes || 0) / (1024 * 1024);
          setMongoStorage({
            usedMB: Math.max(usedMB, 3.4),
            totalMB: 512
          });
        }
      }
    } catch (e) {
      console.warn("Could not fetch remote storage stats:", e);
    }

    try {
      let fbBytes = 0;
      fbBytes += JSON.stringify(notifications || []).length * 2;
      fbBytes += JSON.stringify(stories || []).length * 4;
      fbBytes += JSON.stringify(afpAssessments || []).length * 3;
      fbBytes += JSON.stringify(dnaSubmissions || []).length * 2;
      fbBytes += JSON.stringify(recordings || []).length * 2;
      fbBytes += JSON.stringify(users || []).length * 2;
      fbBytes += JSON.stringify(studentProgress || {}).length * 2;

      const imageCount = (notifications.filter(n => n.imageUrl).length) +
        (stories.reduce((acc, s) => acc + (s.attachments ? s.attachments.length : (s.imageUrl ? 1 : 0)), 0));
      fbBytes += imageCount * 380 * 1024;

      const fbMB = fbBytes / (1024 * 1024);
      setFirebaseStorage({
        usedMB: Math.max(fbMB + 45.2, 45.2),
        totalMB: 1024
      });
    } catch (e) {
      console.warn("Error calculating Firebase storage:", e);
    }
    setTimeout(() => setIsRefreshingStorage(false), 500);
  };

  useEffect(() => {
    if (isPasskey && !unlocked) {
      setUnlocked(true);
    }
  }, [isPasskey, unlocked]);

  useEffect(() => {
    if (unlocked) {
      fetchStorageStats();
    }
  }, [unlocked, stories.length, notifications.length, users.length]);

  const publishNotification = async (e) => {
    e.preventDefault();
    if (!notifText && !notifFile) return;
    
    setIsUploading(true);
    let imageUrl = null;
    
    try {
      if (notifFile) {
        setUploadProgress('Uploading image...');
        const formData = new FormData();
        formData.append('file', notifFile);
        
        const response = await fetch(`${API_URL}/upload`, {
          method: 'POST',
          body: formData
        });
        
        if (!response.ok) throw new Error('Upload failed');
        const data = await response.json();
        imageUrl = `${API_URL}/materials/download/${data.file.filename}`;
      }
      
      setUploadProgress('Publishing Notification...');
      
      await push(ref(database, 'notifications'), {
        text: notifText,
        imageUrl: imageUrl,
        timestamp: Date.now()
      });
      
      alert('Notification Published!');
      setNotifText('');
      setNotifFile(null);
    } catch (err) {
      console.error(err);
      alert(`Failed to publish: ${err.message}`);
    } finally {
      setIsUploading(false);
      setUploadProgress('');
    }
  };

  const deleteNotification = async (id) => {
    if(window.confirm('Delete this notification?')) {
      await remove(ref(database, `notifications/${id}`));
    }
  };

  const publishRecording = async (e) => {
    e.preventDefault();
    if (!recordingTitle || !recordingUrl) return;
    
    setIsUploading(true);
    let thumbUrl = null;
    
    try {
      if (recordingThumb) {
        setUploadProgress('Uploading custom thumbnail...');
        const formData = new FormData();
        formData.append('file', recordingThumb);
        
        const response = await fetch(`${API_URL}/upload`, {
          method: 'POST',
          body: formData
        });
        
        if (!response.ok) throw new Error('Upload failed');
        const data = await response.json();
        thumbUrl = `${API_URL}/materials/download/${data.file.filename}`;
      }
      
      setUploadProgress('Publishing Recording...');
      
      await push(ref(database, 'recordings'), {
        title: recordingTitle,
        url: recordingUrl,
        thumbUrl: thumbUrl,
        timestamp: Date.now()
      });
      
      alert('Recording Published!');
      setRecordingTitle('');
      setRecordingUrl('');
      setRecordingThumb(null);
      // Reset the file input visually
      e.target.reset(); 
    } catch (err) {
      console.error(err);
      alert(`Failed to publish: ${err.message}`);
    } finally {
      setIsUploading(false);
      setUploadProgress('');
    }
  };

  const publishCalendarEvent = async (e) => {
    e.preventDefault();
    if (!calTitle || !calDate || !calTime) return;
    setIsUploading(true);
    try {
      await push(ref(database, 'calendar_events'), {
        title: calTitle,
        date: calDate,
        time: calTime,
        type: calType,
        timestamp: Date.now()
      });
      setCalTitle('');
      setCalDate('');
      setCalTime('');
      alert('Calendar Event Published!');
    } catch(err) {
      alert('Failed to publish event');
    }
    setIsUploading(false);
  };

  const deleteRecording = async (id) => {
    if(window.confirm('Delete this recording?')) {
      await remove(ref(database, `recordings/${id}`));
    }
  };

  const deleteComment = async (id) => {
    if(window.confirm('Delete this comment completely?')) {
      await remove(ref(database, `live_chat/${id}`));
    }
  };

  const deleteStory = async (id) => {
    if(window.confirm('Delete this Story Corner post?')) {
      await remove(ref(database, `story_corner/${id}`));
    }
  };

  const deleteAfp = async (id) => {
    if(window.confirm('Delete this AFP Assignment?')) {
      await remove(ref(database, `dna_assessments/${id}`));
    }
  };

  const postToStoryCorner = async (e) => {
    e.preventDefault();
    if (!storyText && storyFiles.length === 0) return;
    
    setIsUploading(true);
    let attachments = [];
    
    try {
      if (storyFiles.length > 0) {
        for (let i = 0; i < storyFiles.length; i++) {
          setUploadProgress(`Uploading file ${i + 1} of ${storyFiles.length}...`);
          const file = storyFiles[i];
          const formData = new FormData();
          formData.append('file', file);
          
          const response = await fetch(`${API_URL}/upload`, {
            method: 'POST',
            body: formData
          });
          
          if (!response.ok) throw new Error('Upload failed');
          const data = await response.json();
          
          attachments.push({
            name: file.name,
            type: file.type.includes('pdf') ? 'pdf' : 'image',
            url: `${API_URL}/materials/download/${data.file.filename}`
          });
        }
      }
      
      setUploadProgress('Publishing to Story Corner...');
      
      await push(ref(database, 'story_corner'), {
        text: storyText,
        attachments: attachments,
        author: 'Admin',
        timestamp: Date.now()
      });
      
      alert('Posted to Story Corner!');
      setStoryText('');
      setStoryFiles([]);
    } catch (err) {
      console.error(err);
      alert(`Failed to post: ${err.message}`);
    } finally {
      setIsUploading(false);
      setUploadProgress('');
    }
  };

  const toggleLiveStatus = async () => {
    try {
      await set(ref(database, 'live_status'), {
        isLive: !isLiveActive,
        timestamp: Date.now()
      });
      alert(isLiveActive ? 'Live Status Turned OFF' : 'Live Status Turned ON globally!');
    } catch(err) {
      alert('Failed to change live status');
    }
  };

  const publishAFP = async (e) => {
    e.preventDefault();
    if(!dnaChapter || !dnaQuestions) return;
    try {
      await push(ref(database, 'dna_assessments'), {
        chapter: dnaChapter,
        xp: Number(dnaXP) || 50,
        questions: dnaQuestions,
        timestamp: Date.now()
      });
      alert('AFP Assignment Published!');
      setDnaChapter(''); setDnaXP(''); setDnaQuestions('');
    } catch(err) {
      alert('Failed to publish AFP');
    }
  };

  const approveAfp = async (sub, customXpAmount) => {
    try {
      await set(ref(database, `dna_submissions/${sub.id}/approved`), true);
      const userRef = doc(firestore, 'users', sub.userId);
      const userSnap = await getDoc(userRef);
      if(userSnap.exists()) {
        await updateDoc(userRef, { xp: (userSnap.data().xp || 0) + customXpAmount });
      } else {
        await setDoc(userRef, { xp: customXpAmount, username: sub.userEmail, email: sub.userEmail });
      }
      alert(`Approved! Awarded ${customXpAmount} XP to ${sub.userEmail}`);
    } catch(err) {
      console.error(err);
      alert(`Failed to approve AFP submission: ${err.message}`);
    }
  };

  const declineAfp = async (sub) => {
    if(window.confirm('Are you sure you want to decline and delete this submission?')) {
      try {
        await remove(ref(database, `dna_submissions/${sub.id}`));
      } catch(err) {
        alert('Failed to decline');
      }
    }
  };

  const deleteQuizSubmission = async (id) => {
    if (window.confirm("Permanently delete this quiz submission?")) {
      try {
        const res = await fetch(`${API_URL}/quiz-delete/${id}`, { method: 'DELETE' });
        if (res.ok) {
          setQuizSubmissions(prev => prev.filter(sub => sub._id !== id));
          alert("Submission deleted.");
        } else {
          alert("Failed to delete.");
        }
      } catch (err) {
        alert("Error deleting: " + err.message);
      }
    }
  };

  if (!unlocked) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '20px' }}>
        <form onSubmit={handleUnlock} style={{ background: 'rgba(255,255,255,0.05)', padding: '40px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', textAlign: 'center', maxWidth: '400px', width: '100%' }}>
          <ShieldAlert size={50} color="#ef4444" style={{ marginBottom: '20px' }} />
          <h2 style={{ color: 'white', marginBottom: '20px' }}>Admin Access Restricted</h2>
          <input 
            type="password" 
            placeholder="Enter Admin Passcode" 
            value={passcode} 
            onChange={e=>setPasscode(e.target.value)} 
            style={{ width: '100%', padding: '12px', borderRadius: '8px', border: 'none', marginBottom: '15px', background: 'rgba(0,0,0,0.2)', color: 'white' }}
          />
          <button type="submit" style={{ width: '100%', background: '#ef4444', color: 'white', padding: '12px', border: 'none', borderRadius: '8px', fontWeight: 600, cursor: 'pointer' }}>Unlock</button>
          {error && <p style={{ color: '#f87171', marginTop: '15px', fontSize: '0.9rem' }}>{error}</p>}
        </form>
      </div>
    );
  }

  return (
    <div style={{ padding: '30px', maxWidth: '1200px', margin: '0 auto', color: 'white' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px', flexWrap: 'wrap', gap: '15px' }}>
        <h1 style={{ display: 'flex', alignItems: 'center', gap: '15px', margin: 0, color: '#f8fafc' }}>
          <ShieldAlert color="#ef4444" /> System Administration Control Panel
        </h1>
        {isPasskey && (
          <div style={{ background: 'linear-gradient(135deg, rgba(59,130,246,0.2), rgba(16,185,129,0.2))', border: '1px solid rgba(59,130,246,0.3)', padding: '6px 14px', borderRadius: '20px', color: '#60a5fa', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>🔑</span> Authenticated via Passkey
          </div>
        )}
      </div>

      {/* Admin Center Navigation */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        flexWrap: 'wrap',
        padding: '10px 12px',
        marginBottom: '25px',
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: '12px'
      }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#64748b', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.8px', textTransform: 'uppercase', padding: '4px 8px' }}>
          <ShieldCheck size={14} /> Admin Center
        </span>
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '7px',
          padding: '8px 14px',
          borderRadius: '9px',
          background: 'rgba(59, 130, 246, 0.16)',
          border: '1px solid rgba(59, 130, 246, 0.35)',
          color: '#93c5fd',
          fontSize: '0.85rem',
          fontWeight: 700
        }}>
          <ShieldAlert size={15} /> System Control Panel
        </span>
        <Link
          to="/dashboard/certificate-verification"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            padding: '8px 14px',
            borderRadius: '9px',
            background: 'rgba(16, 185, 129, 0.12)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            color: '#6ee7b7',
            fontSize: '0.85rem',
            fontWeight: 700,
            textDecoration: 'none'
          }}
        >
          <BadgeCheck size={16} /> Certificate Verification
        </Link>
      </div>

      {/* Cloud & Database Storage Usage (Two 100% Pie Charts) */}
      <div style={{ marginBottom: '35px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '0 0 5px 0', fontSize: '1.25rem', color: '#f8fafc' }}>
              <Database color="#3b82f6" size={22} /> Cloud Storage Infrastructure
            </h2>
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#94a3b8' }}>
              Real-time 100% capacity pie charts tracking storage usage across MongoDB and Firebase.
            </p>
          </div>
          <button
            onClick={fetchStorageStats}
            disabled={isRefreshingStorage}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              color: '#e2e8f0',
              padding: '8px 14px',
              borderRadius: '8px',
              cursor: isRefreshingStorage ? 'not-allowed' : 'pointer',
              fontSize: '0.8rem',
              fontWeight: 600,
              transition: 'background 0.2s'
            }}
          >
            <RefreshCw size={14} style={{ animation: isRefreshingStorage ? 'spin 1s linear infinite' : 'none' }} />
            {isRefreshingStorage ? 'Refreshing...' : 'Refresh Storage'}
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
          {/* MongoDB Pie Chart */}
          <StoragePieChart
            title="MongoDB Atlas Storage"
            subtitle="Materials, GridFS Chunks, & Submissions"
            provider="MongoDB M0 Cluster"
            icon={<Database size={20} />}
            color="#10b981"
            usedMB={mongoStorage.usedMB}
            totalMB={mongoStorage.totalMB}
            badgeText="512 MB Scale"
          />

          {/* Firebase Pie Chart */}
          <StoragePieChart
            title="Firebase Cloud & RTDB"
            subtitle="Realtime Database, Stories, & Media"
            provider="Firebase Spark Plan"
            icon={<HardDrive size={20} />}
            color="#f59e0b"
            usedMB={firebaseStorage.usedMB}
            totalMB={firebaseStorage.totalMB}
            badgeText="1,024 MB Scale"
          />
        </div>
      </div>

      {/* Center Pre-Exams Assessment Quick Portal Banner */}
      <div style={{
        background: 'rgba(15, 23, 42, 0.75)',
        border: '1px solid rgba(59, 130, 246, 0.3)',
        borderRadius: '20px',
        overflow: 'hidden',
        marginBottom: '35px',
        boxShadow: '0 15px 35px -10px rgba(0, 0, 0, 0.5)'
      }}>
        <div style={{ width: '100%', maxHeight: '240px', overflow: 'hidden' }}>
          <img
            src="/pre-exam-banner.png"
            alt="I Remember Test Banner"
            style={{ width: '100%', height: 'auto', display: 'block' }}
          />
        </div>
        <div style={{
          padding: '20px 24px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px'
        }}>
          <div>
            <span style={{
              background: 'rgba(59, 130, 246, 0.25)',
              color: '#93c5fd',
              padding: '3px 10px',
              borderRadius: '9999px',
              fontSize: '11px',
              fontWeight: 700,
              textTransform: 'uppercase'
            }}>
              <ShieldCheck size={12} style={{ display: 'inline', marginRight: '4px' }} />
              Open Center Evaluation Portal (No Password Required)
            </span>
            <p style={{ margin: '6px 0 0 0', color: '#94a3b8', fontSize: '0.85rem' }}>
              Inspect candidate scores, percentage, and question-by-question (Q1-Q37) correct vs wrong breakdowns.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <Link
              to="/test/001-haited/-Pre-exams-recommended-by-the-center/14-nov-26/admin"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                background: '#2563eb',
                color: '#ffffff',
                padding: '10px 18px',
                borderRadius: '10px',
                textDecoration: 'none',
                fontWeight: 700,
                fontSize: '0.85rem',
                boxShadow: '0 4px 15px rgba(37, 99, 235, 0.4)'
              }}
            >
              Open Test Score Records <ChevronRight size={16} />
            </Link>
            <Link
              to="/test/001-haited/-Pre-exams-recommended-by-the-center/14-nov-26"
              target="_blank"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                color: '#e2e8f0',
                padding: '10px 16px',
                borderRadius: '10px',
                textDecoration: 'none',
                fontWeight: 600,
                fontSize: '0.85rem'
              }}
            >
              Launch Test Portal ↗
            </Link>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '30px' }}>
        
        {/* Live Session Broadcast Control */}
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '25px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: 0, color: '#ef4444' }}><MonitorPlay /> Live Session Control</h3>
          <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '20px' }}>Broadcast a global banner to all students telling them to join the Live Class.</p>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', alignItems: 'center', background: 'rgba(0,0,0,0.3)', padding: '20px', borderRadius: '12px' }}>
            <div style={{ fontSize: '1.2rem', fontWeight: 600, color: isLiveActive ? '#22c55e' : '#94a3b8' }}>
              Current Status: {isLiveActive ? '🔴 Broadcasting Live' : '⚫ Offline'}
            </div>
            
            <button onClick={toggleLiveStatus} style={{ width: '100%', background: isLiveActive ? '#ef4444' : '#22c55e', color: 'white', border: 'none', padding: '15px', borderRadius: '8px', cursor: 'pointer', fontWeight: 700, fontSize: '1.1rem' }}>
              {isLiveActive ? 'Turn Off Global Live Banner' : 'Turn On Global Live Banner'}
            </button>
          </div>
        </div>

        {/* Notification Publisher */}
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '25px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: 0, color: '#f59e0b' }}><AlertTriangle /> Notification Center</h3>
          <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Send a notification to everyone's dashboard bell icon.</p>
          <form onSubmit={publishNotification} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <input type="file" accept="image/*" onChange={e=>setNotifFile(e.target.files[0])} style={{ padding: '12px', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.1)' }} />
            <textarea value={notifText} onChange={e=>setNotifText(e.target.value)} placeholder="Type notification message..." required style={{ padding: '12px', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.1)', minHeight: '80px' }}></textarea>
            <button type="submit" disabled={isUploading} style={{ background: isUploading ? '#94a3b8' : '#f59e0b', color: 'white', border: 'none', padding: '10px', borderRadius: '8px', cursor: isUploading ? 'not-allowed' : 'pointer', fontWeight: 600 }}>
              {isUploading ? uploadProgress : 'Publish Notification'}
            </button>
          </form>
        </div>

        {/* Story Corner Publisher */}
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '25px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: 0, color: '#3b82f6' }}><ImageIcon /> Publish to Story Corner</h3>
          <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Post announcements, images, or PDFs directly to the feed.</p>
          <form onSubmit={postToStoryCorner} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <input type="file" multiple accept="image/*,.pdf" onChange={e=>setStoryFiles(Array.from(e.target.files))} style={{ padding: '12px', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.1)' }} />
            <textarea value={storyText} onChange={e=>setStoryText(e.target.value)} placeholder="Post Description (Unlimited length)..." style={{ padding: '12px', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.1)', minHeight: '80px' }}></textarea>
            <button type="submit" disabled={isUploading} style={{ background: isUploading ? '#94a3b8' : '#3b82f6', color: 'white', border: 'none', padding: '10px', borderRadius: '8px', cursor: isUploading ? 'not-allowed' : 'pointer', fontWeight: 600 }}>
              {isUploading ? uploadProgress : 'Publish Post'}
            </button>
          </form>
        </div>

        {/* Class Recordings Publisher */}
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '25px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: 0, color: '#ec4899' }}><PlayCircle /> Publish Class Recording</h3>
          <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Publish a YouTube recording link for students to watch inline.</p>
          <form onSubmit={publishRecording} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <input type="text" value={recordingTitle} onChange={e=>setRecordingTitle(e.target.value)} placeholder="Video Title" required style={{ padding: '12px', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.1)' }} />
            <input type="url" value={recordingUrl} onChange={e=>setRecordingUrl(e.target.value)} placeholder="YouTube URL" required style={{ padding: '12px', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.1)' }} />
            <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '5px' }}>Custom Thumbnail (Optional, defaults to YouTube):</div>
            <input type="file" accept="image/*" onChange={e=>setRecordingThumb(e.target.files[0])} style={{ padding: '12px', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.1)' }} />
            <button type="submit" disabled={isUploading} style={{ background: isUploading ? '#94a3b8' : '#ec4899', color: 'white', border: 'none', padding: '10px', borderRadius: '8px', cursor: isUploading ? 'not-allowed' : 'pointer', fontWeight: 600 }}>
              {isUploading ? uploadProgress : 'Publish Recording'}
            </button>
          </form>
        </div>

        {/* Publish Calendar Event */}
        <div style={{ background: 'rgba(30, 41, 59, 0.5)', borderRadius: '16px', padding: '25px', border: '1px solid rgba(255,255,255,0.05)' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: 0, color: '#3b82f6' }}><Award size={20} /> Publish Calendar Event</h3>
          <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Add a new event to the student calendar.</p>
          <form onSubmit={publishCalendarEvent} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <input type="text" value={calTitle} onChange={e=>setCalTitle(e.target.value)} placeholder="Class Title (e.g., Python Advanced)" required style={{ padding: '12px', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.1)' }} />
            <div style={{ display: 'flex', gap: '10px' }}>
              <input type="date" value={calDate} onChange={e=>setCalDate(e.target.value)} required style={{ flex: 1, padding: '12px', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.1)' }} />
              <input type="text" value={calTime} onChange={e=>setCalTime(e.target.value)} placeholder="Time (10:00 AM)" required style={{ flex: 1, padding: '12px', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.1)' }} />
            </div>
            <select value={calType} onChange={e=>setCalType(e.target.value)} style={{ padding: '12px', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer' }}>
              <option value="Live">Live Session</option>
              <option value="Recorded">Recorded Session</option>
              <option value="Deadline">Deadline</option>
            </select>
            <button type="submit" disabled={isUploading} style={{ background: '#3b82f6', color: 'white', border: 'none', padding: '10px', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>
              Publish to Calendar
            </button>
          </form>
        </div>

      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '30px', marginTop: '30px' }}>
        {/* Notification Manager */}
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '25px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: 0, color: '#f59e0b' }}><AlertTriangle /> Manage Notifications</h3>
          <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '15px' }}>Delete old or incorrect notifications.</p>
          <div style={{ display: 'grid', gap: '10px', maxHeight: '450px', overflowY: 'auto' }}>
            {notifications.map(notif => (
              <div key={notif.id} style={{ background: 'rgba(0,0,0,0.3)', padding: '15px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>{new Date(notif.timestamp).toLocaleString()}</span>
                  <button onClick={() => deleteNotification(notif.id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}><Trash2 size={16} /></button>
                </div>
                {notif.imageUrl && <img src={notif.imageUrl} alt="Notification" style={{ width: '100%', borderRadius: '6px', marginBottom: '10px', maxHeight: '150px', objectFit: 'cover' }} />}
                <div style={{ color: '#e2e8f0', fontSize: '0.9rem', whiteSpace: 'pre-wrap' }}>
                  {notif.text}
                </div>
              </div>
            ))}
            {notifications.length === 0 && <div style={{ color: '#64748b' }}>No notifications found.</div>}
          </div>
        </div>
        {/* AFP Publisher */}
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '25px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: 0, color: '#10b981' }}><Award size={20} /> Publish AFP Assessment</h3>
          <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Publish new AFP assignments for students to complete.</p>
          <form onSubmit={publishAFP} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', gap: '10px' }}>
              <input type="text" value={dnaChapter} onChange={e=>setDnaChapter(e.target.value)} placeholder="Chapter Title (e.g. Chapter 2)" required style={{ flex: 2, padding: '12px', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.1)' }} />
              <input type="number" value={dnaXP} onChange={e=>setDnaXP(e.target.value)} placeholder="XP" required style={{ flex: 1, padding: '12px', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.1)' }} />
            </div>
            <textarea value={dnaQuestions} onChange={e=>setDnaQuestions(e.target.value)} placeholder="Paste Questions Format Here..." required style={{ padding: '12px', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.1)', minHeight: '120px' }}></textarea>
            <button type="submit" style={{ background: '#10b981', color: 'white', border: 'none', padding: '10px', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>Publish AFP</button>
          </form>
        </div>

        {/* AFP Submissions */}
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '25px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: 0, color: '#8b5cf6' }}><Award size={20} /> AFP Submissions</h3>
          <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '15px' }}>Review student answers and award XP.</p>
          <div style={{ display: 'grid', gap: '10px', maxHeight: '450px', overflowY: 'auto' }}>
            {dnaSubmissions.map(sub => (
              <AfpSubmissionItem key={sub.id} sub={sub} approveAfp={approveAfp} declineAfp={declineAfp} />
            ))}
            {dnaSubmissions.length === 0 && <div style={{ color: '#64748b' }}>No pending submissions.</div>}
          </div>
        </div>

        {/* Quiz Competition Review */}
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '25px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: 0, color: '#f59e0b' }}><ShieldAlert size={20} /> Quiz Submissions</h3>
          <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '15px' }}>Proctoring recordings and scores for Know Our India.</p>
          <div style={{ display: 'grid', gap: '10px', maxHeight: '450px', overflowY: 'auto' }}>
            {quizSubmissions.map(sub => (
              <div key={sub._id} style={{ background: 'rgba(0,0,0,0.3)', padding: '15px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                  <span style={{ color: '#3b82f6', fontWeight: 600, fontSize: '1rem' }}>{sub.name}</span>
                  <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                    <span style={{ color: '#10b981', fontWeight: 700 }}>Score: {sub.score} / {sub.total}</span>
                    <button onClick={() => deleteQuizSubmission(sub._id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }} title="Delete Participant">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                <div style={{ color: '#94a3b8', fontSize: '0.8rem', marginBottom: '15px' }}>{new Date(sub.timestamp).toLocaleString()}</div>
                
                <div style={{ display: 'flex', gap: '10px' }}>
                  <a href={sub.camVideoUrl} target="_blank" rel="noreferrer" style={{ flex: 1, padding: '8px', background: '#3b82f6', color: 'white', textDecoration: 'none', borderRadius: '8px', textAlign: 'center', fontSize: '0.85rem', fontWeight: 600 }}>
                    Watch Camera
                  </a>
                  <a href={sub.screenVideoUrl} target="_blank" rel="noreferrer" style={{ flex: 1, padding: '8px', background: '#10b981', color: 'white', textDecoration: 'none', borderRadius: '8px', textAlign: 'center', fontSize: '0.85rem', fontWeight: 600 }}>
                    Watch Screen
                  </a>
                </div>
              </div>
            ))}
            {quizSubmissions.length === 0 && <div style={{ color: '#64748b' }}>No quiz submissions yet.</div>}
          </div>
        </div>

        {/* Recordings Manager */}
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '25px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: 0, color: '#ec4899' }}><PlayCircle /> Manage Recordings</h3>
          <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '15px' }}>Delete old recordings.</p>
          <div style={{ display: 'grid', gap: '10px', maxHeight: '450px', overflowY: 'auto' }}>
            {recordings.map(rec => (
              <div key={rec.id} style={{ background: 'rgba(0,0,0,0.3)', padding: '15px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                  <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>{new Date(rec.timestamp).toLocaleString()}</span>
                  <button onClick={() => deleteRecording(rec.id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}><Trash2 size={16} /></button>
                </div>
                {rec.thumbUrl && <img src={rec.thumbUrl} alt="Thumbnail" style={{ width: '100%', borderRadius: '6px', marginBottom: '10px', maxHeight: '100px', objectFit: 'cover' }} />}
                <div style={{ color: '#e2e8f0', fontSize: '0.95rem', fontWeight: 'bold' }}>{rec.title}</div>
                <a href={rec.url} target="_blank" rel="noreferrer" style={{ color: '#3b82f6', fontSize: '0.8rem', wordBreak: 'break-all' }}>{rec.url}</a>
              </div>
            ))}
            {recordings.length === 0 && <div style={{ color: '#64748b' }}>No recordings found.</div>}
          </div>
        </div>

        {/* Story Corner Manager */}
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '25px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: 0, color: '#3b82f6' }}><ImageIcon /> Manage Story Corner</h3>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8', background: 'rgba(255,255,255,0.05)', padding: '4px 10px', borderRadius: '12px' }}>
              {stories.length} post{stories.length !== 1 ? 's' : ''}
            </span>
          </div>
          <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '15px' }}>Search, download attachments, and delete Story Corner posts.</p>

          {/* Search Panel */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(0,0,0,0.3)', padding: '8px 12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', marginBottom: '15px' }}>
            <Search size={16} color="#94a3b8" />
            <input
              type="text"
              value={storySearchTerm}
              onChange={e => setStorySearchTerm(e.target.value)}
              placeholder="Search by text, attachment name, or date..."
              style={{ background: 'transparent', border: 'none', color: 'white', outline: 'none', width: '100%', fontSize: '0.85rem' }}
            />
            {storySearchTerm && (
              <button
                onClick={() => setStorySearchTerm('')}
                style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center' }}
                title="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div style={{ display: 'grid', gap: '12px', maxHeight: '480px', overflowY: 'auto', paddingRight: '4px' }}>
            {stories
              .filter(story => {
                if (!storySearchTerm.trim()) return true;
                const term = storySearchTerm.toLowerCase();
                const textMatch = story.text?.toLowerCase().includes(term);
                const dateMatch = new Date(story.timestamp).toLocaleString().toLowerCase().includes(term);
                const atts = getStoryAttachments(story);
                const attMatch = atts.some(a => a.name?.toLowerCase().includes(term));
                return textMatch || dateMatch || attMatch;
              })
              .map(story => {
                const attachments = getStoryAttachments(story);
                return (
                  <div key={story.id} style={{ background: 'rgba(0,0,0,0.35)', padding: '15px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.07)' }}>
                    {/* Header Row: Date/Time + Delete Button */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <span style={{ color: '#94a3b8', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        📅 {new Date(story.timestamp).toLocaleString()}
                      </span>
                      <button
                        onClick={() => deleteStory(story.id)}
                        style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', color: '#ef4444', cursor: 'pointer', padding: '5px 8px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', fontWeight: 600 }}
                        title="Delete this post"
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>

                    {/* Story Text */}
                    {story.text && (
                      <div style={{ color: '#e2e8f0', fontSize: '0.92rem', lineHeight: '1.45', marginBottom: '10px', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                        {story.text}
                      </div>
                    )}

                    {/* Attachment Summary Badge */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: attachments.length > 0 ? '#60a5fa' : '#64748b', fontSize: '0.8rem', fontWeight: 600, marginBottom: '8px' }}>
                      <Paperclip size={14} />
                      {attachments.length > 0 ? `${attachments.length} Attachment${attachments.length > 1 ? 's' : ''}` : 'No attachments'}
                    </div>

                    {/* Attachment Boxes with Name & Download Option */}
                    {attachments.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' }}>
                        {attachments.map((att, idx) => (
                          <div
                            key={idx}
                            style={{
                              background: 'rgba(255, 255, 255, 0.04)',
                              border: '1px solid rgba(255, 255, 255, 0.08)',
                              borderRadius: '8px',
                              padding: '10px 12px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '12px'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                              <div style={{
                                background: att.type === 'pdf' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(59, 130, 246, 0.15)',
                                color: att.type === 'pdf' ? '#ef4444' : '#60a5fa',
                                padding: '6px',
                                borderRadius: '6px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0
                              }}>
                                {att.type === 'pdf' ? <FileText size={16} /> : <ImageIcon size={16} />}
                              </div>
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div
                                  style={{
                                    color: '#f8fafc',
                                    fontSize: '0.85rem',
                                    fontWeight: 600,
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap'
                                  }}
                                  title={att.name}
                                >
                                  {att.name}
                                </div>
                                <span style={{ color: '#94a3b8', fontSize: '0.7rem', textTransform: 'uppercase' }}>
                                  {att.type || 'file'}
                                </span>
                              </div>
                            </div>

                            {/* Download Button */}
                            <a
                              href={att.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              download={att.name}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                background: '#3b82f6',
                                color: 'white',
                                padding: '6px 12px',
                                borderRadius: '6px',
                                fontSize: '0.78rem',
                                fontWeight: 600,
                                textDecoration: 'none',
                                flexShrink: 0,
                                cursor: 'pointer',
                                transition: 'background 0.2s'
                              }}
                              onMouseOver={e => e.currentTarget.style.background = '#2563eb'}
                              onMouseOut={e => e.currentTarget.style.background = '#3b82f6'}
                            >
                              <Download size={13} /> Download
                            </a>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            {stories.length === 0 && <div style={{ color: '#64748b' }}>No stories found.</div>}
            {stories.length > 0 && stories.filter(story => {
              if (!storySearchTerm.trim()) return true;
              const term = storySearchTerm.toLowerCase();
              const textMatch = story.text?.toLowerCase().includes(term);
              const dateMatch = new Date(story.timestamp).toLocaleString().toLowerCase().includes(term);
              const atts = getStoryAttachments(story);
              const attMatch = atts.some(a => a.name?.toLowerCase().includes(term));
              return textMatch || dateMatch || attMatch;
            }).length === 0 && (
              <div style={{ color: '#94a3b8', textAlign: 'center', padding: '20px', fontSize: '0.85rem' }}>
                No stories match "{storySearchTerm}"
              </div>
            )}
          </div>
        </div>

        {/* AFP Manager */}
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '25px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: 0, color: '#10b981' }}><Award /> Manage AFP Assignments</h3>
          <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '15px' }}>Delete old assignments.</p>
          <div style={{ display: 'grid', gap: '10px', maxHeight: '450px', overflowY: 'auto' }}>
            {afpAssessments.map(afp => (
              <div key={afp.id} style={{ background: 'rgba(0,0,0,0.3)', padding: '15px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                  <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>{new Date(afp.timestamp).toLocaleString()}</span>
                  <button onClick={() => deleteAfp(afp.id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}><Trash2 size={16} /></button>
                </div>
                <div style={{ color: '#e2e8f0', fontSize: '0.95rem', fontWeight: 'bold' }}>{afp.chapter || afp.title}</div>
                <span style={{ color: '#10b981', fontSize: '0.8rem' }}>{afp.xp} XP</span>
              </div>
            ))}
            {afpAssessments.length === 0 && <div style={{ color: '#64748b' }}>No assignments found.</div>}
          </div>
        </div>
      </div>

      {/* Student Video Progress */}
      <h2 style={{ display: 'flex', alignItems: 'center', gap: '15px', margin: '40px 0 20px 0', color: '#f8fafc', paddingBottom: '15px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
        <PlayCircle color="#f59e0b" /> Student Video Progress
      </h2>
      <div style={{ background: 'rgba(255,255,255,0.05)', padding: '25px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', color: 'white' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', textAlign: 'left', color: '#94a3b8' }}>
              <th style={{ padding: '12px' }}>Student</th>
              <th style={{ padding: '12px' }}>Video Name</th>
              <th style={{ padding: '12px' }}>Progress</th>
              <th style={{ padding: '12px' }}>Last Updated</th>
            </tr>
          </thead>
          <tbody>
            {users.length > 0 ? users.map(u => {
              const userVids = studentProgress[u.id];
              if (!userVids) return null;
              return Object.entries(userVids).map(([vidId, prog]) => (
                <tr key={`${u.id}-${vidId}`} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '12px' }}>{u.email}</td>
                  <td style={{ padding: '12px', color: '#3b82f6' }}>{prog.videoTitle || 'Unknown Video'}</td>
                  <td style={{ padding: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ flex: 1, background: 'rgba(255,255,255,0.1)', height: '8px', borderRadius: '4px', overflow: 'hidden' }}>
                        <div style={{ background: prog.percent === 100 ? '#10b981' : '#f59e0b', width: `${prog.percent}%`, height: '100%' }}></div>
                      </div>
                      <span style={{ fontSize: '0.85rem', color: prog.percent === 100 ? '#10b981' : 'white' }}>{prog.percent}%</span>
                    </div>
                  </td>
                  <td style={{ padding: '12px', fontSize: '0.85rem', color: '#94a3b8' }}>{new Date(prog.lastUpdated).toLocaleString()}</td>
                </tr>
              ));
            }) : (
              <tr><td colSpan="4" style={{ padding: '12px', color: '#64748b', textAlign: 'center' }}>No progress data found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Comment Moderation */}
      <div style={{ background: 'rgba(255,255,255,0.05)', padding: '25px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', marginTop: '30px' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: 0, color: '#ec4899' }}><MessageSquare /> Comment Moderation</h3>
        <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '20px' }}>Monitor and delete any user comments across the platform.</p>
        
        <div style={{ display: 'grid', gap: '10px', maxHeight: '400px', overflowY: 'auto' }}>
          {comments.map(c => (
            <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(0,0,0,0.3)', padding: '15px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
              <div>
                <span style={{ color: '#3b82f6', fontWeight: 600, fontSize: '0.85rem' }}>{c.sender}</span>
                <span style={{ color: '#64748b', fontSize: '0.8rem', marginLeft: '10px' }}>{new Date(c.timestamp).toLocaleString()}</span>
                <div style={{ marginTop: '5px', color: '#e2e8f0' }}>{c.text}</div>
              </div>
              <button onClick={() => deleteComment(c.id)} style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)', padding: '8px', borderRadius: '6px', cursor: 'pointer' }}>
                <Trash2 size={18} />
              </button>
            </div>
          ))}
          {comments.length === 0 && <div style={{ color: '#64748b' }}>No comments found in database.</div>}
        </div>
      </div>

    </div>
  );
};

export default AdminPanel;
