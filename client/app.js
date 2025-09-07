const API = 'http://localhost:4000';
let token = localStorage.getItem('token') || null;
let currentQuizId = null;
let currentQuestionId = null;

// UI Helpers
const $ = (id) => document.getElementById(id);
const show = (id) => $(id)?.classList.remove('hidden');
const hide = (id) => $(id)?.classList.add('hidden');

function toast(msg) {
  alert(msg);
}

// Set auth state
function setAuthState() {
  if (token) {
    hide('authSection');
    show('dashboard');
    show('logoutBtn');
    hide('loginBtn');
    hide('registerBtn');
    loadQuizzes();
    loadScores();
  } else {
    show('authSection');
    hide('dashboard');
    hide('playground');
    hide('logoutBtn');
    show('loginBtn');
    show('registerBtn');
  }
}

// Tabs
document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    $(btn.dataset.tab)?.classList.add('active');
  });
});

// Auth handlers
$('doRegister')?.addEventListener('click', async () => {
  const payload = {
    name: $('regName').value.trim(),
    email: $('regEmail').value.trim(),
    password: $('regPassword').value
  };
  try {
    const res = await fetch(`${API}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) return toast(data.error || 'Registration failed');
    token = data.token;
    localStorage.setItem('token', token);
    setAuthState();
  } catch (err) {
    toast('Network error');
  }
});

$('doLogin')?.addEventListener('click', async () => {
  const payload = {
    email: $('loginEmail').value.trim(),
    password: $('loginPassword').value
  };
  try {
    const res = await fetch(`${API}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) return toast(data.error || 'Login failed');
    token = data.token;
    localStorage.setItem('token', token);
    setAuthState();
  } catch (err) {
    toast('Network error');
  }
});

$('logoutBtn')?.addEventListener('click', () => {
  token = null;
  localStorage.removeItem('token');
  setAuthState();
});

// Dashboard actions
$('createQuiz')?.addEventListener('click', async () => {
  const payload = {
    title: $('quizTitle').value.trim(),
    description: $('quizDesc').value.trim()
  };
  try {
    const res = await fetch(`${API}/api/quizzes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + token
      },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) return toast(data.error || 'Failed to create quiz');
    $('quizTitle').value = '';
    $('quizDesc').value = '';
    await loadQuizzes();
    toast('Quiz created');
  } catch (err) {
    toast('Network error');
  }
});

$('addQuestion')?.addEventListener('click', async () => {
  const payload = {
    quiz_id: Number($('questionQuizId').value),
    text: $('questionText').value.trim(),
    option_a: $('optA').value.trim(),
    option_b: $('optB').value.trim(),
    option_c: $('optC').value.trim(),
    option_d: $('optD').value.trim(),
    correct_option: $('correctOption').value
  };
  try {
    const res = await fetch(`${API}/api/questions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + token
      },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) return toast(data.error || 'Failed to add question');
    $('questionText').value = '';
    ['optA','optB','optC','optD'].forEach(id => $(id).value = '');
    toast('Question added');
    await loadQuizzes();
  } catch (err) {
    toast('Network error');
  }
});

// Load quizzes
async function loadQuizzes() {
  try {
    const res = await fetch(`${API}/api/quizzes`);
    const data = await res.json();
    const list = $('quizList');
    list.innerHTML = '';
    const select = $('questionQuizId');
    select.innerHTML = '';

    data.forEach(q => {
      const div = document.createElement('div');
      div.className = 'quiz-card';
      div.innerHTML = `
        <h4>${q.title}</h4>
        <div class="quiz-meta">${q.description || ''}</div>
        <div class="quiz-meta">Questions: ${q.question_count || 0}</div>
        <div style="margin-top:10px">
          <button class="btn primary" data-play="${q.id}" data-title="${q.title}">Play</button>
        </div>`;
      list.appendChild(div);

      const opt = document.createElement('option');
      opt.value = q.id;
      opt.textContent = `${q.title} (#${q.id})`;
      select.appendChild(opt);
    });

    list.querySelectorAll('button[data-play]').forEach(btn => {
      btn.addEventListener('click', () => startPlay(btn.dataset.play, btn.dataset.title));
    });
  } catch (err) {
    toast('Failed to load quizzes');
  }
}

// Load scores
async function loadScores() {
  if (!token) return;
  try {
    const res = await fetch(`${API}/api/scores/me`, {
      headers: { Authorization: 'Bearer ' + token }
    });
    const data = await res.json();
    const list = $('scoresList');
    list.innerHTML = '';
    if (!data || data.length === 0) {
      list.innerHTML = '<div class="muted tiny">No scores yet. Answer some questions!</div>';
      return;
    }

    data.forEach(s => {
      const div = document.createElement('div');
      div.className = 'quiz-card';
      const percent = s.attempts ? Math.round((s.score / s.attempts) * 100) : 0;
      div.innerHTML = `
        <strong>${s.title}</strong>
        <div class="quiz-meta">Score: ${s.score} / ${s.attempts} (${percent}%)</div>
        <div class="quiz-meta tiny">Updated: ${new Date(s.updated_at).toLocaleString()}</div>`;
      list.appendChild(div);
    });
  } catch {
    $('scoresList').innerHTML = '<div class="muted tiny">Failed to load scores</div>';
  }
}

// Play quiz
async function startPlay(quizId, title) {
  currentQuizId = Number(quizId);
  $('playQuizTitle').textContent = 'Play — ' + title;
  hide('dashboard');
  show('playground');
  await fetchRandomQuestion();
}

async function fetchRandomQuestion() {
  try {
    const res = await fetch(`${API}/api/quizzes/${currentQuizId}/random-question`);
    const data = await res.json();
    if (!res.ok || !data.id) {
      $('qBox').innerHTML = '<div class="muted">No questions found. Add some first.</div>';
      return;
    }
    currentQuestionId = data.id;
    $('qBox').innerHTML = `
      <div class="question">${data.text}</div>
      <div class="grid two compact mt">
        ${['A','B','C','D'].map(letter =>
          `<button class="btn option" data-opt="${letter}">${letter}. ${data['option_' + letter.toLowerCase()]}</button>`
        ).join('')}
      </div>
      <div id="result" class="mt"></div>
    `;
    document.querySelectorAll('.option').forEach(btn =>
      btn.addEventListener('click', () => submitAnswer(btn.dataset.opt))
    );
  } catch {
    $('qBox').innerHTML = '<div class="muted">Failed to fetch question</div>';
  }
}

async function submitAnswer(opt) {
  if (!token) return toast('Login to play');
  try {
    const res = await fetch(`${API}/api/scores/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ quiz_id: currentQuizId, question_id: currentQuestionId, selected_option: opt })
    });
    const data = await res.json();
    $('result').textContent = data.correct ? '✅ Correct!' : '❌ Wrong. Try another one.';
    await loadScores();
  } catch {
    toast('Failed to submit answer');
  }
}

// UI buttons
$('newQuestion')?.addEventListener('click', fetchRandomQuestion);
$('backToDash')?.addEventListener('click', () => { hide('playground'); show('dashboard'); });
$('loginBtn')?.addEventListener('click', () => { show('authSection'); hide('dashboard'); hide('playground'); document.querySelector('[data-tab="loginTab"]').click(); });
$('registerBtn')?.addEventListener('click', () => {
  show('authSection');
  hide('dashboard');
  hide('playground');
  document.querySelector('[data-tab="registerTab"]').click();
});

