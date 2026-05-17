# 🔗 Integração Supabase – Guia Completo

Bem-vindo à integração do jogo **SGSI em Crise** com **Supabase**! Este guia mostra exatamente como configurar o banco de dados e credenciais.

---

## 1️⃣ Criar Conta Supabase

1. Acesse: **https://supabase.com**
2. Clique em **"Sign up"** e crie uma conta (recomendado usar GitHub)
3. Crie um novo **projeto** (ex: `gsi-em-crise`)
4. Escolha a região mais próxima de você

---

## 2️⃣ Configurar Credenciais no Jogo

Após criar o projeto, você terá essas credenciais. Edite o arquivo:

📄 **`js/supabase-config.js`**

Na linha 7-8, substitua pelos seus valores reais:

```javascript
const SUPABASE_URL = 'https://seu-projeto-id.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'; // Sua chave anon pública
```

**Como encontrar esses valores:**
1. No painel do Supabase, clique em **"Settings"** → **"API"**
2. Copie:
   - **Project URL** → `SUPABASE_URL`
   - **anon (public)** → `SUPABASE_KEY`

---

## 3️⃣ Criar as Tabelas do Banco

Abra o **SQL Editor** do Supabase e execute os comandos abaixo:

### **Tabela 1: `players` (Usuários)**

```sql
CREATE TABLE players (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  surname TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**O que faz:** Armazena os dados dos jogadores logados.
- `id`: ID do usuário do Supabase Auth
- `email`: Email único do jogador
- `name`: Primeiro nome
- `surname`: Sobrenome
- `created_at`: Data de criação da conta

---

### **Tabela 2: `scores` (Pontuações)**

```sql
CREATE TABLE scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  final_score INTEGER NOT NULL,
  risk INTEGER NOT NULL,
  compliance INTEGER NOT NULL,
  reputation INTEGER NOT NULL,
  availability INTEGER NOT NULL,
  maturity INTEGER NOT NULL,
  financial INTEGER NOT NULL,
  satisfaction INTEGER NOT NULL,
  career_result TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**O que faz:** Armazena todas as pontuações e resultados dos jogadores.
- `player_id`: Referência ao jogador (liga-se à tabela `players`)
- `final_score`: Pontuação final (0-100)
- `risk`, `compliance`, `reputation`, etc.: Valores finais de cada métrica
- `career_result`: Resultado da carreira (ex: "PROMOVIDO", "DEMITIDO")
- `created_at`: Data/hora que completou a simulação

---

### **Tabela 3: `ranking` (Opcional – View para performance)**

Para um ranking mais rápido, você pode criar uma **view** (opcional):

```sql
CREATE VIEW ranking AS
SELECT 
  s.id,
  s.player_id,
  s.final_score,
  s.career_result,
  s.created_at,
  p.name,
  p.surname,
  p.email
FROM scores s
JOIN players p ON s.player_id = p.id
ORDER BY s.final_score DESC, s.created_at ASC
LIMIT 100;
```

---

## 4️⃣ Configurar RLS (Row Level Security) – Segurança

Adicione segurança ao banco para que cada jogador veja apenas seus próprios dados:

### **Ativar RLS na tabela `players`:**

```sql
ALTER TABLE players ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Jogadores podem ler seus próprios dados"
  ON players
  FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Jogadores podem atualizar seus próprios dados"
  ON players
  FOR UPDATE
  USING (auth.uid() = id);
```

### **Ativar RLS na tabela `scores`:**

```sql
ALTER TABLE scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Jogadores podem inserir suas pontuações"
  ON scores
  FOR INSERT
  WITH CHECK (auth.uid() = player_id);

CREATE POLICY "Jogadores podem ler suas pontuações"
  ON scores
  FOR SELECT
  USING (auth.uid() = player_id);

CREATE POLICY "Ranking é público"
  ON scores
  FOR SELECT
  USING (true);  -- Qualquer um pode ver o ranking público
```

---

## 5️⃣ Habilitar Email/Password Auth

1. No painel do Supabase, vá para **"Authentication"** → **"Providers"**
2. Certifique-se de que **"Email"** está ativado
3. Adicione seus domínios autorizados em **"CORS Allowed Origins"**:
   - `http://localhost:5500` (desenvolvimento local)
   - `https://seu-usuario.github.io` (GitHub Pages)

---

## 6️⃣ Resumo das Tabelas

| Tabela | Colunas | Descrição |
|--------|---------|-----------|
| `players` | id, email, name, surname, created_at | Dados de usuários |
| `scores` | id, player_id, final_score, risk, compliance, reputation, availability, maturity, financial, satisfaction, career_result, created_at | Resultados de simulações |
| `ranking` (view) | Combina players + scores | Ranking público |

---

## 7️⃣ Testando Localmente

1. No VS Code, abra um terminal
2. Instale um servidor local rápido:
   ```bash
   python3 -m http.server 5500
   ```
3. Acesse: `http://localhost:5500`
4. Teste login/registro e veja os dados aparecerem no Supabase

---

## 8️⃣ Publicar no GitHub Pages

1. Commit e push para seu repositório:
   ```bash
   git add .
   git commit -m "Integração Supabase com autenticação e ranking"
   git push origin main
   ```

2. No repositório GitHub, vá para **Settings** → **Pages**
3. Selecione a branch `main` e pasta `/ (root)`
4. Aguarde alguns minutos e sua página estará em: `https://seu-usuario.github.io/GSI-em-Crise`

---

## 🔒 Segurança Recomendada

- ✅ **Nunca** compartilhe sua chave privada (`service_role`)
- ✅ Use apenas a chave **anon (public)** no frontend
- ✅ Configure **RLS** em todas as tabelas
- ✅ Adicione seus domínios à lista **CORS Allowed Origins**
- ✅ Ative **Email Confirmation** para registros (opcional)

---

## 🆘 Dúvidas?

- **Docs Supabase:** https://supabase.com/docs
- **SDK JavaScript:** https://supabase.com/docs/reference/javascript/auth-signup
- **Exemplos:** https://github.com/supabase/supabase/tree/master/examples

---

**Pronto! 🎮 Seu jogo agora tem autenticação, ranking global e persistência de dados!**
