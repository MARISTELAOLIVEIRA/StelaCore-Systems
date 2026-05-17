// ============================================================
// SGSI EM CRISE – Lógica Principal do Jogo
// Prof.ª Maristela Oliveira
// ============================================================

'use strict';

// ── Estado global ─────────────────────────────────────────────
const State = {
  userId: null,      // ID do usuário do Supabase
  player: { name: '', surname: '' },
  phase: 0,          // 0=login, 1=briefing, 2=fase1, 3=fase2, 4=fase3, 5=fase4, 6=resultado
  score: 0,
  budget: 200,
  selectedControls: [],
  stats: {
    risk:         75,
    compliance:   25,
    reputation:   50,
    availability: 80,
    maturity:     20,
    financial:    60,
    satisfaction: 50
  },
  eventQueue:    [],
  activeEvent:   null,
  eventTimer:    null,
  eventElapsed:  0,
  phaseTimer:    null,
  phaseElapsed:  0,
  phaseDuration: 0,
  inbox:         [],
  alerts:        [],
  logs:          [],
  selectedInbox: null,
  unreadEmails:  0,
  ambientTimer:  null,
  crisisActive:  false,
  activeEventEmailReviewed: false,
  eventInProgress: false,
  resultTimeout: null,
  rankingPage: 1,
  teacherRankingPage: 1
};

// Perfil de acessibilidade: aumenta o tempo de leitura e resposta.
const ACCESSIBLE_TIME_MULTIPLIER = 1.5;
const PHASE1_DURATION = 120;
const INBOX_REVIEW_BONUS = 2;
const RANKING_PAGE_SIZE = 10;
const TEACHER_RANKING_PAGE_SIZE = 12;
// Durações das fases em segundos
const PHASE_DURATIONS = { 2: 180, 3: 140, 4: 130 };
// Intervalo entre eventos por fase (segundos)
const EVENT_INTERVAL  = { 2: 34, 3: 27, 4: 36 };

// ── Utilitários ───────────────────────────────────────────────
const $ = id => document.getElementById(id);
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const now = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

