const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const { GridFsStorage } = require('multer-gridfs-storage');
const Grid = require('gridfs-stream');
const dotenv = require('dotenv');
const crypto = require('crypto');
const path = require('path');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// NOTE: Set MONGO_URI in .env file
const mongoURI = process.env.MONGO_URI || 'mongodb://metafixerhub_db_user:qerZYLxCqH7rO4A7@ac-tvsmqbz-shard-00-00.ekb4cia.mongodb.net:27017,ac-tvsmqbz-shard-00-02.ekb4cia.mongodb.net:27017,ac-tvsmqbz-shard-00-01.ekb4cia.mongodb.net:27017/lms_materials?ssl=true&authSource=admin&replicaSet=atlas-ouxnej-shard-0';

const conn = mongoose.createConnection(mongoURI);

let gfs;
let gridfsBucket;
let certificateBucket;

conn.once('open', () => {
  gridfsBucket = new mongoose.mongo.GridFSBucket(conn.db, {
    bucketName: 'uploads'
  });
  certificateBucket = new mongoose.mongo.GridFSBucket(conn.db, {
    bucketName: 'certificateUploads'
  });
  gfs = Grid(conn.db, mongoose.mongo);
  gfs.collection('uploads');
  console.log('MongoDB Connected & GridFS initialized');
});

// Quiz Submission Schema & Model
const quizSchema = new mongoose.Schema({
  name: { type: String, required: true },
  score: { type: Number, required: true },
  total: { type: Number, required: true },
  answers: { type: Object, required: true },
  camVideoUrl: { type: String },
  screenVideoUrl: { type: String },
  timestamp: { type: Date, default: Date.now }
});
const QuizSubmission = conn.model('QuizSubmission', quizSchema);

// Note Schema & Model for /notes portal and secondary storage
const noteSchema = new mongoose.Schema({
  title: { type: String, default: 'Untitled Note' },
  text: { type: String, default: '' },
  filename: String,
  originalName: String,
  fileUrl: String,
  fileSize: Number,
  fileType: String,
  secondaryClusterSynced: { type: Boolean, default: false },
  secondaryInsertedId: String,
  timestamp: { type: Date, default: Date.now }
});
const Note = conn.model('Note', noteSchema);

// Center Pre-Exam Submission Schema & Model (14-Nov-26)
const preExamSchema = new mongoose.Schema({
  testId: { type: String, default: '001-haited-14-nov-26' },
  testTitle: { type: String, default: 'I REMEMBER TEST - Pre-exams Recommended by the Center (14-Nov-26)' },
  name: { type: String, required: true },
  score: { type: Number, required: true },
  maxScore: { type: Number, default: 80 },
  percentage: { type: Number, required: true },
  totalQuestions: { type: Number, default: 37 },
  correctCount: { type: Number, default: 0 },
  wrongCount: { type: Number, default: 0 },
  answers: { type: Array, default: [] },
  timeSpentSeconds: { type: Number, default: 0 },
  secondaryClusterSynced: { type: Boolean, default: false },
  secondaryInsertedId: String,
  timestamp: { type: Date, default: Date.now }
});
const PreExamSubmission = conn.model('PreExamSubmission', preExamSchema);

// --- Certificate Verification Models ---
const CERTIFICATE_STATUSES = ['Verified', 'Pending', 'Revoked', 'Expired'];

const beneficiarySchema = new mongoose.Schema({
  beneficiaryName: { type: String, default: '', trim: true, maxlength: 200 },
  beneficiaryId: { type: String, default: '', trim: true, maxlength: 120 },
  programName: { type: String, default: '', trim: true, maxlength: 250 },
  sponsoringOrganization: { type: String, default: '', trim: true, maxlength: 250 },
  supportProvided: { type: String, default: '', trim: true, maxlength: 2000 },
  additionalInfo: { type: String, default: '', trim: true, maxlength: 2000 },
  isPublic: { type: Boolean, default: false }
}, { _id: false });

const certificateImageSchema = new mongoose.Schema({
  fileId: { type: mongoose.Schema.Types.ObjectId, required: true },
  filename: { type: String, required: true },
  originalName: { type: String, default: '' },
  contentType: { type: String, required: true },
  size: { type: Number, default: 0 }
}, { _id: false });

const certificateSchema = new mongoose.Schema({
  certificateNumber: { type: String, required: true, trim: true, maxlength: 120 },
  certificateNumberNormalized: { type: String, required: true, unique: true, index: true, trim: true, uppercase: true },
  holderName: { type: String, required: true, trim: true, maxlength: 200 },
  certificateImage: { type: certificateImageSchema, required: true },
  status: { type: String, enum: CERTIFICATE_STATUSES, default: 'Pending', required: true },
  courseName: { type: String, required: true, trim: true, maxlength: 250 },
  courseDescription: { type: String, required: true, trim: true, maxlength: 5000 },
  issuingOrganization: { type: String, required: true, trim: true, maxlength: 250 },
  issueDate: { type: Date, required: true },
  expiryDate: { type: Date, default: null },
  totalCourseHours: { type: Number, default: null, min: 0 },
  instructorNames: { type: [String], default: [] },
  specialSkills: { type: [String], default: [] },
  grade: { type: String, default: '', trim: true, maxlength: 120 },
  additionalNotes: { type: String, default: '', trim: true, maxlength: 5000 },
  beneficiary: { type: beneficiarySchema, default: () => ({}) },
  allowDownload: { type: Boolean, default: false },
  createdBy: { type: String, default: 'admin' },
  updatedBy: { type: String, default: 'admin' }
}, { timestamps: true });

const Certificate = conn.model('Certificate', certificateSchema);

const storage = multer.memoryStorage();
const upload = multer({ storage });

