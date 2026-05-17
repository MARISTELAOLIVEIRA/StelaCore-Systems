// ============================================================
// SUPABASE CONFIGURATION & AUTH
// Integração com Supabase para autenticação e ranking
// ============================================================

'use strict';

// ── CREDENCIAIS SUPABASE ──────────────────────────────────────
// IMPORTANTE: Substituir pelos seus valores reais do Supabase!
const SUPABASE_URL = 'https://isnmqovwcmwrzbafpknp.supabase.co';
const SUPABASE_KEY = 'sb_publishable_p7CqrA9dQNM9JqjAJm3TKg_jKcvQ2Vp';

let supabaseClient = null;

function mapAuthErrorMessage(message) {
  const normalized = (message || '').toLowerCase();

  if (normalized.includes('email rate limit exceeded')) {
    return 'Muitas tentativas de cadastro em pouco tempo. Aguarde alguns minutos ou faca login com um usuario ja criado.';
  }

  if (normalized.includes('user already registered')) {
    return 'Este email ja esta cadastrado. Use a aba de login.';
  }

  if (normalized.includes('invalid login credentials')) {
    return 'Email ou senha invalidos.';
  }

  return message || 'Falha de autenticacao.';
}

function buildDisplayName(profile, userId) {
  const fullName = `${profile?.name || ''} ${profile?.surname || ''}`.trim();
  if (fullName) return fullName;

  const email = (profile?.email || '').trim();
  if (email) return email;

  const shortId = (userId || '').slice(0, 8);
  return shortId ? `Aluno ${shortId}` : 'Aluno sem identificacao';
}

async function fetchPlayerProfiles(userIds) {
  const ids = [...new Set((userIds || []).filter(Boolean))];
  if (ids.length === 0) return new Map();

  const { data, error } = await supabaseClient
    .from('players')
    .select('id, name, surname, email')
    .in('id', ids);

  if (error) throw new Error(`Players fetch error: ${error.message}`);

  return new Map((data || []).map(player => [player.id, player]));
}

async function ensurePlayerProfile(userId, email, name, surname) {
  const payload = {
    id: userId,
    email: email || null,
    name: (name || '').trim() || 'Aluno',
    surname: (surname || '').trim() || ''
  };

  const { error } = await supabaseClient
    .from('players')
    .upsert([payload], { onConflict: 'id' });

  if (error) {
    throw new Error(`Profile upsert error: ${error.message}`);
  }
}

// Inicializar cliente Supabase
function initSupabase() {
  if (typeof window.supabase === 'undefined' || typeof window.supabase.createClient !== 'function') {
    console.error('Supabase JS client não foi carregado. Verifique o CDN no HTML.');
    return false;
  }
  try {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    console.log('✓ Supabase inicializado');
    return true;
  } catch (err) {
    console.error('❌ Falha ao inicializar Supabase:', err.message);
    return false;
  }
}

// ── AUTENTICAÇÃO ──────────────────────────────────────────────

async function signUpPlayer(email, password, name, surname) {
  try {
    // 1. Criar usuário no Auth do Supabase
    const { data: authData, error: authError } = await supabaseClient.auth.signUp({
      email,
      password,
      options: {
        data: { name, surname }
      }
    });

    if (authError) throw new Error(mapAuthErrorMessage(authError.message));

    const userId = authData.user?.id;
    if (!userId) throw new Error('Usuário criado mas sem ID');

    // Se houver sessão ativa após o cadastro, cria o perfil imediatamente.
    // Em projetos com confirmação de email obrigatória, a sessão pode vir nula,
    // e o perfil será criado no primeiro login confirmado.
    if (authData.session) {
      await ensurePlayerProfile(userId, email, name, surname);
    }

    console.log('✓ Cadastro realizado com sucesso');
    return {
      success: true,
      userId,
      needsEmailConfirmation: !authData.session
    };
  } catch (err) {
    console.error('❌ Erro no cadastro:', err.message);
    return { success: false, error: err.message };
  }
}