function shuffleArray(items) {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function scaleTime(seconds) {
  return Math.ceil(seconds * ACCESSIBLE_TIME_MULTIPLIER);
}

function showScreen(id) {
  clearAuthFeedback();
  document.querySelectorAll('.screen').forEach(s => {
    s.classList.remove('active');
    s.setAttribute('aria-hidden', 'true');
  });
  const el = $(id);
  if (el) {
    el.classList.add('active');
    el.removeAttribute('aria-hidden');
    const first = el.querySelector('h1,h2,button,input');
    if (first) first.focus();
  }
}

function clearAuthFeedback() {
  ['login-error', 'register-error'].forEach(msgId => {
    const el = $(msgId);
    if (!el) return;
    el.textContent = '';
    el.style.display = 'none';
    el.classList.remove('auth-error', 'auth-success', 'auth-info');
    el.classList.add('auth-error');
  });

  ['login-loading', 'register-loading'].forEach(loadingId => {
    const el = $(loadingId);
    if (el) el.style.display = 'none';
  });
}

function addLog(message, level = 'info') {
  const body = $('log-body');
  if (!body) return;
  const entry = document.createElement('div');
  entry.className = `log-entry log-${level}`;
  entry.innerHTML = `<span class="log-time">${now()}</span>${message}`;
  entry.setAttribute('aria-label', `Log ${level}: ${message}`);
  body.prepend(entry);
  // Manter até 60 entradas
  while (body.children.length > 60) body.lastChild.remove();
  State.logs.unshift({ time: now(), message, level });
  if (State.logs.length > 60) State.logs.pop();
}

function toast(message, type = 'info', duration = 4000) {
  const container = $('toast-container');
  if (!container) return;
  const t = document.createElement('div');
  t.className = `toast toast-${type}`;
  t.textContent = message;
  t.setAttribute('role', 'status');
  t.setAttribute('aria-live', 'polite');
  container.appendChild(t);
  setTimeout(() => t.remove(), duration);
}

function announce(message) {
  const el = $('aria-announcer');
  if (el) {
    el.textContent = '';
    setTimeout(() => { el.textContent = message; }, 50);
  }
}

// ── Chuva Matrix ─────────────────────────────────────────────
function initMatrixRain() {
  const canvas = $('matrix-rain');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&アイウエオカキクケコSGSI';
  const fontSize = 13;
  let drops = [];
  function resetDrops() {
    const cols = Math.floor(canvas.width / fontSize);
    drops = Array.from({ length: cols }, () => Math.random() * -50);
  }
  resetDrops();
  window.addEventListener('resize', resetDrops);

  setInterval(() => {
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#00ff41';
    ctx.font = `${fontSize}px monospace`;
    drops.forEach((y, i) => {
      ctx.fillText(chars[Math.floor(Math.random() * chars.length)], i * fontSize, y * fontSize);
      if (y * fontSize > canvas.height && Math.random() > 0.975) drops[i] = 0;
      drops[i]++;
    });
  }, 55);
}

// ── LOGIN ─────────────────────────────────────────────────────
function initAuth() {
  // Inicializar Supabase sem bloquear alternância de abas em caso de atraso no carregamento.
  initSupabase();

  // Tabs de Login/Registro
  const tabLogin = $('tab-login');
  const tabRegister = $('tab-register');
  const loginPanel = $('login-form');
  const registerPanel = $('register-form');

  if (tabLogin && tabRegister) {
    tabLogin.addEventListener('click', () => {
      tabLogin.classList.add('active');
      tabRegister.classList.remove('active');
      tabLogin.setAttribute('aria-selected', 'true');
      tabRegister.setAttribute('aria-selected', 'false');
      loginPanel.classList.add('active');
      registerPanel.classList.remove('active');
      $('login-email').focus();
    });
    tabRegister.addEventListener('click', () => {
      tabRegister.classList.add('active');
      tabLogin.classList.remove('active');
      tabRegister.setAttribute('aria-selected', 'true');
      tabLogin.setAttribute('aria-selected', 'false');
      registerPanel.classList.add('active');
      loginPanel.classList.remove('active');
      $('register-name').focus();
    });
  }

  // Handler: Login
  if (loginPanel) {
    loginPanel.addEventListener('submit', async e => {
      e.preventDefault();
      if (!supabaseClient && !initSupabase()) {
        showAuthError('login-error', 'Conexao com Supabase indisponivel. Verifique URL/chave e tente novamente.');
        return;
      }
      const email = $('login-email').value.trim();
      const password = $('login-password').value;

      if (!email || !password) {
        showAuthError('login-error', 'Preencha email e senha.');
        return;
      }

      $('login-loading').style.display = 'block';
      $('login-error').style.display = 'none';

      const result = await loginPlayer(email, password);
      $('login-loading').style.display = 'none';

      if (result.success) {
        showAuthSuccess('login-error', 'Login realizado com sucesso. Redirecionando...');
        State.userId = result.userId;
        State.player.name = result.player.name;
        State.player.surname = result.player.surname;
        AudioSystem.confirm();
        toast('Login realizado com sucesso.', 'good', 1800);

        if (result.player.is_teacher) {
          await showTeacherDashboard();
          return;
        }

        showBriefing();
      } else {
        showAuthError('login-error', result.error);
      }
    });
  }

  // Handler: Registro
  if (registerPanel) {
    registerPanel.addEventListener('submit', async e => {
      e.preventDefault();
      if (!supabaseClient && !initSupabase()) {
        showAuthError('register-error', 'Conexao com Supabase indisponivel. Verifique URL/chave e tente novamente.');
        return;
      }
      const name = $('register-name').value.trim();
      const surname = $('register-surname').value.trim();
      const email = $('register-email').value.trim();
      const password = $('register-password').value;

      if (!name || !surname || !email || !password) {
        showAuthError('register-error', 'Preencha todos os campos.');
        return;
      }

      if (password.length < 6) {
        showAuthError('register-error', 'Senha deve ter pelo menos 6 caracteres.');
        return;
      }

      $('register-loading').style.display = 'block';
      $('register-error').style.display = 'none';

      const result = await signUpPlayer(email, password, name, surname);
      $('register-loading').style.display = 'none';

      if (result.success) {
        if (result.needsEmailConfirmation) {
          showAuthInfo('register-error', 'Cadastro criado. Confirme seu email e depois faça login.');
          toast('Verifique seu email para confirmar a conta.', 'info');
          return;
        }

        // Mesmo com sessao criada automaticamente, exigimos login explicito apos cadastro.
        await logoutPlayer();
        State.userId = null;
        State.player.name = '';
        State.player.surname = '';

        tabLogin?.click();
        $('login-email').value = email;
        $('login-password').value = '';
        registerPanel.reset();

        $('register-error').style.display = 'none';
        showAuthSuccess('login-error', 'Cadastro concluido. Agora faca login para iniciar.');
        toast('Cadastro concluido. Entre com seu email e senha.', 'good');
        AudioSystem.confirm();
      } else {
        showAuthError('register-error', result.error);
      }
    });
  }
}

async function showTeacherDashboard() {
  const fullName = `${State.player.name} ${State.player.surname}`.trim();
  const teacherWelcome = $('teacher-welcome');
  if (teacherWelcome) {
    teacherWelcome.textContent = fullName ? `Professora: ${fullName}` : 'Professora';
  }

  State.teacherRankingPage = 1;
  showScreen('screen-teacher');
  initTeacherStudentManagement();
  await loadTeacherDashboard();
}

async function loadTeacherDashboard() {
  const rankingContainer = $('teacher-ranking-container');
  const studentsContainer = $('teacher-students-container');
  const manageContainer = $('teacher-manage-container');
  const summary = $('teacher-summary');

  if (!rankingContainer || !studentsContainer || !summary || !manageContainer) return;

  rankingContainer.innerHTML = '<p style="text-align: center; color: #7a9a7a;">Atualizando ranking...</p>';
  studentsContainer.innerHTML = '<p style="text-align: center; color: #7a9a7a;">Atualizando lista...</p>';
  manageContainer.innerHTML = '<p style="text-align: center; color: #7a9a7a;">Atualizando cadastro de alunos...</p>';

  const result = await getTeacherDashboardData(2000);
  if (!result.success) {
    summary.innerHTML = `<span style="color:var(--red)">Erro ao carregar dados: ${result.error}</span>`;
    rankingContainer.innerHTML = '<p style="text-align: center; color: var(--red);">Falha ao carregar ranking.</p>';
    studentsContainer.innerHTML = '<p style="text-align: center; color: var(--red);">Falha ao carregar lista de alunos.</p>';
    manageContainer.innerHTML = '<p style="text-align: center; color: var(--red);">Falha ao carregar cadastro de alunos.</p>';
    return;
  }

  summary.innerHTML = `
    <strong>${result.totalStudents}</strong> alunos ja realizaram a atividade &nbsp;•&nbsp;
    <strong>${result.totalAttempts}</strong> tentativas registradas
  `;

  if (result.students.length === 0) {
    rankingContainer.innerHTML = '<p style="text-align: center; color: #7a9a7a;">Nenhum resultado registrado ainda.</p>';
  } else {
    const totalPages = Math.max(1, Math.ceil(result.students.length / TEACHER_RANKING_PAGE_SIZE));
    State.teacherRankingPage = clamp(State.teacherRankingPage, 1, totalPages);
    const start = (State.teacherRankingPage - 1) * TEACHER_RANKING_PAGE_SIZE;
    const visibleStudents = result.students.slice(start, start + TEACHER_RANKING_PAGE_SIZE);

    let html = '<table><thead><tr><th>Posicao</th><th>Aluno</th><th>Melhor Score</th><th>Tentativas</th></tr></thead><tbody>';
    visibleStudents.forEach((row, idx) => {
      html += `<tr><td>${start + idx + 1}°</td><td>${row.name}</td><td style="color:#ffcc00;font-weight:bold;">${row.bestScore}</td><td>${row.attempts}</td></tr>`;
    });
    html += '</tbody></table>';

    if (totalPages > 1) {
      html += '<div class="table-pagination">';
      html += `<button class="btn-secondary btn-small" id="teacher-ranking-prev" ${State.teacherRankingPage === 1 ? 'disabled' : ''}>Anterior</button>`;
      html += `<span>Página ${State.teacherRankingPage} de ${totalPages}</span>`;
      html += `<button class="btn-secondary btn-small" id="teacher-ranking-next" ${State.teacherRankingPage === totalPages ? 'disabled' : ''}>Próxima</button>`;
      html += '</div>';
    }

    rankingContainer.innerHTML = html;

    const prevBtn = $('teacher-ranking-prev');
    const nextBtn = $('teacher-ranking-next');
    prevBtn?.addEventListener('click', async () => {
      State.teacherRankingPage = Math.max(1, State.teacherRankingPage - 1);
      await loadTeacherDashboard();
    });
    nextBtn?.addEventListener('click', async () => {
      State.teacherRankingPage = Math.min(totalPages, State.teacherRankingPage + 1);
      await loadTeacherDashboard();
    });
  }

  if (result.students.length === 0) {
    studentsContainer.innerHTML = '<p style="text-align: center; color: #7a9a7a;">Nenhum aluno concluiu a atividade ainda.</p>';
  } else {
    let html = '<table><thead><tr><th>Aluno</th><th>Email</th><th>Tentativas</th><th>Melhor Score</th><th>Ultima Atividade</th><th>Ultimo Resultado</th></tr></thead><tbody>';
    result.students.forEach(row => {
      const when = row.latestAt
        ? new Date(row.latestAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
        : '-';
      html += `<tr><td>${row.name}</td><td>${row.email}</td><td>${row.attempts}</td><td style="color:#ffcc00;font-weight:bold;">${row.bestScore}</td><td>${when}</td><td>${row.latestResult}</td></tr>`;
    });
    html += '</tbody></table>';
    studentsContainer.innerHTML = html;
  }

  await renderTeacherStudentManagement();
}

async function renderTeacherStudentManagement() {
  const manageContainer = $('teacher-manage-container');
  if (!manageContainer) return;

  const result = await getTeacherPlayers(1000);
  if (!result.success) {
    manageContainer.innerHTML = `<p style="text-align: center; color: var(--red);">${result.error}</p>`;
    return;
  }

  if (result.players.length === 0) {
    manageContainer.innerHTML = '<p style="text-align: center; color: #7a9a7a;">Nenhum aluno cadastrado.</p>';
    return;
  }

  let html = '<table><thead><tr><th>Nome</th><th>Sobrenome</th><th>Email</th><th>Acoes</th></tr></thead><tbody>';
  result.players.forEach(player => {
    html += '<tr>';
    html += `<td>${player.name || '-'}</td>`;
    html += `<td>${player.surname || '-'}</td>`;
    html += `<td>${player.email || '-'}</td>`;
    html += '<td>';
    html += `<button class="btn-secondary btn-small btn-student-edit" data-id="${player.id}" data-name="${player.name || ''}" data-surname="${player.surname || ''}" data-email="${player.email || ''}">EDITAR</button> `;
    html += `<button class="btn-secondary btn-small btn-student-delete" data-id="${player.id}" data-name="${player.name || ''}">EXCLUIR</button>`;
    html += '</td>';
    html += '</tr>';
  });
  html += '</tbody></table>';
  manageContainer.innerHTML = html;
}

function initTeacherStudentManagement() {
  const form = $('teacher-student-form');
  const cancelBtn = $('btn-student-cancel');
  const manageContainer = $('teacher-manage-container');

  if (!form || form.dataset.bound === 'true') return;
  form.dataset.bound = 'true';

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const studentId = $('teacher-student-id')?.value?.trim() || '';
    const name = $('teacher-student-name')?.value?.trim() || '';
    const surname = $('teacher-student-surname')?.value?.trim() || '';
    const email = $('teacher-student-email')?.value?.trim() || '';

    if (!name || !surname || !email) {
      setTeacherStudentFeedback('error', 'Preencha nome, sobrenome e email.');
      return;
    }

    if (!studentId) {
      setTeacherStudentFeedback('info', 'Selecione um aluno na tabela para editar.');
      form.style.display = 'none';
      return;
    }

    const saveBtn = $('btn-student-save');
    if (saveBtn) saveBtn.disabled = true;

    const result = await updateStudentProfileByTeacher(studentId, name, surname, email);

    if (saveBtn) saveBtn.disabled = false;

    if (!result.success) {
      setTeacherStudentFeedback('error', result.error || 'Falha ao salvar aluno.');
      return;
    }

    setTeacherStudentFeedback('success', 'Aluno atualizado com sucesso.');
    resetTeacherStudentForm();
    await loadTeacherDashboard();
  });

  cancelBtn?.addEventListener('click', () => {
    resetTeacherStudentForm();
    setTeacherStudentFeedback('info', 'Formulario limpo.');
  });

  manageContainer?.addEventListener('click', async e => {
    const editBtn = e.target.closest('.btn-student-edit');
    const deleteBtn = e.target.closest('.btn-student-delete');

    if (editBtn) {
      $('teacher-student-id').value = editBtn.dataset.id || '';
      $('teacher-student-name').value = editBtn.dataset.name || '';
      $('teacher-student-surname').value = editBtn.dataset.surname || '';
      $('teacher-student-email').value = editBtn.dataset.email || '';
      form.style.display = 'grid';
      setTeacherStudentFeedback('info', 'Modo edicao ativado para o aluno selecionado.');
      $('teacher-student-name')?.focus();
      return;
    }

    if (deleteBtn) {
      const playerId = deleteBtn.dataset.id || '';
      const playerName = deleteBtn.dataset.name || 'aluno';
      const confirmed = window.confirm(`Deseja realmente excluir ${playerName}? Esta acao nao pode ser desfeita.`);
      if (!confirmed) return;

      const result = await deleteStudentProfileByTeacher(playerId);
      if (!result.success) {
        setTeacherStudentFeedback('error', result.error || 'Falha ao excluir aluno.');
        return;
      }

      setTeacherStudentFeedback('success', 'Aluno excluido com sucesso.');
      resetTeacherStudentForm();
      await loadTeacherDashboard();
    }
  });
}

