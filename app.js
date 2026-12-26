import 'dotenv/config';
import express from 'express';
import Groq from 'groq-sdk';
import multer from 'multer';

const app = express();
const PORT = process.env.PORT || 3000;

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (!file.originalname.toLowerCase().endsWith('.txt')) {
      return callback(new Error('Please upload a TXT file.'));
    }
    callback(null, true);
  }
});

app.use(express.urlencoded({ extended: true }));

const skills = [
  { name: 'Python', keywords: ['python'] },
  { name: 'SQL', keywords: ['sql', 'mysql', 'postgresql', 'sqlite'] },
  { name: 'Excel', keywords: ['excel', 'microsoft excel', 'spreadsheets'] },
  { name: 'Pandas', keywords: ['pandas'] },
  { name: 'NumPy', keywords: ['numpy'] },
  { name: 'Data Cleaning', keywords: ['data cleaning', 'data cleansing', 'data preprocessing'] },
  { name: 'Data Visualization', keywords: ['data visualization', 'power bi', 'tableau', 'zoho analytics'] },
  { name: 'Statistics', keywords: ['statistics', 'statistical analysis', 'statistical'] },
  { name: 'Relational Databases', keywords: ['relational database', 'relational databases', 'database management'] }
];

function safe(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
}

app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>AI Resume Analyzer</title>
      <style>
        * { box-sizing: border-box; }
        body {
          font-family: Arial, sans-serif;
          background: #f1f5f9;
          margin: 0;
          padding: 30px 15px;
          color: #1e293b;
        }
        .container {
          max-width: 700px;
          margin: 30px auto;
          background: white;
          padding: 35px;
          border-radius: 15px;
          box-shadow: 0 5px 20px rgba(0,0,0,0.08);
        }
        h1 { color: #2563eb; text-align: center; }
        .subtitle {
          text-align: center;
          color: #64748b;
          margin-bottom: 30px;
        }
        label {
          display: block;
          font-weight: bold;
          margin-top: 20px;
        }
        input, textarea {
          width: 100%;
          padding: 13px;
          margin-top: 10px;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          font-size: 15px;
        }
        textarea { resize: vertical; }
        button {
          width: 100%;
          margin-top: 25px;
          padding: 15px;
          background: #2563eb;
          color: white;
          border: none;
          border-radius: 8px;
          font-size: 16px;
          cursor: pointer;
        }
        button:hover { background: #1d4ed8; }
        .note {
          margin-top: 20px;
          font-size: 13px;
          color: #64748b;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>AI Resume Analyzer</h1>
        <p class="subtitle">Compare a resume with a job description.</p>
        <form action="/analyze" method="POST" enctype="multipart/form-data">
          <label>Upload Resume (TXT file)</label>
          <input type="file" name="resume" accept=".txt" required>
          <label>Paste Job Description</label>
          <textarea name="jobDescription" rows="10"
            placeholder="Paste the job description here..." required></textarea>
          <button type="submit">Analyze Resume</button>
        </form>
        <p class="note">Demo version: TXT files only. Avoid uploading private personal information.</p>
      </div>
    </body>
    </html>
  `);
});

app.post('/analyze', (req, res) => {
  upload.single('resume')(req, res, error => {
    if (error) {
      return res.status(400).send(`
        <h2>Upload error</h2>
        <p>${safe(error.message)}</p>
        <a href="/">Go back</a>
      `);
    }

    try {
      if (!req.file) {
        return res.status(400).send('Please upload a resume TXT file.');
      }

      if (typeof req.body.jobDescription !== 'string' ||
          !req.body.jobDescription.trim()) {
        return res.status(400).send('Please enter a job description.');
      }

      const resumeText = req.file.buffer.toString('utf8').toLowerCase();
      const jobText = req.body.jobDescription.toLowerCase();

      const matched = [];
      const missing = [];

      for (const skill of skills) {
        const required = skill.keywords.some(k => jobText.includes(k));
        const found = skill.keywords.some(k => resumeText.includes(k));

        if (!required) continue;

        if (found) matched.push(skill.name);
        else missing.push(skill.name);
      }

      const total = matched.length + missing.length;
      const coverage = total
        ? Math.round((matched.length / total) * 100)
        : 0;

      const matchedHTML = matched.length
        ? matched.map(s => `<li>${safe(s)}</li>`).join('')
        : '<li>No matching skills mentioned.</li>';

      const missingHTML = missing.length
        ? missing.map(s => `<li>${safe(s)}</li>`).join('')
        : '<li>No missing skills from this checklist.</li>';

      const suggestionsHTML = missing.length
        ? missing.map(s =>
            `<li>Consider demonstrating ${safe(s)} through relevant coursework or projects, if you have that experience.</li>`
          ).join('')
        : '<li>Review how clearly your resume demonstrates each skill.</li>';

      res.send(`
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Resume Analysis Results</title>
          <style>
            * { box-sizing: border-box; }
            body {
              font-family: Arial, sans-serif;
              background: #f1f5f9;
              margin: 0;
              padding: 30px 15px;
              color: #1e293b;
            }
            .container {
              max-width: 700px;
              margin: 30px auto;
              background: white;
              padding: 35px;
              border-radius: 15px;
              box-shadow: 0 5px 20px rgba(0,0,0,0.08);
            }
            h1 { color: #2563eb; }
            .score {
              background: #eff6ff;
              padding: 20px;
              border-radius: 10px;
              margin: 20px 0;
            }
            .score h2 { color: #2563eb; }
            .match { color: #15803d; }
            .missing { color: #dc2626; }
            li { margin: 12px 0; }
            .notice {
              color: #64748b;
              font-size: 13px;
              line-height: 1.5;
              margin-top: 25px;
            }
            a {
              display: inline-block;
              margin-top: 15px;
              color: #2563eb;
              text-decoration: none;
              font-weight: bold;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>Resume Analysis Results</h1>
            <div class="score">
              <h2>Keyword Coverage: ${coverage}%</h2>
              <p>${matched.length} matched out of ${total} checklist skills.</p>
            </div>
            <h3 class="match">Matched Skills</h3>
            <ul>${matchedHTML}</ul>
            <h3 class="missing">Skills Not Mentioned</h3>
            <ul>${missingHTML}</ul>
            <h3>Improvement Suggestions</h3>
            <ul>${suggestionsHTML}</ul>
            <p class="notice">
              This is a basic keyword comparison, not an AI hiring prediction.
              A skill not mentioned does not necessarily mean you do not have it.
              Please review the results yourself.
            </p>
            <a href="/">Analyze Another Resume</a>
          </div>
        </body>
        </html>
      `);
    } catch (error) {
      console.error(error);
      res.status(500).send('Something went wrong while analyzing the resume.');
    }
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Resume Analyzer running on port ${PORT}`);
});