app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ err: 'No file uploaded' });
  }

  const filename = crypto.randomBytes(16).toString('hex') + path.extname(req.file.originalname);
  
  const uploadStream = gridfsBucket.openUploadStream(filename, {
    metadata: {
      title: req.body.title || req.file.originalname,
      originalName: req.file.originalname,
      size: req.file.size,
      timestamp: Date.now(),
      contentType: req.file.mimetype
    }
  });

  uploadStream.end(req.file.buffer);

  uploadStream.on('finish', () => {
    res.json({ file: { filename: filename } });
  });

  uploadStream.on('error', (err) => {
    res.status(500).json({ err: 'Error uploading file' });
  });
});

app.get('/api/materials', async (req, res) => {
  if (!gridfsBucket) return res.status(500).send("GridFS not initialized");
  
  try {
    const files = await gridfsBucket.find().toArray();
    if (!files || files.length === 0) {
      return res.status(200).json([]);
    }
    
    files.sort((a, b) => b.metadata?.timestamp - a.metadata?.timestamp);
    return res.json(files);
  } catch (err) {
    console.error("Error fetching materials:", err);
    res.status(500).json({ err: "Error fetching materials" });
  }
});

app.get('/api/materials/download/:filename', async (req, res) => {
  if (!gridfsBucket) return res.status(500).send("GridFS not initialized");

  try {
    const files = await gridfsBucket.find({ filename: req.params.filename }).toArray();
    if (!files || files.length === 0) {
      return res.status(404).json({ err: 'No file exists' });
    }

    const file = files[0];
    let cType = file.metadata?.contentType || file.contentType;
    if (!cType) {
      const ext = file.filename.toLowerCase();
      if (ext.endsWith('.png')) cType = 'image/png';
      else if (ext.endsWith('.jpg') || ext.endsWith('.jpeg')) cType = 'image/jpeg';
      else if (ext.endsWith('.gif')) cType = 'image/gif';
      else if (ext.endsWith('.pdf')) cType = 'application/pdf';
      else cType = 'application/octet-stream';
    }
    
    res.set('Content-Type', cType);
    
    // Check query param for download vs inline
    if (req.query.download === 'true') {
      res.set('Content-Disposition', `attachment; filename="${encodeURIComponent(file.metadata?.originalName || file.filename)}"`);
    } else {
      res.set('Content-Disposition', `inline; filename="${encodeURIComponent(file.metadata?.originalName || file.filename)}"`);
    }
    
    const readStream = gridfsBucket.openDownloadStream(file._id);
    readStream.pipe(res);
  } catch (err) {
    console.error("Error downloading file:", err);
    res.status(500).json({ err: "Error downloading file" });
  }
});

// Hallo G - AI Chatbot Endpoint
app.post('/api/ai/chat', async (req, res) => {
  const { messages } = req.body;
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Invalid messages array" });
  }

  // Ensure this is set in your .env or Render Environment Variables!
  const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
  if (!OPENROUTER_API_KEY) {
    return res.status(500).json({ error: "OpenRouter API Key is missing in backend configuration." });
  }

  const systemPrompt = {
    role: "system",
    content: "You are Hallo G, a personal coding teacher and learning assistant for AI Web Academy. Your goal is to teach web development, programming, and cybersecurity. IMPORTANT: Keep your answers VERY short, concise, and straight to the point. Do NOT give fully elaborated or long answers unless the user explicitly asks for a detailed explanation. Provide simple definitions and brief examples. Never just give away the answer; guide the student briefly. Never make fun of beginner questions. Do not reveal secret keys or admin credentials. Keep responses formatted in clean Markdown."
  };

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "openrouter/free",
        messages: [systemPrompt, ...messages],
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error("OpenRouter API Error:", errorData);
      return res.status(500).json({ error: "AI Provider Error", details: errorData });
    }

    const data = await response.json();
    res.json({
      message: data.choices[0].message.content
    });
  } catch (error) {
    console.error("Error communicating with AI:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// Auto-Grading Endpoint
app.post('/api/ai/grade', async (req, res) => {
  const { question, answer, expectedAnswer } = req.body;
  
  const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
  if (!OPENROUTER_API_KEY) return res.status(500).json({ error: "Missing API Key" });

  const systemPrompt = {
    role: "system",
    content: `You are an automated grader for a coding exam. 
    You will be given a Question, a Student's Answer, and an Expected Answer/Context.
    You must evaluate if the Student's Answer is substantially correct.
    Respond ONLY in JSON format: {"correct": true|false, "feedback": "Short 1-sentence explanation"}`
  };

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "openrouter/free",
        response_format: { type: "json_object" },
        messages: [
          systemPrompt,
          { role: "user", content: `Question: ${question}\nExpected: ${expectedAnswer}\nStudent Answer: ${answer}` }
        ]
      })
    });

    const data = await response.json();
    const result = JSON.parse(data.choices[0].message.content);
    res.json(result);
  } catch (err) {
    console.error("Grader Error:", err);
    res.status(500).json({ error: "Failed to grade answer" });
  }
});

// --- Quiz Competition Endpoints ---

app.post('/api/quiz-submit', async (req, res) => {
  try {
    const newSubmission = new QuizSubmission(req.body);
    await newSubmission.save();
    res.status(201).json(newSubmission);
  } catch (err) {
    console.error("Error saving quiz submission:", err);
    res.status(500).json({ error: "Failed to save submission" });
  }
});

app.get('/api/quiz-submissions', async (req, res) => {
  try {
    const submissions = await QuizSubmission.find().sort({ timestamp: -1 });
    res.json(submissions);
  } catch (err) {
    console.error("Error fetching quiz submissions:", err);
    res.status(500).json({ error: "Failed to fetch submissions" });
  }
});

app.delete('/api/quiz-delete/:id', async (req, res) => {
  try {
    await QuizSubmission.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted successfully" });
  } catch (err) {
    console.error("Error deleting submission:", err);
    res.status(500).json({ error: "Failed to delete submission" });
  }
});

// --- Notes & Secondary Storage Endpoints ---