function resetTeacherStudentForm() {
  const form = $('teacher-student-form');
  if (form) {
    form.reset();
    form.style.display = 'none';
  }
  const hiddenId = $('teacher-student-id');
  if (hiddenId) hiddenId.value = '';
}

function setTeacherStudentFeedback(type, message) {
  const el = $('teacher-student-feedback');
  if (!el) return;
  el.classList.remove('teacher-feedback-error', 'teacher-feedback-success', 'teacher-feedback-info');
  el.classList.add(`teacher-feedback-${type}`);
  el.textContent = message;
  el.style.display = 'block';
}

async function logoutToLogin() {
  await logoutPlayer();
  State.userId = null;
  State.player.name = '';
  State.player.surname = '';
  showScreen('screen-login');
  $('login-email')?.focus();
}

function showAuthMessage(elementId, message, type = 'error') {
  const el = $(elementId);
  if (el) {
    el.classList.remove('auth-error', 'auth-success', 'auth-info');
    el.classList.add(`auth-${type}`);
    const prefix = type === 'success' ? '✅ ' : type === 'info' ? 'ℹ️ ' : '❌ ';
    el.textContent = prefix + message;
    el.style.display = 'block';
  }
}

function showAuthError(elementId, message) {
  showAuthMessage(elementId, message, 'error');
  AudioSystem.error();
}

function showAuthSuccess(elementId, message) {
  showAuthMessage(elementId, message, 'success');
}

function showAuthInfo(elementId, message) {
  showAuthMessage(elementId, message, 'info');
}

// ── BRIEFING ──────────────────────────────────────────────────
function showBriefing() {
  State.phase = 1;
  showScreen('screen-briefing');
  announce('Tela de briefing carregada. Leia as informações e clique em Aceitar Missão.');
  $('btn-accept-mission').addEventListener('click', () => {
    AudioSystem.phaseChange();
    startPhase1();
  }, { once: true });
}

// ── FASE 1: ESTRUTURAÇÃO ──────────────────────────────────────
function startPhase1() {
  State.phase = 2;
  showScreen('screen-phase1');
  announce('Fase 1: Estruturação. Selecione os controles de segurança com o orçamento disponível.');
  renderControls();
  startPhase1Timer();
}

function renderControls() {
  const grid = $('controls-grid');
  if (!grid) return;
  grid.innerHTML = '';
  SECURITY_CONTROLS.forEach(ctrl => {
    const card = document.createElement('div');
    card.className = 'control-card';
    card.setAttribute('role', 'checkbox');
    card.setAttribute('aria-checked', 'false');
    card.setAttribute('aria-label', `${ctrl.name}. Custo: ${ctrl.cost} créditos. ${ctrl.description}`);
    card.setAttribute('tabindex', '0');
    card.dataset.id = ctrl.id;

    const effectsText = Object.entries(ctrl.effects)
      .map(([k, v]) => `${STAT_LABELS[k] || k}: ${v > 0 ? '+' : ''}${v}`)
      .join(' | ');

    card.innerHTML = `
      <h3>${ctrl.name}</h3>
      <div class="ctrl-standard">${ctrl.standard}</div>
      <div class="ctrl-desc">${ctrl.description}</div>
      <div class="ctrl-footer">
        <span class="ctrl-cost">💰 ${ctrl.cost} créditos</span>
        <span class="ctrl-pts text-green">+${ctrl.points} pts</span>
      </div>
      <div class="ctrl-effects text-gray" style="font-size:0.68rem;margin-top:6px;">${effectsText}</div>
    `;
    card.addEventListener('click', () => toggleControl(ctrl.id, card));
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleControl(ctrl.id, card); }
    });
    grid.appendChild(card);
  });
  updateBudgetDisplay();
}

