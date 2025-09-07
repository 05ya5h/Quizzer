import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import pool from './db.js';
import authRoutes from './routes/auth.js';
import quizRoutes from './routes/quizzes.js';
import questionRoutes from './routes/questions.js';
import scoreRoutes from './routes/scores.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();
const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Health check
app.get('/api/health', (req, res) => res.json({ ok: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/scores', scoreRoutes);

// Serve client (static)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientPath = path.join(__dirname, '../../client');
if (fs.existsSync(clientPath)) app.use('/', express.static(clientPath));

// Start server
const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`Server running on http://localhost:${port}`));

// --- Removed schema.sql reading since DB is already created ---
// const schemaPath = path.join(__dirname, './schema.sql');
// fs.readFile(schemaPath, 'utf8', async (err, sql) => {
//   if (err) return console.warn('Could not read schema.sql');
//   try {
//     await pool.query(sql);
//     console.log('Database schema ensured.');
//   } catch (e) {
//     console.error('Schema init failed:', e.message);
//   }
// });
