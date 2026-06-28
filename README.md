# Agentic Workflow Automation Platform

A full-stack production-grade platform for creating, managing, and monitoring autonomous multi-agent workflows. Build complex automation pipelines using a visual drag-and-drop editor, powered by LangChain and LangGraph.

## Features

- **Visual Workflow Builder** — React Flow canvas with drag-and-drop node palette
- **5 AI Agents** — Research, Data Processing, Email, Code, and Coordinator
- **9 Tools** — Web search, calculator, Python REPL, file reader, HTTP requests, email, DB query, weather, news
- **Real-time Execution** — WebSocket streaming of agent thinking steps
- **Dashboard Analytics** — Metrics, charts, and execution history
- **JWT Authentication** — Secure login with role-based access
- **Background Processing** — Celery workers for non-blocking execution
- **Dual Memory** — Redis (short-term) + PostgreSQL (long-term)

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3.11, FastAPI, LangChain, LangGraph |
| Database | PostgreSQL 15 (SQLAlchemy async) |
| Cache/Memory | Redis 7 |
| Task Queue | Celery |
| Frontend | React 18, TypeScript, Vite |
| UI | Tailwind CSS, React Flow, Recharts |
| State | Zustand, React Query |
| Deployment | Docker Compose, Nginx |

## Quick Start

### Prerequisites
- **Docker & Docker Compose** (v2+)
- **Node.js 18+** (for frontend development)

### 1. Clone and Configure

```bash
cd agent-workflow-platform

# Edit environment variables
cp .env.example .env
# Add your API keys (OPENAI_API_KEY is required for agent execution)
```

### 2. Start Backend Services

```bash
docker-compose up -d
```

This starts:
- FastAPI backend on `http://localhost:8000`
- PostgreSQL on port `5432`
- Redis on port `6379`
- Celery worker for background tasks

### 3. Start Frontend (Development)

```bash
cd frontend
npm install
npm run dev
```

Frontend available at `http://localhost:5173`

### 4. Access the Platform

- **App**: http://localhost:5173
- **API Docs**: http://localhost:8000/docs
- **Health Check**: http://localhost:8000/health

### 5. Create Your First Account

Register at the login page, then:
1. Navigate to **Workflows**
2. Use a template or create a new workflow
3. Drag nodes from the palette onto the canvas
4. Connect nodes to define the execution flow
5. Click **Run** to execute

## Project Structure

```
agent-workflow-platform/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app + WebSocket
│   │   ├── config.py            # Pydantic Settings
│   │   ├── api/
│   │   │   ├── auth.py          # Auth endpoints
│   │   │   ├── workflows.py     # Workflow CRUD
│   │   │   ├── executions.py    # Execution + dashboard
│   │   │   ├── agents.py        # Agent/tool listing
│   │   │   └── deps.py          # JWT, DB dependencies
│   │   ├── agents/
│   │   │   ├── base_agent.py    # ReAct agent base
│   │   │   └── tools_registry.py # 9 tool implementations
│   │   ├── models/
│   │   │   └── database.py      # SQLAlchemy models
│   │   ├── schemas/
│   │   │   └── pydantic_models.py
│   │   ├── memory/
│   │   │   └── redis_memory.py  # Redis + PG memory
│   │   └── tasks/
│   │       └── celery_tasks.py  # Background execution
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.tsx              # Router + protected routes
│   │   ├── api/client.ts        # Axios + JWT interceptor
│   │   ├── store/authStore.ts   # Zustand auth state
│   │   ├── pages/
│   │   │   ├── LoginPage.tsx
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── WorkflowsPage.tsx
│   │   │   ├── WorkflowBuilderPage.tsx
│   │   │   ├── ExecutionsPage.tsx
│   │   │   ├── AgentsPage.tsx
│   │   │   └── SettingsPage.tsx
│   │   └── components/shared/
│   │       └── AppLayout.tsx
│   ├── package.json
│   └── vite.config.ts
├── nginx/nginx.conf
├── docker-compose.yml
├── .env
└── .gitignore
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login, get JWT tokens |
| POST | `/api/auth/refresh` | Refresh access token |
| GET | `/api/auth/me` | Current user profile |
| GET | `/api/workflows` | List workflows |
| POST | `/api/workflows` | Create workflow |
| GET | `/api/workflows/templates` | Get templates |
| PUT | `/api/workflows/{id}` | Update workflow |
| DELETE | `/api/workflows/{id}` | Delete workflow |
| POST | `/api/executions` | Trigger execution |
| GET | `/api/executions` | List executions |
| GET | `/api/executions/dashboard` | Dashboard metrics |
| GET | `/api/executions/{id}` | Execution detail + logs |
| GET | `/api/agents` | List agents |
| GET | `/api/agents/tools/list` | List available tools |
| WS | `/ws/executions/{id}` | Live execution stream |

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `REDIS_URL` | Redis connection string | Yes |
| `JWT_SECRET_KEY` | JWT signing key | Yes |
| `OPENAI_API_KEY` | OpenAI API key for agents | For agents |
| `TAVILY_API_KEY` | Tavily search API key | Optional |
| `NEWS_API_KEY` | NewsAPI key | Optional |
| `WEATHER_API_KEY` | OpenWeatherMap key | Optional |

## License

MIT
# test change
