import { Router } from 'express';
import pool from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Submit answer
router.post('/answer', requireAuth, async (req, res) => {
  const { quiz_id, question_id, selected_option } = req.body;
  const { rows: qrows } = await pool.query(
    'SELECT correct_option FROM questions WHERE id=$1 AND quiz_id=$2',
    [question_id, quiz_id]
  );
  if (qrows.length === 0) return res.status(404).json({ error: 'Question not found' });

  const correct = qrows[0].correct_option === selected_option.toUpperCase();

  await pool.query('BEGIN');
  const { rows: srows } = await pool.query(
    'SELECT id, score, attempts FROM user_scores WHERE user_id=$1 AND quiz_id=$2 FOR UPDATE',
    [req.user.id, quiz_id]
  );

  if (srows.length === 0) {
    await pool.query(
      'INSERT INTO user_scores(user_id, quiz_id, score, attempts) VALUES ($1,$2,$3,$4)',
      [req.user.id, quiz_id, correct ? 1 : 0, 1]
    );
  } else {
    await pool.query(
      'UPDATE user_scores SET score=$1, attempts=$2, updated_at=now() WHERE id=$3',
      [srows[0].score + (correct ? 1 : 0), srows[0].attempts + 1, srows[0].id]
    );
  }
  await pool.query('COMMIT');
  res.json({ correct });
});

// My scores
router.get('/me', requireAuth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT s.quiz_id, q.title, s.score, s.attempts, s.updated_at
     FROM user_scores s
     JOIN quizzes q ON q.id = s.quiz_id
     WHERE s.user_id=$1
     ORDER BY s.updated_at DESC`,
    [req.user.id]
  );
  res.json(rows);
});

export default router;