function toggleControl(id, card) {
  const ctrl = SECURITY_CONTROLS.find(c => c.id === id);
  if (!ctrl) return;
  const idx = State.selectedControls.indexOf(id);
  if (idx >= 0) {
    // Desselecionar
    State.selectedControls.splice(idx, 1);
    State.budget += ctrl.cost;
    card.classList.remove('selected');
    card.setAttribute('aria-checked', 'false');
    AudioSystem.tick();
  } else {
    // Selecionar
    if (State.budget < ctrl.cost) {
      toast(`Orçamento insuficiente! Faltam ${ctrl.cost - State.budget} créditos.`, 'bad');
      AudioSystem.error();
      return;
    }
    State.selectedControls.push(id);
    State.budget -= ctrl.cost;
    card.classList.add('selected');
    card.setAttribute('aria-checked', 'true');
    AudioSystem.confirm();
  }
  updateBudgetDisplay();
  checkDisabledCards();
}

function checkDisabledCards() {
  document.querySelectorAll('.control-card:not(.selected)').forEach(card => {
    const ctrl = SECURITY_CONTROLS.find(c => c.id === card.dataset.id);
    if (ctrl && ctrl.cost > State.budget) {
      card.classList.add('disabled');
      card.setAttribute('aria-disabled', 'true');
    } else {
      card.classList.remove('disabled');
      card.removeAttribute('aria-disabled');
    }
  });
}

function updateBudgetDisplay() {
  const el = $('budget-remaining');
  if (el) {
    el.textContent = State.budget;
    el.style.color = State.budget < 30 ? 'var(--red)' : State.budget < 80 ? 'var(--yellow)' : 'var(--green)';
  }
}

function startPhase1Timer() {
  let remaining = scaleTime(PHASE1_DURATION);
  const el = $('phase1-timer');
  const interval = setInterval(() => {
    remaining--;
    if (el) el.textContent = `⏱ ${remaining}s`;
    if (remaining <= 0) {
      clearInterval(interval);
      applyControlsAndStartGame();
    }
  }, 1000);
  $('btn-start-game').addEventListener('click', () => {
    clearInterval(interval);
    applyControlsAndStartGame();
  }, { once: true });
}

function applyControlsAndStartGame() {
  // Aplica efeitos dos controles selecionados
  State.selectedControls.forEach(id => {
    const ctrl = SECURITY_CONTROLS.find(c => c.id === id);
    if (!ctrl) return;
    State.score += ctrl.points;
    Object.entries(ctrl.effects).forEach(([k, v]) => {
      if (k === 'risk') {
        State.stats.risk = clamp(State.stats.risk + v, 0, 100);
      } else {
        State.stats[k] = clamp((State.stats[k] || 0) + v, 0, 100);
      }
    });
    addLog(`[INFO] Controle implantado: ${ctrl.name}`, 'info');
  });
  if (State.selectedControls.length === 0) {
    toast('Nenhum controle selecionado! Risco elevado.', 'bad');
    addLog('[WARNING] Nenhum controle de segurança implementado na fase de estruturação', 'warning');
  }
  AudioSystem.phaseChange();
  startGamePhase(2);
}

// ── JOGO PRINCIPAL ────────────────────────────────────────────
const STAT_LABELS = {
  risk: 'Risco', compliance: 'Conformidade', reputation: 'Reputação',
  availability: 'Disponibilidade', maturity: 'Maturidade',
  financial: 'Financeiro', satisfaction: 'Satisfação'
};

function startGamePhase(phaseNum) {
  showScreen('screen-game');
  State.phase = phaseNum;
  State.eventQueue = GAME_EVENTS.filter(e => e.phase === phaseNum);
  // Embaralhar eventos
  for (let i = State.eventQueue.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [State.eventQueue[i], State.eventQueue[j]] = [State.eventQueue[j], State.eventQueue[i]];
  }

  updateUI();
  updatePlayerHeader();
  startPhaseTimer(phaseNum);
  scheduleNextEvent(scaleTime(EVENT_INTERVAL[phaseNum] || 40));
  startAmbientLogs();
  showPhaseModal(phaseNum);
  announce(`Fase ${phaseNum - 1} iniciada: ${PHASE_NAMES[phaseNum]}`);
}

const PHASE_NAMES = {
  2: 'OPERAÇÃO', 3: 'CRISE', 4: 'RECUPERAÇÃO'
};
const PHASE_DESCS = {
  2: 'O ambiente corporativo está operando. Eventos de segurança começarão a ocorrer. Responda rapidamente para minimizar os impactos.',
  3: 'Um incidente crítico está em andamento! Cada decisão impacta diretamente a sobrevivência da empresa.',
  4: 'A crise foi contida. Agora é hora de restaurar as operações, comunicar stakeholders e aplicar melhoria contínua.'
};

function showPhaseModal(phaseNum) {
  const modal = $('phase-modal');
  if (!modal) return;
  $('phase-modal-number').textContent = `FASE ${phaseNum - 1}`;
  $('phase-modal-title').textContent   = PHASE_NAMES[phaseNum] || 'RESULTADO';
  $('phase-modal-desc').textContent    = PHASE_DESCS[phaseNum] || '';
  modal.classList.add('active');
  modal.removeAttribute('aria-hidden');

  if (phaseNum === 3) {
    AudioSystem.critical();
    $('crisis-overlay').classList.add('active');
    $('game-phase-badge').textContent = '🚨 FASE 3 – CRISE';
    $('game-phase-badge').style.color = 'var(--red)';
    $('game-phase-badge').style.borderColor = 'var(--red)';
  } else if (phaseNum === 2) {
    AudioSystem.phaseChange();
    $('game-phase-badge').textContent = 'FASE 2 – OPERAÇÃO';
    $('game-phase-badge').style.color = '';
    $('game-phase-badge').style.borderColor = '';
  } else if (phaseNum === 4) {
    AudioSystem.phaseChange();
    $('crisis-overlay').classList.remove('active');
    $('game-phase-badge').textContent = 'FASE 4 – RECUPERAÇÃO';
    $('game-phase-badge').style.color = 'var(--green)';
  }

  setTimeout(() => {
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
  }, 3500);
}

function startPhaseTimer(phaseNum) {
  clearInterval(State.phaseTimer);
  State.phaseElapsed = 0;
  State.phaseDuration = scaleTime(PHASE_DURATIONS[phaseNum] || 180);

  State.phaseTimer = setInterval(() => {
    State.phaseElapsed++;
    const remaining = State.phaseDuration - State.phaseElapsed;
    updateTimerDisplay(remaining);

    if (remaining <= 0) {
      clearInterval(State.phaseTimer);
      clearTimeout(State.nextEventTimeout);
      handlePhaseEnd(phaseNum);
    }
  }, 1000);
}

function updateTimerDisplay(remaining) {
  const el = $('game-timer');
  if (!el) return;
  const m = String(Math.floor(remaining / 60)).padStart(2, '0');
  const s = String(Math.max(0, remaining % 60)).padStart(2, '0');
  el.textContent = `${m}:${s}`;
  el.classList.toggle('urgent', remaining <= 30);
  if (remaining === 30) announce('30 segundos restantes nesta fase!');
}