async function loginPlayer(email, password) {
  try {
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw new Error(mapAuthErrorMessage(error.message));

    const userId = data.session?.user?.id;
    if (!userId) throw new Error('Sessão criada mas sem ID de usuário');

    // Buscar dados do jogador
    let { data: playerData, error: fetchError } = await supabaseClient
      .from('players')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (fetchError) throw new Error(`Fetch error: ${fetchError.message}`);

    if (!playerData) {
      const metadata = data.session?.user?.user_metadata || {};
      await ensurePlayerProfile(
        userId,
        email,
        metadata.name || email.split('@')[0],
        metadata.surname || ''
      );

      const refetch = await supabaseClient
        .from('players')
        .select('*')
        .eq('id', userId)
        .single();

      if (refetch.error) throw new Error(`Fetch error: ${refetch.error.message}`);
      playerData = refetch.data;
    }

    console.log('✓ Login realizado com sucesso');
    return { success: true, userId, player: playerData };
  } catch (err) {
    console.error('❌ Erro no login:', err.message);
    return { success: false, error: err.message };
  }
}

async function logoutPlayer() {
  try {
    const { error } = await supabaseClient.auth.signOut();
    if (error) throw new Error(error.message);
    console.log('✓ Logout realizado');
    return { success: true };
  } catch (err) {
    console.error('❌ Erro no logout:', err.message);
    return { success: false, error: err.message };
  }
}

async function getCurrentUser() {
  try {
    const { data } = await supabaseClient.auth.getSession();
    return data.session?.user || null;
  } catch (err) {
    console.error('Erro ao obter usuário atual:', err);
    return null;
  }
}

// ── SCORE & RANKING ───────────────────────────────────────────

async function savePlayerScore(userId, finalScore, stats, careerResult) {
  try {
    const { error } = await supabaseClient
      .from('scores')
      .insert([{
        player_id: userId,
        final_score: finalScore,
        risk: stats.risk,
        compliance: stats.compliance,
        reputation: stats.reputation,
        availability: stats.availability,
        maturity: stats.maturity,
        financial: stats.financial,
        satisfaction: stats.satisfaction,
        career_result: careerResult
      }]);

    if (error) throw new Error(error.message);
    console.log('✓ Score salvo com sucesso');
    return { success: true };
  } catch (err) {
    console.error('❌ Erro ao salvar score:', err.message);
    return { success: false, error: err.message };
  }
}

async function getGlobalRanking(limit = 10) {
  try {
    const { data: playersData, error: playersError } = await supabaseClient
      .from('players')
      .select('id, name, surname, email, is_teacher')
      .eq('is_teacher', false);

    if (playersError) throw new Error(playersError.message);

    const { data, error } = await supabaseClient
      .from('scores')
      .select('id, player_id, final_score, career_result, created_at')
      .order('created_at', { ascending: false })
      .limit(10000);

    if (error) throw new Error(error.message);
    const players = playersData || [];
    const bestScoreByPlayer = new Map();

    (data || []).forEach(item => {
      const previous = bestScoreByPlayer.get(item.player_id);
      if (!previous || Number(item.final_score || 0) > Number(previous.final_score || 0)) {
        bestScoreByPlayer.set(item.player_id, item);
      }
    });

    let ranking = players.map(player => {
      const best = bestScoreByPlayer.get(player.id);
      return {
        id: best?.id || null,
        player_id: player.id,
        final_score: best ? Number(best.final_score || 0) : null,
        career_result: best?.career_result || 'Ainda não concluiu',
        created_at: best?.created_at || null,
        player_name: buildDisplayName(player, player.id)
      };
    });

    ranking.sort((a, b) => {
      const aScore = a.final_score;
      const bScore = b.final_score;
      if (aScore === null && bScore !== null) return 1;
      if (aScore !== null && bScore === null) return -1;
      if (aScore !== null && bScore !== null && bScore !== aScore) return bScore - aScore;
      return a.player_name.localeCompare(b.player_name, 'pt-BR');
    });

    if (typeof limit === 'number' && limit > 0) {
      ranking = ranking.slice(0, limit);
    }

    console.log(`✓ Ranking carregado (${ranking.length} alunos)`);
    return { success: true, ranking };
  } catch (err) {
    console.error('❌ Erro ao carregar ranking:', err.message);
    return { success: false, error: err.message, ranking: [] };
  }
}