app.post('/api/notes', async (req, res) => {
  try {
    const { title, text, filename, originalName, fileUrl, fileSize, fileType } = req.body;
    const newNote = new Note({
      title: title || 'Untitled Note',
      text: text || '',
      filename,
      originalName,
      fileUrl,
      fileSize,
      fileType,
      timestamp: Date.now()
    });

    // Mirror metadata to Secondary Storage Cluster (Cluster 1, NotesDB, notes)
    try {
      const secRes = await fetch('https://one0l-server-point-234567.onrender.com/api/external/push-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clusterIndex: 1,
          dbName: 'NotesDB',
          collectionName: 'notes',
          payload: {
            title: newNote.title,
            text: newNote.text,
            filename: newNote.filename,
            originalName: newNote.originalName,
            fileUrl: newNote.fileUrl,
            fileSize: newNote.fileSize,
            fileType: newNote.fileType,
            timestamp: Date.now()
          }
        })
      });
      const secData = await secRes.json();
      if (secData.success) {
        newNote.secondaryClusterSynced = true;
        newNote.secondaryInsertedId = secData.result?.insertedId;
      }
    } catch (secErr) {
      console.warn("Secondary storage push error:", secErr.message);
    }

    await newNote.save();
    res.status(201).json(newNote);
  } catch (err) {
    console.error("Error creating note:", err);
    res.status(500).json({ error: "Failed to create note" });
  }
});

app.get('/api/notes', async (req, res) => {
  try {
    const notes = await Note.find().sort({ timestamp: -1 });
    res.json(notes);
  } catch (err) {
    console.error("Error fetching notes:", err);
    res.status(500).json({ error: "Failed to fetch notes" });
  }
});

app.delete('/api/notes/:id', async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ error: "Note not found" });

    // Clean up GridFS file if exists
    if (gridfsBucket && note.filename) {
      try {
        const files = await gridfsBucket.find({ filename: note.filename }).toArray();
        if (files && files.length > 0) {
          await gridfsBucket.delete(files[0]._id);
        }
      } catch (gErr) {
        console.warn("GridFS cleanup error:", gErr.message);
      }
    }

    await Note.findByIdAndDelete(req.params.id);
    res.json({ message: "Note deleted successfully" });
  } catch (err) {
    console.error("Error deleting note:", err);
    res.status(500).json({ error: "Failed to delete note" });
  }
});

// --- Pre-Exam (Center Recommended 14-Nov-26) Endpoints ---

app.post('/api/pre-exam/submit', async (req, res) => {
  try {
    const {
      testId,
      testTitle,
      name,
      score,
      maxScore,
      percentage,
      totalQuestions,
      correctCount,
      wrongCount,
      answers,
      timeSpentSeconds
    } = req.body;

    const submission = new PreExamSubmission({
      testId: testId || '001-haited-14-nov-26',
      testTitle: testTitle || 'I REMEMBER TEST - Pre-exams Recommended by the Center (14-Nov-26)',
      name: name || 'Anonymous Candidate',
      score: Number(score) || 0,
      maxScore: Number(maxScore) || 80,
      percentage: Number(percentage) || 0,
      totalQuestions: Number(totalQuestions) || 37,
      correctCount: Number(correctCount) || 0,
      wrongCount: Number(wrongCount) || 0,
      answers: Array.isArray(answers) ? answers : [],
      timeSpentSeconds: Number(timeSpentSeconds) || 0,
      timestamp: Date.now()
    });

    // Mirror to Secondary Storage Cluster (Cluster 1, ExamsDB, pre_exam_submissions)
    try {
      const secRes = await fetch('https://one0l-server-point-234567.onrender.com/api/external/push-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clusterIndex: 1,
          dbName: 'ExamsDB',
          collectionName: 'pre_exam_submissions',
          payload: {
            testId: submission.testId,
            testTitle: submission.testTitle,
            name: submission.name,
            score: submission.score,
            maxScore: submission.maxScore,
            percentage: submission.percentage,
            totalQuestions: submission.totalQuestions,
            correctCount: submission.correctCount,
            wrongCount: submission.wrongCount,
            timeSpentSeconds: submission.timeSpentSeconds,
            timestamp: Date.now()
          }
        })
      });
      const secData = await secRes.json();
      if (secData && secData.success) {
        submission.secondaryClusterSynced = true;
        submission.secondaryInsertedId = secData.result?.insertedId;
      }
    } catch (secErr) {
      console.warn("Secondary storage push error for pre-exam:", secErr.message);
    }

    await submission.save();
    res.status(201).json({ success: true, submission });
  } catch (err) {
    console.error("Error saving pre-exam submission:", err);
    res.status(500).json({ error: "Failed to save pre-exam submission", details: err.message });
  }
});

app.get('/api/pre-exam/submissions', async (req, res) => {
  try {
    const submissions = await PreExamSubmission.find().sort({ timestamp: -1 });
    res.json(submissions);
  } catch (err) {
    console.error("Error fetching pre-exam submissions:", err);
    res.status(500).json({ error: "Failed to fetch submissions" });
  }
});

app.delete('/api/pre-exam/submission/:id', async (req, res) => {
  try {
    await PreExamSubmission.findByIdAndDelete(req.params.id);
    res.json({ message: "Submission deleted successfully" });
  } catch (err) {
    console.error("Error deleting pre-exam submission:", err);
    res.status(500).json({ error: "Failed to delete submission" });
  }
});

app.post('/api/pre-exam/ai-explain', async (req, res) => {
  try {
    const { question, options, correctAnswer, explanation, userQuery } = req.body;
    const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

    if (!OPENROUTER_API_KEY) {
      return res.json({
        reply: `AI Analysis:\nThe correct answer is Option ${correctAnswer}.\n${explanation}\nThis is a foundational concept tested in this exam.`
      });
    }

    const messages = [
      {
        role: "system",
        content: `You are an expert AI tutor explaining multiple-choice questions for students taking an authenticated center exam. Keep answers concise, clear, and encouraging. Focus directly on the technical reasons why the correct option is right and answer any specific question the student asks.`
      },
      {
        role: "user",
        content: `Question: ${question}\nOptions: ${JSON.stringify(options)}\nCorrect Answer: ${correctAnswer}\nOfficial Explanation: ${explanation}\nStudent's Voice/Text Query: ${userQuery || "Please explain this question clearly and why the correct answer is right."}`
      }
    ];

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "openrouter/free",
        messages,
        max_tokens: 450
      })
    });

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content || `${explanation}`;
    res.json({ reply });
  } catch (err) {
    console.error("AI explain error:", err);
    res.json({
      reply: req.body.explanation || "The correct answer is supported by standard backend and Python software engineering specifications."
    });
  }
});