function handlePhaseEnd(phaseNum) {
  if (phaseNum === 2) {
    addLog('[INFO] Fase de Operação concluída. Preparando fase de Crise.', 'info');
    setTimeout(() => startGamePhase(3), 2000);
  } else if (phaseNum === 3) {
    addLog('[INFO] Crise controlada. Iniciando fase de Recuperação.', 'success');
    setTimeout(() => startGamePhase(4), 2000);
  } else if (phaseNum === 4) {
    addLog('[INFO] Simulação concluída. Calculando resultado final.', 'success');
    setTimeout(() => endGame(), 2000);
  }
}

// ── EVENTOS ───────────────────────────────────────────────────
function scheduleNextEvent(delay) {
  const jitter = (Math.random() - 0.5) * 15; // ±7.5s
  State.nextEventTimeout = setTimeout(() => {
    if (!State.eventInProgress && State.eventQueue.length > 0) {
      fireNextEvent();
    } else if (State.eventQueue.length > 0) {
      scheduleNextEvent(15);
    }
  }, (delay + jitter) * 1000);
}

function fireNextEvent() {
  if (State.eventQueue.length === 0) return;
  const baseEvent = State.eventQueue.shift();
  const evt = {
    ...baseEvent,
    timeLimit: scaleTime(baseEvent.timeLimit),
    options: shuffleArray(baseEvent.options)
  };
  State.activeEvent = evt;
  State.activeEventEmailReviewed = false;
  State.eventInProgress = true;
  State.eventElapsed = 0;

  // Adicionar ao inbox se tiver email
  if (evt.email) addToInbox(evt);

  // Adicionar ao painel de alertas
  addAlert(evt);

  // Adicionar ao log
  addLog(evt.log, evt.priority === 'critical' ? 'critical' : evt.priority === 'high' ? 'warning' : 'info');

  // Tocar som
  if (evt.priority === 'critical' || evt.crisis) {
    AudioSystem.critical();
  } else if (evt.priority === 'high') {
    AudioSystem.alert();
  } else {
    AudioSystem.email();
  }

  // Anunciar para leitores de tela
  announce(`Novo evento: ${evt.title}. Prioridade: ${evt.priority}. ${evt.description}`);

  renderActiveEvent(evt);
  startEventTimer(evt);

  // Agendar próximo evento
  const remaining = State.phaseDuration - State.phaseElapsed;
  if (remaining > scaleTime(EVENT_INTERVAL[State.phase] || 40)) {
    scheduleNextEvent(scaleTime(EVENT_INTERVAL[State.phase] || 40));
  }
}

function startEventTimer(evt) {
  let elapsed = 0;
  const fill = $('event-timer-fill');
  clearInterval(State.eventTimer);

  State.eventTimer = setInterval(() => {
    elapsed++;
    State.eventElapsed = elapsed;
    if (fill) {
      const pct = ((evt.timeLimit - elapsed) / evt.timeLimit) * 100;
      fill.style.width = `${Math.max(0, pct)}%`;
      fill.style.background = pct > 50 ? 'var(--green)' : pct > 25 ? 'var(--yellow)' : 'var(--red)';
    }
    if (elapsed >= evt.timeLimit) {
      clearInterval(State.eventTimer);
      // Tempo esgotado – aplicar pior opção
      const worstOption = evt.options.reduce((a, b) => a.points < b.points ? a : b);
      toast(`⏰ Tempo esgotado! Sem resposta – consequências aplicadas.`, 'bad');
      addLog(`[WARNING] Evento sem resposta: ${evt.title} – consequência automática aplicada`, 'warning');
      applyDecision(evt, worstOption, true);
    }
  }, 1000);
}

function renderActiveEvent(evt) {
  const panel = $('event-panel-body');
  if (!panel) return;

  const letters = 'ABCDE';
  const optionsHtml = evt.options.map((opt, i) => `
    <button class="btn-option" data-letter="${letters[i]}" data-index="${i}"
            aria-label="Opção ${letters[i]}: ${opt.text}">
      ${opt.text}
    </button>
  `).join('');

  panel.innerHTML = `
    <div class="event-card" role="region" aria-label="Evento ativo: ${evt.title}">
      <div class="event-priority-bar ${evt.priority}"></div>
      <div class="event-meta">
        <span class="event-badge badge-${evt.priority}">${evt.priority.toUpperCase()}</span>
        <span class="event-badge badge-${evt.type}">${evt.type.toUpperCase()}</span>
      </div>
      <h2 class="event-title">${evt.title}</h2>
      <p class="event-desc">${evt.description}</p>
      <div class="event-timer-bar" role="progressbar" aria-label="Tempo restante">
        <div class="event-timer-fill" id="event-timer-fill" style="width:100%"></div>
      </div>
      <div class="event-operational-hint" id="event-operational-hint" aria-live="polite"></div>
      <div class="event-options" role="group" aria-label="Opções de resposta">
        ${optionsHtml}
      </div>
    </div>
  `;

  updateOperationalHint();

  // Bind de eventos
  panel.querySelectorAll('.btn-option').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.index, 10);
      clearInterval(State.eventTimer);
      applyDecision(evt, evt.options[idx], false);
    });
  });
}

function updateOperationalHint() {
  const hint = $('event-operational-hint');
  if (!hint) return;

  if (State.activeEventEmailReviewed) {
    hint.textContent = `Inbox do incidente: analisado (+${INBOX_REVIEW_BONUS})`;
    hint.classList.add('ready');
    hint.setAttribute('aria-label', 'E-mail do incidente analisado. Bônus operacional habilitado.');
  } else {
    hint.textContent = 'Inbox do incidente: pendente';
    hint.classList.remove('ready');
    hint.setAttribute('aria-label', 'E-mail do incidente ainda não analisado.');
  }
}

function applyDecision(evt, option, timedOut) {
  State.eventInProgress = false;
  State.activeEvent     = null;

  // Aplicar pontos
  State.score += option.points;

  // Boa prática operacional: leitura do e-mail do evento antes da decisão.
  if (!timedOut && State.activeEventEmailReviewed) {
    State.score += INBOX_REVIEW_BONUS;
    State.stats.compliance = clamp(State.stats.compliance + 1, 0, 100);
    State.stats.maturity = clamp(State.stats.maturity + 1, 0, 100);
    toast(`+${INBOX_REVIEW_BONUS} pts (boa prática: análise do e-mail do incidente)`, 'info', 2200);
    addLog(`[INFO] Bônus operacional aplicado: +${INBOX_REVIEW_BONUS} pts por análise prévia do e-mail`, 'success');
  }
  State.activeEventEmailReviewed = false;

  // Aplicar efeitos nos stats
  if (option.affects) {
    Object.entries(option.affects).forEach(([k, v]) => {
      if (k === 'risk') {
        State.stats.risk = clamp(State.stats.risk + v, 0, 100);
      } else if (State.stats.hasOwnProperty(k)) {
        State.stats[k] = clamp(State.stats[k] + v, 0, 100);
      }
    });
  }

  // Som
  if (option.type === 'excellent' || option.type === 'good') {
    AudioSystem.confirm();
  } else if (option.type === 'bad') {
    AudioSystem.error();
  }

  // Toast
  const ptsTxt = option.points >= 0 ? `+${option.points}` : `${option.points}`;
  toast(`${ptsTxt} pts – ${option.consequence.substring(0, 60)}`, option.type === 'bad' ? 'bad' : option.type === 'neutral' ? 'neutral' : 'good');

  // Log
  addLog(
    `[${option.type === 'bad' ? 'WARNING' : 'INFO'}] Decisão: "${option.text.substring(0, 50)}" (${ptsTxt} pts)`,
    option.type === 'bad' ? 'warning' : 'success'
  );

  // Anunciar resultado
  announce(`Decisão tomada. ${ptsTxt} pontos. ${option.consequence}`);

  // Mostrar resultado
  showDecisionResult(option, timedOut);

  // Atualizar UI
  updateUI();
}

