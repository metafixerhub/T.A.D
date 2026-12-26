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

conn.once('open', () => {
  gridfsBucket = new mongoose.mongo.GridFSBucket(conn.db, {
    bucketName: 'uploads'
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