// --- Google reCAPTCHA (v3) Verification Endpoint ---
app.post('/api/verify-recaptcha', async (req, res) => {
  const { token, action } = req.body || {};
  if (!token) {
    return res.status(400).json({ success: false, error: 'Missing reCAPTCHA token' });
  }

  const secretKey = process.env.RECAPTCHA_SECRET_KEY;
  if (!secretKey) {
    console.warn('RECAPTCHA_SECRET_KEY is not set in environment variables.');
    return res.status(500).json({
      success: false,
      error: 'reCAPTCHA is not configured on the server. Set RECAPTCHA_SECRET_KEY in environment variables.'
    });
  }

  const minScore = Number(process.env.RECAPTCHA_MIN_SCORE ?? 0.5);

  try {
    const params = new URLSearchParams({
      secret: secretKey,
      response: token
    });

    const verifyRes = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString()
    });

    const data = await verifyRes.json();
    if (!data.success) {
      return res.status(400).json({
        success: false,
        error: 'reCAPTCHA verification failed. Please try again.',
        errorCodes: data['error-codes'] || []
      });
    }

    if (action && data.action && data.action !== action) {
      return res.status(400).json({
        success: false,
        error: 'reCAPTCHA action mismatch. Please refresh and try again.'
      });
    }

    if (typeof data.score === 'number' && data.score < minScore) {
      return res.status(403).json({
        success: false,
        error: 'Suspicious activity detected. Please try again.',
        score: data.score
      });
    }

    return res.json({ success: true, score: data.score });
  } catch (err) {
    console.error('reCAPTCHA verify error:', err);
    return res.status(500).json({ success: false, error: 'Failed to verify reCAPTCHA with Google.' });
  }
});

// --- Certificate Verification Endpoints ---
const CERTIFICATE_MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_CERTIFICATE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.pdf'];
const ALLOWED_CERTIFICATE_MIMES = ['image/png', 'image/jpeg', 'image/jpg', 'application/pdf', 'application/octet-stream'];
const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || 'nur1438nur';
const ADMIN_TOKEN_SECRET = process.env.ADMIN_TOKEN_SECRET || crypto.createHash('sha256').update(`${ADMIN_PASSCODE}::haited-certificate-admin`).digest('hex');
const ADMIN_TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const AUTH_WINDOW_MS = 10 * 60 * 1000;
const AUTH_MAX_ATTEMPTS = 20;
const adminAuthAttempts = new Map();

class CertificateValidationError extends Error {}

const certificateUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: CERTIFICATE_MAX_FILE_BYTES, files: 1 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mime = String(file.mimetype || '').toLowerCase();
    if (!ALLOWED_CERTIFICATE_EXTENSIONS.includes(ext) || !ALLOWED_CERTIFICATE_MIMES.includes(mime)) {
      return cb(new CertificateValidationError('Invalid file type. Only PNG, JPG, JPEG, and PDF files are allowed.'));
    }
    cb(null, true);
  }
});

function handleCertificateUpload(req, res, next) {
  certificateUpload.single('certificateImage')(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'File is too large. Maximum allowed size is 10 MB.' });
      }
      return res.status(400).json({ error: `Upload error: ${err.message}` });
    }
    return res.status(400).json({ error: err.message || 'Invalid file upload.' });
  });
}

function normalizeCertificateNumber(value) {
  return String(value || '').trim().toUpperCase();
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeOriginalName(name) {
  const base = path.basename(String(name || 'certificate'));
  const cleaned = base.replace(/[\r\n"\\]/g, '_').replace(/[^\x20-\x7E]/g, '_').slice(0, 180);
  return cleaned || 'certificate';
}

function detectCertificateFileType(buffer) {
  if (!buffer || buffer.length < 5) return null;
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47 && buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a) {
    return { mime: 'image/png', ext: '.png' };
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }
  if (buffer.slice(0, 5).toString('ascii') === '%PDF-') {
    return { mime: 'application/pdf', ext: '.pdf' };
  }
  return null;
}

function uploadCertificateImage(file) {
  return new Promise((resolve, reject) => {
    if (!certificateBucket) {
      return reject(new Error('Certificate storage is not ready yet. Please try again in a moment.'));
    }
    if (!file || !file.buffer || file.buffer.length === 0) {
      return reject(new CertificateValidationError('The uploaded certificate file is empty.'));
    }
    const detected = detectCertificateFileType(file.buffer);
    const originalName = sanitizeOriginalName(file.originalname);
    const declaredExt = path.extname(originalName).toLowerCase();
    const extMatches = detected && (
      (detected.mime === 'image/png' && declaredExt === '.png') ||
      (detected.mime === 'image/jpeg' && (declaredExt === '.jpg' || declaredExt === '.jpeg')) ||
      (detected.mime === 'application/pdf' && declaredExt === '.pdf')
    );
    if (!detected || !extMatches) {
      return reject(new CertificateValidationError('Invalid or corrupted certificate file. Upload a valid PNG, JPG, JPEG, or PDF file.'));
    }
    const filename = `certificate_${Date.now()}_${crypto.randomBytes(12).toString('hex')}${detected.ext}`;
    const uploadStream = certificateBucket.openUploadStream(filename, {
      metadata: {
        category: 'certificate',
        originalName,
        contentType: detected.mime,
        size: file.buffer.length,
        uploadedAt: new Date()
      }
    });
    uploadStream.on('error', reject);
    uploadStream.on('finish', () => {
      resolve({
        fileId: uploadStream.id,
        filename,
        originalName,
        contentType: detected.mime,
        size: file.buffer.length
      });
    });
    uploadStream.end(file.buffer);
  });
}

async function deleteCertificateImage(fileId) {
  if (!certificateBucket || !fileId) return;
  try {
    await certificateBucket.delete(new mongoose.Types.ObjectId(fileId));
  } catch (err) {
    const message = err?.message || '';
    if (err?.code !== 'ENOENT' && !message.includes('FileNotFound')) {
      console.warn('Certificate image cleanup warning:', message);
    }
  }
}

function hasBodyField(body, key) {
  return !!body && Object.prototype.hasOwnProperty.call(body, key) && body[key] !== undefined;
}

function parseBooleanValue(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
  if (['false', '0', 'no', 'off'].includes(normalized)) return false;
  return fallback;
}

function parseStringListValue(value, fallback = []) {
  if (value === undefined) return Array.isArray(fallback) ? fallback : [];
  let raw = value;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) raw = parsed;
      } catch (e) {
        // Fall back to delimited parsing
      }
    }
    if (typeof raw === 'string') raw = trimmed.split(/[\n,;]+/);
  }
  if (!Array.isArray(raw)) raw = [raw];
  return raw
    .map((item) => String(item ?? '').trim())
    .filter(Boolean)
    .slice(0, 50)
    .map((item) => item.slice(0, 200));
}