function showDecisionResult(option, timedOut) {
  const panel = $('event-panel-body');
  if (!panel) return;

  const icons = { excellent: '🏆', good: '✅', neutral: '⚠️', bad: '❌' };
  const titles = {
    excellent: 'EXCELENTE DECISÃO!',
    good:      'BOA DECISÃO',
    neutral:   'DECISÃO NEUTRA',
    bad:       timedOut ? 'SEM RESPOSTA – CONSEQUÊNCIA AUTOMÁTICA' : 'DECISÃO INCORRETA'
  };
  const ptsClass = option.points >= 0 ? 'positive' : 'negative';
  const ptsTxt   = option.points >= 0 ? `+${option.points} pts` : `${option.points} pts`;

  panel.innerHTML = `
    <div class="event-result" role="status" aria-live="polite" aria-label="Resultado: ${titles[option.type] || 'Resultado'}">
      <div class="event-result-icon" aria-hidden="true">${icons[option.type] || '⚠️'}</div>
      <div class="event-result-title ${option.type}">${titles[option.type] || 'RESULTADO'}</div>
      <p class="event-result-consequence">${option.consequence}</p>
      <div class="event-result-pts ${ptsClass}">${ptsTxt}</div>
    </div>
  `;

  // Mostrar idle após 4s
  setTimeout(() => {
    const idlePanel = $('event-panel-body');
    if (idlePanel && !State.eventInProgress) {
      idlePanel.innerHTML = `
        <div class="event-idle">
          <div class="idle-icon" aria-hidden="true">🛡️</div>
          <p>Aguardando próximo evento...</p>
          <p class="text-gray" style="font-size:0.72rem;">Monitorando ambiente corporativo</p>
        </div>
      `;
    }
  }, 4000);
}

// ── ALERTAS ───────────────────────────────────────────────────
function addAlert(evt) {
  const body = $('alerts-body');
  if (!body) return;

  State.alerts.unshift(evt);
  const item = document.createElement('div');
  item.className = `alert-item priority-${evt.priority}`;
  item.setAttribute('role', 'listitem');
  item.setAttribute('aria-label', `Alerta ${evt.priority}: ${evt.title}`);
  item.innerHTML = `
    <div class="alert-header">
      <div class="alert-dot" aria-hidden="true"></div>
      <span class="alert-title">${evt.title}</span>
      <span class="alert-time">${now()}</span>
    </div>
    <div class="alert-desc">${evt.description.substring(0, 80)}...</div>
  `;
  body.prepend(item);

  // Atualizar badge
  updateAlertBadge();
  while (body.children.length > 20) body.lastChild.remove();
}

function updateAlertBadge() {
  const badge = $('alerts-badge');
  if (badge) {
    badge.textContent = State.alerts.length;
    badge.style.display = State.alerts.length > 0 ? '' : 'none';
  }
}

// ── INBOX ─────────────────────────────────────────────────────
function addToInbox(evt) {
  State.inbox.unshift({ ...evt.email, eventId: evt.id, priority: evt.priority, read: false, time: now() });
  State.unreadEmails++;
  renderInbox();
  updateInboxBadge();
}

function updateInboxBadge() {
  const badge = $('inbox-badge');
  if (badge) {
    badge.textContent = State.unreadEmails;
    badge.style.display = State.unreadEmails > 0 ? '' : 'none';
  }
}

function renderInbox() {
  const list = $('inbox-list');
  if (!list) return;
  if (State.inbox.length === 0) {
    list.innerHTML = '<div class="inbox-empty">Nenhuma mensagem</div>';
    return;
  }
  list.innerHTML = State.inbox.map((msg, i) => `
    <div class="inbox-item ${msg.read ? '' : 'unread'} ${State.selectedInbox === i ? 'active' : ''}"
         role="button" tabindex="0"
         aria-label="${msg.read ? '' : 'Não lido: '}${msg.subject}"
         data-inbox-idx="${i}">
      <div class="inbox-subject">${msg.subject}</div>
      <div class="inbox-from">${msg.from}</div>
    </div>
  `).join('');

  list.querySelectorAll('.inbox-item').forEach(item => {
    const idx = parseInt(item.dataset.inboxIdx, 10);
    item.addEventListener('click', () => openInboxItem(idx));
    item.addEventListener('keydown', e => {
      if (e.key === 'Enter') openInboxItem(idx);
    });
  });
}

function openInboxItem(idx) {
  State.selectedInbox = idx;
  const msg = State.inbox[idx];
  if (!msg) return;

  if (
    State.activeEvent &&
    msg.eventId === State.activeEvent.id &&
    (msg.priority === 'high' || msg.priority === 'critical')
  ) {
    State.activeEventEmailReviewed = true;
    updateOperationalHint();
  }

  if (!msg.read) {
    msg.read = true;
    State.unreadEmails = Math.max(0, State.unreadEmails - 1);
    updateInboxBadge();
    AudioSystem.email();
  }

  const detail = $('inbox-detail');
  if (detail) {
    detail.innerHTML = `
      <div class="inbox-detail-from" aria-label="De: ${msg.from}">De: ${msg.from}</div>
      <div class="inbox-detail-from" aria-label="Hora: ${msg.time}">Hora: ${msg.time}</div>
      <div class="inbox-detail-subject">${msg.subject}</div>
      <div class="inbox-detail-body">${msg.body}</div>
    `;
  }
  renderInbox();
}

// ── LOGS AMBIENTES ────────────────────────────────────────────
function startAmbientLogs() {
  clearInterval(State.ambientTimer);
  State.ambientTimer = setInterval(() => {
    const msg = AMBIENT_LOGS[Math.floor(Math.random() * AMBIENT_LOGS.length)];
    addLog(msg, msg.includes('WARNING') ? 'warning' : 'info');
  }, 8000 + Math.random() * 7000);
}

// ── ATUALIZAÇÃO DA UI ─────────────────────────────────────────
function updateUI() {
  updateStats();
  updateScorePanel();
}

