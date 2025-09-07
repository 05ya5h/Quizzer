import { Router } from 'express';
import pool from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Create quiz
router.post('/', requireAuth, async (req, res) => {
  const { title, description } = req.body;
  const { rows } = await pool.query(
    'INSERT INTO quizzes(owner_id, title, description) VALUES ($1,$2,$3) RETURNING *',
    [req.user.id, title, description || null]
  );
  res.status(201).json(rows[0]);
});

// List quizzes
router.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT q.*, (SELECT COUNT(*)::int FROM questions qq WHERE qq.quiz_id=q.id) AS question_count
     FROM quizzes q ORDER BY q.created_at DESC`
  );
  res.json(rows);
});

// Random question from quiz
router.get('/:id/random-question', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, text, option_a, option_b, option_c, option_d
     FROM questions WHERE quiz_id=$1
     ORDER BY RANDOM() LIMIT 1`,
    [req.params.id]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'No questions in this quiz' });
  res.json(rows[0]);
});

export default router;