async function getTeacherDashboardData(limit = 1000) {
  try {
    const { data, error } = await supabaseClient
      .from('scores')
      .select('player_id, final_score, career_result, created_at')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(error.message);

    const rows = data || [];
    const profiles = await fetchPlayerProfiles(rows.map(item => item.player_id));
    const byPlayer = new Map();

    rows.forEach(item => {
      const profile = profiles.get(item.player_id) || {};
      const key = item.player_id;
      if (!key) return;

      if (!byPlayer.has(key)) {
        byPlayer.set(key, {
          playerId: key,
          name: buildDisplayName(profile, key),
          email: profile.email || '-',
          attempts: 0,
          bestScore: 0,
          latestAt: item.created_at,
          latestResult: item.career_result || '-'
        });
      }

      const agg = byPlayer.get(key);
      agg.attempts += 1;
      agg.bestScore = Math.max(agg.bestScore, Number(item.final_score || 0));

      if (!agg.latestAt || new Date(item.created_at) > new Date(agg.latestAt)) {
        agg.latestAt = item.created_at;
        agg.latestResult = item.career_result || '-';
      }
    });

    const students = Array.from(byPlayer.values())
      .sort((a, b) => b.bestScore - a.bestScore || b.attempts - a.attempts);

    return {
      success: true,
      ranking: students.slice(0, 10),
      students,
      totalAttempts: rows.length,
      totalStudents: students.length
    };
  } catch (err) {
    console.error('❌ Erro ao carregar painel da professora:', err.message);
    return {
      success: false,
      error: err.message,
      ranking: [],
      students: [],
      totalAttempts: 0,
      totalStudents: 0
    };
  }
}

async function getPlayerScores(userId) {
  try {
    const { data, error } = await supabaseClient
      .from('scores')
      .select('*')
      .eq('player_id', userId)
      .order('created_at', { ascending: false })
      .limit(10);

    if (error) throw new Error(error.message);
    console.log(`✓ Scores do jogador carregados (${data?.length || 0} resultados)`);
    return { success: true, scores: data || [] };
  } catch (err) {
    console.error('❌ Erro ao carregar scores:', err.message);
    return { success: false, error: err.message, scores: [] };
  }
}

// ── GESTÃO DE ALUNOS (PROFESSORA) ────────────────────────────

async function getTeacherPlayers(limit = 500) {
  try {
    const { data, error } = await supabaseClient
      .from('players')
      .select('id, email, name, surname, is_teacher, created_at')
      .eq('is_teacher', false)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(error.message);
    return { success: true, players: data || [] };
  } catch (err) {
    console.error('❌ Erro ao listar alunos:', err.message);
    return { success: false, error: err.message, players: [] };
  }
}

async function updateStudentProfileByTeacher(playerId, name, surname, email) {
  try {
    const payload = {
      name: (name || '').trim(),
      surname: (surname || '').trim(),
      email: (email || '').trim().toLowerCase()
    };

    if (!payload.name || !payload.surname || !payload.email) {
      throw new Error('Nome, sobrenome e email sao obrigatorios.');
    }

    const { data, error } = await supabaseClient
      .from('players')
      .update(payload)
      .eq('id', playerId)
      .eq('is_teacher', false)
      .select('id, email, name, surname, is_teacher, created_at')
      .single();

    if (error) throw new Error(error.message);
    return { success: true, player: data };
  } catch (err) {
    console.error('❌ Erro ao atualizar aluno:', err.message);
    return { success: false, error: err.message };
  }
}

async function deleteStudentProfileByTeacher(playerId) {
  try {
    const { data, error } = await supabaseClient
      .from('players')
      .delete()
      .eq('id', playerId)
      .eq('is_teacher', false)
      .select('id');

    if (error) throw new Error(error.message);

    if (!data || data.length === 0) {
      throw new Error('Nenhum aluno foi excluido. Verifique as policies RLS de DELETE para professora.');
    }

    return { success: true };
  } catch (err) {
    console.error('❌ Erro ao excluir aluno:', err.message);
    return { success: false, error: err.message };
  }
}

// ── HELPERS ───────────────────────────────────────────────────

function isPlayerLoggedIn() {
  return !!localStorage.getItem('supabase.auth.token');
}

function getStoredUserId() {
  return localStorage.getItem('gsi-user-id');
}

function setStoredUserId(userId) {
  localStorage.setItem('gsi-user-id', userId);
}

function clearStoredUserId() {
  localStorage.removeItem('gsi-user-id');
}