function updateStats() {
  const stats = [
    { id: 'stat-risk',          key: 'risk',         label: 'Risco',         invert: true },
    { id: 'stat-compliance',    key: 'compliance',   label: 'Conformidade',  invert: false },
    { id: 'stat-reputation',    key: 'reputation',   label: 'Reputação',     invert: false },
    { id: 'stat-availability',  key: 'availability', label: 'Disponib.',     invert: false },
    { id: 'stat-maturity',      key: 'maturity',     label: 'Maturidade',    invert: false },
    { id: 'stat-financial',     key: 'financial',    label: 'Financeiro',    invert: false },
    { id: 'stat-satisfaction',  key: 'satisfaction', label: 'Satisfação',    invert: false }
  ];

  stats.forEach(({ id, key, invert }) => {
    const val  = State.stats[key];
    const fill = document.querySelector(`#${id} .stat-bar-fill`);
    const txt  = document.querySelector(`#${id} .stat-value`);
    if (fill) fill.style.width = `${val}%`;
    if (txt)  txt.textContent  = `${val}%`;

    // Cor dinâmica para risco
    if (key === 'risk') {
      const color = val > 70 ? 'var(--red)' : val > 40 ? 'var(--yellow)' : 'var(--green)';
      if (fill) fill.style.background = color;
      if (txt)  txt.style.color = color;
    }
  });
}

function updateScorePanel() {
  const el = $('score-value');
  if (el) el.textContent = State.score;

  const maturity = getMaturiyLevel(State.stats.maturity);
  const lvlEl = $('maturity-level');
  if (lvlEl) {
    lvlEl.textContent = maturity.level;
    lvlEl.style.color = maturity.color;
  }
  const descEl = $('maturity-desc');
  if (descEl) descEl.textContent = maturity.description;
}

function getMaturiyLevel(val) {
  return MATURITY_LEVELS.find(l => val >= l.min && val <= l.max) || MATURITY_LEVELS[0];
}

function updatePlayerHeader() {
  const el = $('player-name-header');
  if (el) el.textContent = `${State.player.name} ${State.player.surname}`;
}

// ── RANKING ───────────────────────────────────────────────────
async function loadAndRenderRanking() {
  const container = $('ranking-container');
  if (!container) return;

  try {
    const result = await getGlobalRanking();
    if (!result.success || result.ranking.length === 0) {
      container.innerHTML = '<p style="text-align: center; color: #7a9a7a;">Nenhum resultado registrado ainda.</p>';
      return;
    }

    const ranking = result.ranking;
    let html = '<table style="width: 100%; border-collapse: collapse; font-size: 0.9rem;">';
    html += '<thead><tr style="border-bottom: 2px solid #1a2e1a; text-align: left;">';
    html += '<th style="padding: 8px; color: #00ff41;">Posição</th>';
    html += '<th style="padding: 8px; color: #00ff41;">Jogador</th>';
    html += '<th style="padding: 8px; color: #00ff41;">Pontuação</th>';
    html += '<th style="padding: 8px; color: #00ff41;">Resultado</th>';
    html += '</tr></thead><tbody>';

    ranking.forEach((score, idx) => {
      const playerName = score.player_name || 'Anonimo';
      const isCurrentPlayer = State.userId === score.player_id;
      const bgColor = isCurrentPlayer ? 'rgba(0, 255, 65, 0.1)' : 'transparent';
      const textColor = isCurrentPlayer ? '#00ff41' : '#e8ffe8';
      const finalScore = score.final_score === null ? '-' : score.final_score;
      const resultText = score.final_score === null ? 'Ainda não concluiu' : score.career_result;
      
      html += `<tr style="background-color: ${bgColor}; border-bottom: 1px solid #0a150a;">`;
      html += `<td style="padding: 8px; color: ${textColor}; font-weight: bold;">${idx + 1}°</td>`;
      html += `<td style="padding: 8px; color: ${textColor};">${playerName}</td>`;
      html += `<td style="padding: 8px; color: #ffcc00; font-weight: bold;">${finalScore}</td>`;
      html += `<td style="padding: 8px; color: #7a9a7a; font-size: 0.85rem;">${resultText}</td>`;
      html += '</tr>';
    });

    html += '</tbody></table>';
    container.innerHTML = html;
  } catch (err) {
    console.error('Erro ao renderizar ranking:', err);
    container.innerHTML = '<p style="text-align: center; color: var(--red);">Erro ao carregar ranking.</p>';
  }
}

// ── FIM DO JOGO ───────────────────────────────────────────────
async function endGame() {
  clearInterval(State.phaseTimer);
  clearInterval(State.ambientTimer);
  clearInterval(State.eventTimer);
  clearTimeout(State.nextEventTimeout);

  // Calcular pontuação final
  const s = State.stats;
  const finalScore = Math.round(
    (s.compliance + s.reputation + s.availability + s.maturity + s.satisfaction + (100 - s.risk) + s.financial) / 7
  );

  // Resultado de carreira
  const career = CAREER_RESULTS.find(r => finalScore >= r.min && finalScore <= r.max) || CAREER_RESULTS[CAREER_RESULTS.length - 1];
  const maturity = getMaturiyLevel(s.maturity);

  // Renderizar tela de resultado
  showScreen('screen-result');
  renderResult(finalScore, career, maturity);

  // Salvar score no Supabase
  if (State.userId) {
    const saveResult = await savePlayerScore(State.userId, finalScore, s, career.title);
    if (saveResult.success) {
      addLog('[INFO] Pontuação salva com sucesso no servidor.', 'success');
    } else {
      addLog(`[WARNING] Erro ao salvar pontuação: ${saveResult.error}`, 'warning');
    }
  }

  // Carregar ranking global
  State.rankingPage = 1;
  await loadAndRenderRanking();

  if (career.min >= 71) {
    AudioSystem.victory();
  } else {
    AudioSystem.defeat();
  }

  announce(`Simulação concluída! Sua pontuação final é ${finalScore}. Resultado: ${career.title}. ${career.role}`);
}

function renderResult(finalScore, career, maturity) {
  const fullName = `${State.player.name} ${State.player.surname}`;
  const date = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const s = State.stats;

  $('result-title').textContent      = career.title;
  $('result-title').style.color      = career.color;
  $('result-title').style.textShadow = `0 0 10px ${career.color}66, 0 0 20px ${career.color}33`;
  $('result-role').textContent       = career.role;
  $('result-player').textContent     = fullName;
  $('result-score').textContent      = finalScore;
  $('result-score').style.color      = career.color;
  $('result-maturity').textContent   = maturity.level;
  $('result-maturity').style.color   = maturity.color;
  $('result-message').textContent    = career.message;
  $('result-message').style.borderColor = career.color;
  $('result-date').textContent       = `Simulação concluída em: ${date}`;

  // Stats finais
  $('rs-risk').textContent         = `${s.risk}%`;
  $('rs-risk').style.color         = s.risk > 60 ? 'var(--red)' : 'var(--green)';
  $('rs-compliance').textContent   = `${s.compliance}%`;
  $('rs-reputation').textContent   = `${s.reputation}%`;
  $('rs-availability').textContent = `${s.availability}%`;
  $('rs-maturity').textContent     = `${s.maturity}%`;
  $('rs-financial').textContent    = `${s.financial}%`;
  $('rs-satisfaction').textContent = `${s.satisfaction}%`;
  $('rs-score').textContent        = finalScore;

  // Container visual
  const container = $('result-container');
  if (container) {
    container.style.borderColor  = career.color;
    container.style.boxShadow    = `0 0 20px ${career.color}44, 0 0 60px ${career.color}22`;
  }
}