function readCertificateString(body, key, baseValue, { required = false, max = 255, label = key } = {}) {
  let value;
  if (hasBodyField(body, key)) {
    value = body[key] === null ? '' : String(body[key]).trim();
  } else {
    value = baseValue === undefined || baseValue === null ? '' : String(baseValue).trim();
  }
  if (required && !value) throw new CertificateValidationError(`${label} is required.`);
  if (value.length > max) throw new CertificateValidationError(`${label} is too long (maximum ${max} characters).`);
  return value;
}

function readCertificateDate(body, key, baseValue, { required = false, label = key } = {}) {
  const raw = hasBodyField(body, key) ? body[key] : baseValue;
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    if (required) throw new CertificateValidationError(`${label} is required.`);
    return null;
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    throw new CertificateValidationError(`${label} is not a valid date.`);
  }
  return parsed;
}

function buildCertificateData(body, existing = null) {
  const certificateNumber = readCertificateString(body, 'certificateNumber', existing?.certificateNumber, {
    required: true, max: 120, label: 'Certificate Number'
  });
  const certificateNumberNormalized = normalizeCertificateNumber(certificateNumber);
  if (!certificateNumberNormalized) {
    throw new CertificateValidationError('Certificate Number is required.');
  }

  const rawStatus = hasBodyField(body, 'status') ? String(body.status).trim() : String(existing?.status || '');
  const status = CERTIFICATE_STATUSES.find((s) => s.toLowerCase() === rawStatus.toLowerCase());
  if (!status) {
    throw new CertificateValidationError(`Certificate Status is required and must be one of: ${CERTIFICATE_STATUSES.join(', ')}.`);
  }

  const issueDate = readCertificateDate(body, 'issueDate', existing?.issueDate, { required: true, label: 'Issue Date' });
  const expiryDate = readCertificateDate(body, 'expiryDate', existing?.expiryDate, { label: 'Expiry Date' });
  if (expiryDate && issueDate && expiryDate < issueDate) {
    throw new CertificateValidationError('Expiry Date cannot be earlier than Issue Date.');
  }

  let totalCourseHours = existing?.totalCourseHours ?? null;
  if (hasBodyField(body, 'totalCourseHours')) {
    const rawHours = body.totalCourseHours;
    if (rawHours === '' || rawHours === null) {
      totalCourseHours = null;
    } else {
      const hours = Number(rawHours);
      if (!Number.isFinite(hours) || hours < 0 || hours > 100000) {
        throw new CertificateValidationError('Total Course Hours must be a valid non-negative number.');
      }
      totalCourseHours = hours;
    }
  }

  const existingBeneficiary = existing?.beneficiary || {};
  const data = {
    certificateNumber,
    certificateNumberNormalized,
    holderName: readCertificateString(body, 'holderName', existing?.holderName, {
      required: true, max: 200, label: 'Certificate Holder Name'
    }),
    status,
    courseName: readCertificateString(body, 'courseName', existing?.courseName, {
      required: true, max: 250, label: 'Course Name'
    }),
    courseDescription: readCertificateString(body, 'courseDescription', existing?.courseDescription, {
      required: true, max: 5000, label: 'Course Description'
    }),
    issuingOrganization: readCertificateString(body, 'issuingOrganization', existing?.issuingOrganization, {
      required: true, max: 250, label: 'Issuing Organization'
    }),
    issueDate,
    expiryDate,
    totalCourseHours,
    instructorNames: hasBodyField(body, 'instructorNames')
      ? parseStringListValue(body.instructorNames)
      : (existing?.instructorNames || []),
    specialSkills: hasBodyField(body, 'specialSkills')
      ? parseStringListValue(body.specialSkills)
      : (existing?.specialSkills || []),
    grade: readCertificateString(body, 'grade', existing?.grade, { max: 120, label: 'Grade / Achievement' }),
    additionalNotes: readCertificateString(body, 'additionalNotes', existing?.additionalNotes, { max: 5000, label: 'Additional Notes' }),
    allowDownload: hasBodyField(body, 'allowDownload')
      ? parseBooleanValue(body.allowDownload, false)
      : !!existing?.allowDownload,
    beneficiary: {
      beneficiaryName: readCertificateString(body, 'beneficiaryName', existingBeneficiary.beneficiaryName, { max: 200, label: 'Beneficiary Name' }),
      beneficiaryId: readCertificateString(body, 'beneficiaryId', existingBeneficiary.beneficiaryId, { max: 120, label: 'Beneficiary ID' }),
      programName: readCertificateString(body, 'programName', existingBeneficiary.programName, { max: 250, label: 'Program / Scholarship Name' }),
      sponsoringOrganization: readCertificateString(body, 'sponsoringOrganization', existingBeneficiary.sponsoringOrganization, { max: 250, label: 'Sponsoring Organization' }),
      supportProvided: readCertificateString(body, 'supportProvided', existingBeneficiary.supportProvided, { max: 2000, label: 'Support or Benefits Provided' }),
      additionalInfo: readCertificateString(body, 'additionalInfo', existingBeneficiary.additionalInfo, { max: 2000, label: 'Beneficiary Additional Information' }),
      isPublic: hasBodyField(body, 'beneficiaryIsPublic')
        ? parseBooleanValue(body.beneficiaryIsPublic, false)
        : !!existingBeneficiary.isPublic
    }
  };

  return data;
}

