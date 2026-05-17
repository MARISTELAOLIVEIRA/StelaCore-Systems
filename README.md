# SGSI em Crise

[![Status](https://img.shields.io/badge/status-em%20desenvolvimento-00ff41?style=for-the-badge)](https://github.com/SEU-USUARIO/SEU-REPOSITORIO)
[![Versão](https://img.shields.io/badge/versao-1.0-ff6b00?style=for-the-badge)](https://github.com/SEU-USUARIO/SEU-REPOSITORIO/releases)
[![Tecnologias](https://img.shields.io/badge/stack-HTML5%20%7C%20CSS3%20%7C%20JavaScript-00bfff?style=for-the-badge)](https://github.com/SEU-USUARIO/SEU-REPOSITORIO)
[![Licença](https://img.shields.io/badge/licenca-MIT-ffcc00?style=for-the-badge)](https://github.com/SEU-USUARIO/SEU-REPOSITORIO)
[![GitHub Pages](https://img.shields.io/badge/github%20pages-online-00cc66?style=for-the-badge&logo=github)](https://SEU-USUARIO.github.io/SEU-REPOSITORIO/)

> Dica rápida: troque `SEU-USUARIO` e `SEU-REPOSITORIO` pelos dados do seu GitHub para os badges apontarem para o link final.

Simulador Gamificado de Gestão de Segurança da Informação desenvolvido com HTML5, CSS3 e JavaScript.

Projeto educacional para aulas práticas de SGSI, com foco em tomada de decisão, resposta a incidentes, governança e melhoria contínua.

**Responsável:** Prof.ª Maristela Oliveira

![Capa do projeto SGSI em Crise](assets/images/hero-sgsi.svg)

---

## Visão Geral

O **SGSI em Crise** coloca os alunos no papel de analistas de segurança da empresa fictícia **StelaCore Systems**.
Ao longo da simulação, a turma enfrenta:

- ataques cibernéticos
- auditorias
- falhas humanas
- pressão executiva
- vazamentos de dados
- incidentes críticos

O objetivo não é apenas pontuar, mas desenvolver competências reais de gestão em Segurança da Informação.

Em linguagem acadêmica: aprendizagem ativa, contextualizada e orientada por problema.
Em linguagem de sala: menos slide eterno e mais decisão que dá frio na espinha.

---

## Objetivos Pedagógicos

- consolidar conceitos de SGSI
- aplicar fundamentos da ISO/IEC 27001 e 27002
- estimular raciocínio crítico e decisão sob pressão
- fortalecer visão de governança, risco e compliance
- transformar teoria em prática imersiva

---

## Mecânicas do Jogo

- **Fase 1 - Estruturação:** escolha de controles de segurança com orçamento limitado
- **Fase 2 - Operação:** eventos dinâmicos do cotidiano de SI
- **Fase 3 - Crise:** incidente severo com impacto alto
- **Fase 4 - Recuperação:** continuidade, comunicação e melhoria contínua
- **Fase 5 - Resultado Final:** maturidade, desempenho e carreira

### Indicadores acompanhados em tempo real

- risco organizacional
- conformidade
- reputação
- disponibilidade
- maturidade do SGSI
- financeiro
- satisfação dos clientes

---

## Tecnologias Utilizadas

| Camada | Tecnologia | Uso no projeto |
|---|---|---|
| Estrutura | HTML5 | organização das telas, painéis, formulários e semântica acessível |
| Estilo | CSS3 | identidade cyberpunk, responsividade, animações e contraste visual |
| Lógica | JavaScript (Vanilla) | motor de fases, eventos, pontuação, temporizadores e estado do jogo |
| Áudio | Web Audio API | alertas sonoros e feedback de ação sem arquivos externos |
| Renderização gráfica | Canvas API | efeito visual de fundo (matrix rain) |
| Exportação | Canvas toBlob | geração de resultado final em PNG |

Sem dependências externas, sem backend e sem banco de dados.

---

## Arquitetura Visual do Projeto

![Diagrama da arquitetura front-end](assets/images/arquitetura-simples.svg)

---

## Fluxo Didático Sugerido

![Fluxo didático para uso em sala](assets/images/fluxo-didatico.svg)

1. Contextualização de conceitos SGSI
2. Simulação em equipes
3. Debriefing técnico das decisões
4. Síntese de lições aprendidas
5. Fechamento avaliativo

Resumo acadêmico-bem-humorado: rigor conceitual com adrenalina pedagógica controlada.

---

## Diferenciais

- dashboard estilo Cybersecurity/SOC
- eventos aleatórios com consequências reais
- pontuação automática por qualidade de decisão
- inbox corporativa, logs e alertas em tempo real
- exportação do resultado final em imagem PNG
- foco em acessibilidade e uso didático em sala

---

## Acessibilidade

O projeto inclui ajustes para melhorar a experiência de alunos com leitor de tela:

- tempo ampliado para fases e eventos
- anúncios para tecnologias assistivas (`aria-live`)
- foco visível e navegação por teclado
- suporte a redução de movimento

---

## Estrutura do Projeto

```text
GSI-em-Crise/
├── index.html
├── README.md
├── Leia-me.txt
├── assets/
│   └── images/
│       ├── hero-sgsi.svg
│       ├── arquitetura-simples.svg
│       └── fluxo-didatico.svg
├── css/
│   └── style.css
└── js/
    ├── data.js
    ├── audio.js
    └── game.js
```

---

## Como Executar Localmente

Como é um projeto estático, basta abrir o `index.html` no navegador.

Opcionalmente, use um servidor local simples para testes:

```bash
python3 -m http.server 8000
```

Depois acesse: `http://localhost:8000`

---

## Publicar no GitHub Pages (Passo a Passo)

### 1) Suba o projeto para o GitHub

```bash
git init
git add .
git commit -m "feat: simulador SGSI em crise"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/SEU-REPOSITORIO.git
git push -u origin main
```

### 2) Habilite o Pages no repositório

1. Abra o repositório no GitHub
2. Vá em **Settings**
3. Clique em **Pages**
4. Em **Build and deployment**:
   - **Source:** Deploy from a branch
   - **Branch:** `main`
   - **Folder:** `/ (root)`
5. Salve

### 3) Acesse o link publicado

```text
https://SEU-USUARIO.github.io/SEU-REPOSITORIO/
```

> Dica: a publicação pode levar alguns minutos na primeira vez.

---

## Uso em Sala de Aula

Sugestão de aplicação:

1. dividir turma em grupos
2. executar uma rodada completa por grupo
3. comparar estratégias e indicadores finais
4. discutir governança, risco e continuidade
5. registrar evidências e plano de melhoria

---

## Possíveis Expansões

- ranking por turma
- modo professor
- multiplayer
- relatórios automáticos
- cenários customizados
- integração com base de dados

---

## Créditos

**SGSI em Crise**

Projeto educacional desenvolvido para a disciplina de Gestão de Segurança da Informação.

**Prof.ª Maristela Oliveira**

---

## Frase do Jogo

> "Em Segurança da Informação, decisões erradas custam milhões."