// ── SALVAR COMO IMAGEM ────────────────────────────────────────
function saveResultAsImage() {
  const s = State.stats;
  const career = CAREER_RESULTS.find(r => {
    const finalScore = Math.round(
      (s.compliance + s.reputation + s.availability + s.maturity + s.satisfaction + (100 - s.risk) + s.financial) / 7
    );
    return finalScore >= r.min && finalScore <= r.max;
  }) || CAREER_RESULTS[CAREER_RESULTS.length - 1];

  const finalScore = Math.round(
    (s.compliance + s.reputation + s.availability + s.maturity + s.satisfaction + (100 - s.risk) + s.financial) / 7
  );

  const canvas = document.createElement('canvas');
  canvas.width  = 800;
  canvas.height = 560;
  const ctx = canvas.getContext('2d');

  // Fundo
  ctx.fillStyle = '#050a05';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Linhas de scan
  ctx.fillStyle = 'rgba(0,255,65,0.02)';
  for (let y = 0; y < canvas.height; y += 4) {
    ctx.fillRect(0, y, canvas.width, 2);
  }

  // Borda
  ctx.strokeStyle = career.color;
  ctx.lineWidth   = 2;
  ctx.strokeRect(1, 1, canvas.width - 2, canvas.height - 2);
  ctx.strokeStyle = career.color + '44';
  ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);

  // Empresa
  ctx.fillStyle  = '#ff6b00';
  ctx.font       = 'bold 13px Courier New';
  ctx.textAlign  = 'center';
  ctx.fillText('StelaCore Systems – SGSI EM CRISE', canvas.width / 2, 40);

  // Título (resultado)
  ctx.fillStyle  = career.color;
  ctx.font       = 'bold 58px Courier New';
  ctx.fillText(career.title, canvas.width / 2, 110);

  // Cargo
  ctx.fillStyle = '#7a9a7a';
  ctx.font      = '14px Courier New';
  ctx.fillText(career.role, canvas.width / 2, 135);

  // Nome do jogador
  ctx.fillStyle = '#e8ffe8';
  ctx.font      = 'bold 20px Courier New';
  ctx.fillText(`${State.player.name} ${State.player.surname}`, canvas.width / 2, 170);

  // Pontuação
  ctx.fillStyle = career.color;
  ctx.font      = 'bold 72px Courier New';
  ctx.fillText(`${finalScore}`, canvas.width / 2, 255);
  ctx.fillStyle = '#7a9a7a';
  ctx.font      = '13px Courier New';
  ctx.fillText('PONTUAÇÃO FINAL (0–100)', canvas.width / 2, 278);

  // Grade de stats
  const statItems = [
    ['Risco',         `${s.risk}%`,         s.risk > 60 ? '#ff0044' : '#00ff41'],
    ['Conformidade',  `${s.compliance}%`,   '#00bfff'],
    ['Reputação',     `${s.reputation}%`,   '#00ff41'],
    ['Disponib.',     `${s.availability}%`, '#00cc33'],
    ['Maturidade',    `${s.maturity}%`,     '#ff6b00'],
    ['Financeiro',    `${s.financial}%`,    '#ffcc00'],
    ['Satisfação',    `${s.satisfaction}%`, '#00bfff'],
    ['Score',         `${finalScore}`,      career.color]
  ];

  const gx = 60, gy = 310, gw = 85, gh = 60, cols = 8;
  statItems.forEach(([label, val, color], i) => {
    const x = gx + i * (gw + 10);
    ctx.fillStyle = '#0a150a';
    ctx.strokeStyle = '#1a2e1a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, gy, gw, gh, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font      = 'bold 18px Courier New';
    ctx.textAlign = 'center';
    ctx.fillText(val, x + gw / 2, gy + 26);

    ctx.fillStyle = '#7a9a7a';
    ctx.font      = '9px Courier New';
    ctx.fillText(label, x + gw / 2, gy + 44);
  });

  // Mensagem (trecho)
  const msgShort = career.message.length > 100 ? career.message.substring(0, 100) + '...' : career.message;
  ctx.fillStyle = '#7a9a7a';
  ctx.font      = '11px Courier New';
  ctx.textAlign = 'center';
  wrapText(ctx, msgShort, canvas.width / 2, 410, 680, 16);

  // Frase final
  ctx.fillStyle = '#00cc33';
  ctx.font      = 'italic 12px Courier New';
  ctx.fillText('"Em Segurança da Informação, decisões erradas custam milhões."', canvas.width / 2, 468);

  // Rodapé
  ctx.fillStyle = '#3a5a3a';
  ctx.font      = '11px Courier New';
  const date = new Date().toLocaleDateString('pt-BR');
  ctx.fillText(`Simulado em ${date} | Prof.ª Maristela Oliveira | SGSI em Crise v1.0`, canvas.width / 2, 498);

  // Download
  canvas.toBlob(blob => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `SGSI-em-Crise_${State.player.name}_${State.player.surname}_${Date.now()}.png`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast('Resultado salvo como imagem PNG!', 'good');
  }, 'image/png');
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  for (const word of words) {
    const test = line + word + ' ';
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      ctx.fillText(line, x, y);
      line = word + ' ';
      y += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, y);
}

// ── REINICIAR JOGO ────────────────────────────────────────────
function restartGame() {
  // Reset do estado
  Object.assign(State, {
    player: { name: '', surname: '' },
    phase: 0, score: 0, budget: 200,
    selectedControls: [],
    stats: { risk: 75, compliance: 25, reputation: 50, availability: 80, maturity: 20, financial: 60, satisfaction: 50 },
    eventQueue: [], activeEvent: null, eventTimer: null, eventElapsed: 0,
    phaseTimer: null, phaseElapsed: 0, phaseDuration: 0,
    inbox: [], alerts: [], logs: [], selectedInbox: null, unreadEmails: 0,
    ambientTimer: null, crisisActive: false, eventInProgress: false
  });

  // Limpar UI
  const bodies = ['alerts-body', 'log-body', 'inbox-list', 'inbox-detail', 'event-panel-body'];
  bodies.forEach(id => { const el = $(id); if (el) el.innerHTML = ''; });
  $('crisis-overlay')?.classList.remove('active');

  showScreen('screen-login');
  $('player-name').value = '';
  $('player-surname').value = '';
  $('player-name').focus();
  announce('Jogo reiniciado. Insira seu nome e sobrenome para iniciar.');
}

// ── BOTÃO DE SOM ──────────────────────────────────────────────
function toggleSound() {
  const on = AudioSystem.toggle();
  const btn = $('btn-sound');
  if (btn) {
    btn.textContent = on ? '🔊' : '🔇';
    btn.setAttribute('aria-label', on ? 'Desativar som' : 'Ativar som');
    btn.classList.toggle('active', on);
  }
  toast(on ? 'Som ativado' : 'Som desativado', 'info', 1500);
}

// ── INICIALIZAÇÃO ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initMatrixRain();
  initAuth();

  // Botão de som
  $('btn-sound')?.addEventListener('click', toggleSound);

  // Botões da tela de resultado
  $('btn-save-image')?.addEventListener('click', saveResultAsImage);
  $('btn-restart')?.addEventListener('click', restartGame);
  $('btn-teacher-refresh')?.addEventListener('click', loadTeacherDashboard);
  $('btn-teacher-logout')?.addEventListener('click', logoutToLogin);

  showScreen('screen-login');
  addLog('[INFO] Sistema SGSI em Crise inicializado – v1.0', 'info');
});