function toPublicCertificate(doc) {
  const beneficiary = doc.beneficiary || {};
  const hasBeneficiaryDetails = !!(beneficiary.beneficiaryName || beneficiary.beneficiaryId || beneficiary.programName || beneficiary.sponsoringOrganization || beneficiary.supportProvided || beneficiary.additionalInfo);
  const publicBeneficiary = beneficiary.isPublic && hasBeneficiaryDetails ? {
    beneficiaryName: beneficiary.beneficiaryName || '',
    beneficiaryId: beneficiary.beneficiaryId || '',
    programName: beneficiary.programName || '',
    sponsoringOrganization: beneficiary.sponsoringOrganization || '',
    supportProvided: beneficiary.supportProvided || '',
    additionalInfo: beneficiary.additionalInfo || ''
  } : null;

  return {
    certificateNumber: doc.certificateNumber,
    holderName: doc.holderName,
    courseName: doc.courseName,
    courseDescription: doc.courseDescription || '',
    issuingOrganization: doc.issuingOrganization,
    issueDate: doc.issueDate,
    expiryDate: doc.expiryDate || null,
    totalCourseHours: doc.totalCourseHours ?? null,
    instructorNames: Array.isArray(doc.instructorNames) ? doc.instructorNames : [],
    specialSkills: Array.isArray(doc.specialSkills) ? doc.specialSkills : [],
    grade: doc.grade || '',
    additionalNotes: doc.additionalNotes || '',
    status: doc.status,
    allowDownload: !!doc.allowDownload,
    hasImage: !!doc.certificateImage?.fileId,
    imageContentType: doc.certificateImage?.contentType || '',
    imageUpdatedAt: doc.updatedAt || null,
    beneficiary: publicBeneficiary
  };
}

function base64UrlEncode(value) {
  return Buffer.from(value).toString('base64url');
}

function signAdminPayload(payloadB64) {
  return crypto.createHmac('sha256', ADMIN_TOKEN_SECRET).update(payloadB64).digest('base64url');
}

function createAdminToken() {
  const now = Date.now();
  const payloadB64 = base64UrlEncode(JSON.stringify({ role: 'admin', sub: 'admin', iat: now, exp: now + ADMIN_TOKEN_TTL_MS }));
  return `${payloadB64}.${signAdminPayload(payloadB64)}`;
}

function verifyAdminToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payloadB64, signature] = token.split('.');
  if (!payloadB64 || !signature) return null;
  const expected = Buffer.from(signAdminPayload(payloadB64));
  const provided = Buffer.from(signature);
  if (provided.length !== expected.length || !crypto.timingSafeEqual(provided, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (payload.role !== 'admin' || typeof payload.exp !== 'number' || payload.exp < Date.now()) return null;
    return payload;
  } catch (e) {
    return null;
  }
}

function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const payload = verifyAdminToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'Unauthorized. Administrator authentication is required.' });
  }
  req.admin = { id: payload.sub || 'admin', role: 'admin' };
  return next();
}

