import { Router } from 'express';
import pool from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Add question
router.post('/', requireAuth, async (req, res) => {
  const { quiz_id, text, option_a, option_b, option_c, option_d, correct_option } = req.body;
  const co = String(correct_option).toUpperCase();
  const { rows } = await pool.query(
    `INSERT INTO questions(quiz_id, text, option_a, option_b, option_c, option_d, correct_option)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [quiz_id, text, option_a, option_b, option_c, option_d, co]
  );
  res.status(201).json(rows[0]);
});

export default router;
