# K9 Track — Esboço de Frontend (TCC)

Protótipo web para gestão, monitoramento e análise de desempenho em treinamentos caninos, voltado para canis policiais, adestradores e centros de treinamento.

Este repositório contém a etapa inicial de **frontend** com dados simulados em memória e persistência local em `localStorage`, estruturado em módulos para espelhar a futura API REST em Java + Spring com isolamento multi-tenant (`tenant_id`).

---

## Stack

- **React 18 + Vite + TypeScript**
- **React Router** (`react-router-dom`)
- **Tailwind CSS** (`@tailwindcss/vite`)
- **Recharts** (gráficos do dashboard)
- **Persistência local** via `localStorage` (sem backend)

---

## Como rodar o projeto

Pré-requisito: **Node.js** (LTS) instalado.

No **CMD** (Prompt de Comando do Windows), dentro da pasta do projeto:

```cmd
npm install
npm run dev
```

Depois, abra o endereço exibido no terminal (por padrão `http://localhost:5173`).

Para gerar o build de produção e validar tipagem TypeScript:

```cmd
npm run build
```

---

## Usuários de teste (Multi-tenancy)

Na tela de login é possível entrar com **1 clique** em qualquer usuário de teste ou digitar o e-mail abaixo com **qualquer senha**:

| Organização (Tenant) | Usuário | Perfil | E-mail | Cães iniciais |
| :--- | :--- | :--- | :--- | :--- |
| **Canil Policial** | Treinador A (Sgt. Carlos) | `ADMIN` | `treinador.a@canilpolicial.gov.br` | Bob (Pastor-alemão), Rex (Pastor-belga) |
| **Canil Policial** | Treinador B (Cb. Fernanda) | `TREINADOR` | `treinador.b@canilpolicial.gov.br` | Bob (Pastor-alemão), Rex (Pastor-belga) |
| **Adestrador Particular** | Treinador C (Lucas Mendes) | `ADMIN` | `treinador.c@adestradorparticular.com` | Thor (Labrador), Max (Border collie) |

> Para testar o isolamento de dados, entre como **Treinador A** (Canil Policial), faça login depois como **Treinador C** (Adestrador Particular) e observe que cães, tutores, catálogo de exercícios, sessões e indicadores do dashboard são completamente isolados por `tenantId`.

---

## Restaurar dados de exemplo

No menu lateral há o botão **"Restaurar dados de exemplo"**, que limpa o `localStorage` e recarrega o conjunto inicial (`src/shared/data/seed.ts`), incluindo:

- A sessão de exemplo do **Bob** em **30/11/2026** (45 min — Rolar 10/8 Boa, Sentar 2/2 Excelente, Busca de objetos 5/3 Regular).
- Mais 22 sessões distribuídas nas últimas 4 semanas entre os dois tenants para demonstrar evolução semanal e comparativos no dashboard.

---

## Estrutura de pastas

```text
src/
  modules/
    auth/          # Login simulado, AuthContext e authService
    cao/           # Lista, cadastro/edição, ficha individual e caoService
    tutor/         # CRUD de tutores e tutorService
    exercicio/     # CRUD de categorias e exercícios agrupados + exercicioService
    treinamento/   # Nova sessão com cálculo ao vivo, lista, detalhes e treinamentoService
    dashboard/     # KPIs, gráficos Recharts, destaques e dashboardService
  shared/
    components/    # Layout responsivo, PrivateRoute e componentes base
    services/      # mockApi.ts (camada assíncrona simulando a futura API REST)
    types/         # Interfaces TypeScript das entidades de domínio
    data/          # seed.ts com os dados iniciais
    utils/         # Cálculo de aproveitamento e formatação
```

---

## O que é simulado neste esboço

1. **Autenticação e sessão:** não há validação real de senha nem JWT. O usuário logado é armazenado em `localStorage` (`k9track_session_v1`) e o `tenantId` é obtido exclusivamente do contexto de autenticação (`AuthContext`), nunca de um campo editável em formulário.
2. **Camada de API (`src/shared/services/mockApi.ts`):** todas as operações são assíncronas (`Promise`) e persistem em `localStorage` (`k9track_db_v1`). Cada módulo possui seu próprio `*Service.ts`, permitindo substituir as chamadas ao `mockApi` por `fetch`/REST no backend Java + Spring sem alterar as telas.
3. **Isolamento multi-tenant:** todas as consultas, criações, atualizações e exclusões no `mockApi` filtram e validam o `tenantId` do usuário logado.
4. **Regras de negócio já aplicadas no frontend/mockApi:**
   - **Preservação de histórico:** cães e exercícios já utilizados em treinamentos são inativados em vez de excluídos.
   - **Aproveitamento:** `(soma dos acertos / soma das tentativas) * 100`, exibindo `"Sem dados"` quando não há tentativas.
   - **Validações:** campos obrigatórios do cão (nome, raça, sexo, status), acertos entre `0` e `tentativas`, duração não negativa.
   - **Tutor opcional** e suporte a múltiplos treinadores do mesmo tenant atuando com o mesmo cão.