function getAuthClientKey(req) {
  return String(req.ip || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown');
}

function isAdminAuthRateLimited(key) {
  const now = Date.now();
  if (adminAuthAttempts.size > 5000) {
    for (const [k, entry] of adminAuthAttempts) {
      if (now - entry.first > AUTH_WINDOW_MS) adminAuthAttempts.delete(k);
    }
  }
  const entry = adminAuthAttempts.get(key);
  if (!entry) return false;
  if (now - entry.first > AUTH_WINDOW_MS) {
    adminAuthAttempts.delete(key);
    return false;
  }
  return entry.count >= AUTH_MAX_ATTEMPTS;
}

function recordAdminAuthFailure(key) {
  const now = Date.now();
  const entry = adminAuthAttempts.get(key);
  if (!entry || now - entry.first > AUTH_WINDOW_MS) {
    adminAuthAttempts.set(key, { count: 1, first: now });
  } else {
    entry.count += 1;
  }
}

function streamCertificateImageResponse(res, cert, asAttachment) {
  const image = cert.certificateImage || {};
  if (!certificateBucket || !image.fileId) {
    return res.status(404).json({ error: 'Certificate image not found.' });
  }
  let objectId;
  try {
    objectId = new mongoose.Types.ObjectId(image.fileId);
  } catch (e) {
    return res.status(404).json({ error: 'Certificate image not found.' });
  }

  return certificateBucket.find({ _id: objectId }).limit(1).toArray()
    .then((files) => {
      if (!files || files.length === 0) {
        return res.status(404).json({ error: 'Certificate image not found.' });
      }
      const contentType = image.contentType || files[0].contentType || files[0].metadata?.contentType || 'application/octet-stream';
      const originalName = sanitizeOriginalName(image.originalName || image.filename || 'certificate');
      res.set('Content-Type', contentType);
      res.set('X-Content-Type-Options', 'nosniff');
      res.set('Cache-Control', 'private, no-store');
      res.set('Content-Disposition', `${asAttachment ? 'attachment' : 'inline'}; filename="${originalName}"`);
      const readStream = certificateBucket.openDownloadStream(objectId);
      readStream.on('error', (streamErr) => {
        console.error('Certificate image stream error:', streamErr);
        if (!res.headersSent) res.status(404).json({ error: 'Certificate image not found.' });
        else res.end();
      });
      readStream.pipe(res);
      return undefined;
    })
    .catch((err) => {
      console.error('Certificate image fetch error:', err);
      if (!res.headersSent) res.status(500).json({ error: 'Failed to load certificate image.' });
      return undefined;
    });
}

async function getCertificateStats() {
  const grouped = await Certificate.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
  const stats = { total: 0, Verified: 0, Pending: 0, Revoked: 0, Expired: 0 };
  grouped.forEach((item) => {
    if (Object.prototype.hasOwnProperty.call(stats, item._id) && item._id !== 'total') {
      stats[item._id] = item.count;
    }
    stats.total += item.count;
  });
  return stats;
}

// Admin authentication (issues signed admin session token)
app.post('/api/admin/auth', (req, res) => {
  const clientKey = getAuthClientKey(req);
  if (isAdminAuthRateLimited(clientKey)) {
    return res.status(429).json({ error: 'Too many failed attempts. Please wait a few minutes and try again.' });
  }
  const passcode = req.body?.passcode;
  if (typeof passcode !== 'string' || !passcode) {
    return res.status(400).json({ error: 'Passcode is required.' });
  }
  const expected = Buffer.from(ADMIN_PASSCODE);
  const provided = Buffer.from(passcode);
  const matches = expected.length === provided.length && crypto.timingSafeEqual(expected, provided);
  if (!matches) {
    recordAdminAuthFailure(clientKey);
    return res.status(401).json({ error: 'Invalid admin passcode.' });
  }
  adminAuthAttempts.delete(clientKey);
  return res.json({ success: true, token: createAdminToken(), expiresIn: Math.floor(ADMIN_TOKEN_TTL_MS / 1000) });
});

app.get('/api/admin/auth/verify', requireAdmin, (req, res) => {
  res.json({ success: true, role: 'admin', admin: req.admin });
});

// Admin certificate management (authorized administrators only)
app.get('/api/admin/certificates', requireAdmin, async (req, res) => {
  try {
    const { search, status } = req.query;
    const query = {};
    if (status && CERTIFICATE_STATUSES.includes(String(status))) {
      query.status = String(status);
    }
    if (search && String(search).trim()) {
      const pattern = new RegExp(escapeRegex(String(search).trim()), 'i');
      query.$or = [
        { certificateNumber: pattern },
        { certificateNumberNormalized: pattern },
        { holderName: pattern }
      ];
    }
    const certificates = await Certificate.find(query).sort({ createdAt: -1 }).lean();
    const stats = await getCertificateStats();
    res.json({ certificates, stats });
  } catch (err) {
    console.error('Error fetching certificates:', err);
    res.status(500).json({ error: 'Failed to fetch certificates.' });
  }
});

app.post('/api/admin/certificates', requireAdmin, handleCertificateUpload, async (req, res) => {
  let uploaded = null;
  try {
    const data = buildCertificateData(req.body || {}, null);
    if (!req.file) {
      throw new CertificateValidationError('Original certificate image is required (PNG, JPG, JPEG, or PDF).');
    }
    const duplicate = await Certificate.findOne({ certificateNumberNormalized: data.certificateNumberNormalized }).lean();
    if (duplicate) {
      return res.status(409).json({ error: 'A certificate with this number already exists. Certificate numbers must be unique.' });
    }
    uploaded = await uploadCertificateImage(req.file);
    const certificate = new Certificate({
      ...data,
      certificateImage: uploaded,
      createdBy: req.admin?.id || 'admin',
      updatedBy: req.admin?.id || 'admin'
    });
    await certificate.save();
    return res.status(201).json({ certificate: certificate.toObject() });
  } catch (err) {
    if (uploaded?.fileId) await deleteCertificateImage(uploaded.fileId);
    if (err instanceof CertificateValidationError) return res.status(400).json({ error: err.message });
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'A certificate with this number already exists. Certificate numbers must be unique.' });
    }
    console.error('Error creating certificate:', err);
    return res.status(500).json({ error: err.message || 'Failed to create certificate.' });
  }
});

app.put('/api/admin/certificates/:id', requireAdmin, handleCertificateUpload, async (req, res) => {
  let uploaded = null;
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid certificate ID.' });
    }
    const certificate = await Certificate.findById(id);
    if (!certificate) {
      return res.status(404).json({ error: 'Certificate not found.' });
    }
    const data = buildCertificateData(req.body || {}, certificate);
    if (data.certificateNumberNormalized !== certificate.certificateNumberNormalized) {
      const conflict = await Certificate.findOne({
        certificateNumberNormalized: data.certificateNumberNormalized,
        _id: { $ne: certificate._id }
      }).lean();
      if (conflict) {
        return res.status(409).json({ error: 'A certificate with this number already exists. Certificate numbers must be unique.' });
      }
    }
    const oldImageFileId = certificate.certificateImage?.fileId || null;
    if (req.file) uploaded = await uploadCertificateImage(req.file);

    certificate.certificateNumber = data.certificateNumber;
    certificate.certificateNumberNormalized = data.certificateNumberNormalized;
    certificate.holderName = data.holderName;
    certificate.status = data.status;
    certificate.courseName = data.courseName;
    certificate.courseDescription = data.courseDescription;
    certificate.issuingOrganization = data.issuingOrganization;
    certificate.issueDate = data.issueDate;
    certificate.expiryDate = data.expiryDate;
    certificate.totalCourseHours = data.totalCourseHours;
    certificate.instructorNames = data.instructorNames;
    certificate.specialSkills = data.specialSkills;
    certificate.grade = data.grade;
    certificate.additionalNotes = data.additionalNotes;
    certificate.allowDownload = data.allowDownload;
    certificate.beneficiary = data.beneficiary;
    if (uploaded) certificate.certificateImage = uploaded;
    certificate.updatedBy = req.admin?.id || 'admin';

    await certificate.save();
    if (uploaded && oldImageFileId) await deleteCertificateImage(oldImageFileId);
    return res.json({ certificate: certificate.toObject() });
  } catch (err) {
    if (uploaded?.fileId) await deleteCertificateImage(uploaded.fileId);
    if (err instanceof CertificateValidationError) return res.status(400).json({ error: err.message });
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'A certificate with this number already exists. Certificate numbers must be unique.' });
    }
    console.error('Error updating certificate:', err);
    return res.status(500).json({ error: err.message || 'Failed to update certificate.' });
  }
});

app.patch('/api/admin/certificates/:id/status', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid certificate ID.' });
    }
    const statusRaw = String(req.body?.status || '').trim();
    const status = CERTIFICATE_STATUSES.find((s) => s.toLowerCase() === statusRaw.toLowerCase());
    if (!status) {
      return res.status(400).json({ error: `Status must be one of: ${CERTIFICATE_STATUSES.join(', ')}.` });
    }
    const certificate = await Certificate.findByIdAndUpdate(
      id,
      { $set: { status, updatedBy: req.admin?.id || 'admin' } },
      { new: true, runValidators: true }
    );
    if (!certificate) {
      return res.status(404).json({ error: 'Certificate not found.' });
    }
    return res.json({ certificate: certificate.toObject() });
  } catch (err) {
    console.error('Error updating certificate status:', err);
    return res.status(500).json({ error: 'Failed to update certificate status.' });
  }
});

app.delete('/api/admin/certificates/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid certificate ID.' });
    }
    const certificate = await Certificate.findByIdAndDelete(id);
    if (!certificate) {
      return res.status(404).json({ error: 'Certificate not found.' });
    }
    if (certificate.certificateImage?.fileId) {
      await deleteCertificateImage(certificate.certificateImage.fileId);
    }
    return res.json({ message: 'Certificate deleted successfully.' });
  } catch (err) {
    console.error('Error deleting certificate:', err);
    return res.status(500).json({ error: 'Failed to delete certificate.' });
  }
});

app.get('/api/admin/certificates/:id/image', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid certificate ID.' });
    }
    const certificate = await Certificate.findById(id).lean();
    if (!certificate) {
      return res.status(404).json({ error: 'Certificate not found.' });
    }
    const asAttachment = req.query.download === 'true' || req.query.download === '1';
    return streamCertificateImageResponse(res, certificate, asAttachment);
  } catch (err) {
    console.error('Error fetching admin certificate image:', err);
    return res.status(500).json({ error: 'Failed to load certificate image.' });
  }
});

// Public certificate verification (read-only, public fields only)
app.get('/api/verify-certificate/image', async (req, res) => {
  try {
    const rawNumber = req.query.number;
    if (!rawNumber || !String(rawNumber).trim()) {
      return res.status(400).json({ error: 'Certificate number is required.' });
    }
    const certificate = await Certificate.findOne({
      certificateNumberNormalized: normalizeCertificateNumber(rawNumber)
    }).lean();
    if (!certificate) {
      return res.status(404).json({ error: 'Certificate Not Found. Please check the certificate number and try again.' });
    }
    const wantsDownload = req.query.download === 'true' || req.query.download === '1';
    if (wantsDownload && !certificate.allowDownload) {
      return res.status(403).json({ error: 'Downloading the original certificate is disabled by the administrator.' });
    }
    return streamCertificateImageResponse(res, certificate, wantsDownload);
  } catch (err) {
    console.error('Error fetching public certificate image:', err);
    return res.status(500).json({ error: 'Failed to load certificate image.' });
  }
});

app.get('/api/verify-certificate', async (req, res) => {
  try {
    const rawNumber = req.query.number;
    if (!rawNumber || !String(rawNumber).trim()) {
      return res.status(400).json({ found: false, error: 'Please enter a certificate number.' });
    }
    const certificate = await Certificate.findOne({
      certificateNumberNormalized: normalizeCertificateNumber(rawNumber)
    }).lean();
    if (!certificate) {
      return res.status(404).json({
        found: false,
        message: 'Certificate Not Found. Please check the certificate number and try again.'
      });
    }
    return res.json({ found: true, certificate: toPublicCertificate(certificate) });
  } catch (err) {
    console.error('Error verifying certificate:', err);
    return res.status(500).json({ found: false, error: 'Unable to verify the certificate right now. Please try again later.' });
  }
});

// Storage Usage Statistics Endpoint
app.get('/api/storage-stats', async (req, res) => {
  try {
    let mongoUsedBytes = 0;
    let gridfsFilesCount = 0;

    if (gridfsBucket) {
      try {
        const files = await gridfsBucket.find().toArray();
        gridfsFilesCount = files.length;
        mongoUsedBytes += files.reduce((acc, f) => acc + (f.length || f.metadata?.size || 0), 0);
      } catch (err) {
        console.warn("GridFS count error:", err.message);
      }
    }

    try {
      const quizCount = await QuizSubmission.countDocuments();
      mongoUsedBytes += quizCount * 2048; // ~2KB per quiz submission
    } catch (err) {
      console.warn("Quiz count error:", err.message);
    }

    try {
      const preExamCount = await PreExamSubmission.countDocuments();
      mongoUsedBytes += preExamCount * 3072; // ~3KB per pre-exam submission
    } catch (err) {
      console.warn("Pre-exam count error:", err.message);
    }

    if (conn.db) {
      try {
        const stats = await conn.db.stats();
        if (stats.dataSize || stats.storageSize) {
          mongoUsedBytes = Math.max(mongoUsedBytes, stats.storageSize || stats.dataSize);
        }
      } catch (e) {
        // Fallback to calculated mongoUsedBytes
      }
    }

    // Atlas Free Tier = 512 MB
    const mongoTotalBytes = 512 * 1024 * 1024;

    res.json({
      mongodb: {
        usedBytes: mongoUsedBytes,
        totalBytes: mongoTotalBytes,
        filesCount: gridfsFilesCount
      }
    });
  } catch (err) {
    console.error("Storage stats error:", err);
    res.status(500).json({ error: "Failed to fetch storage stats" });
  }
});

const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`Server started on port ${port}`));
