# Medplum AI Concierge

A patient-facing healthcare dashboard where patients chat with an AI assistant to visualize and understand their health data. Built with **React**, **CopilotKit**, **LangGraph**, **Google Gemini**, and **Medplum FHIR**.

---

## How it works

The patient signs in, loads their FHIR health records, and chats naturally with an AI assistant. The assistant can dynamically add, update, and remove data widgets on the dashboard — no clicking through menus. It also explains care plans, answers medication questions, and interprets health trends in plain language.

The AI layer uses the [AG-UI Protocol](https://docs.ag-ui.com/introduction) via CopilotKit, which lets the LangGraph backend agent call React UI actions directly. Claude serves as the LLM powering the agent.

---

## Architecture

```
medplum-ai-concierge/
├── apps/
│   ├── web-react/      # React (Vite) frontend — Tailwind CSS + shadcn-style UI
│   ├── api/            # Express server — CopilotKit runtime bridge
│   └── agent/          # LangGraph agent — Claude-powered AI orchestration
├── turbo.json
├── pnpm-workspace.yaml
└── .env
```

Three services run together:

| Service | Port | Purpose |
|---------|------|---------|
| `apps/web-react` | 3000 | React frontend — patient UI |
| `apps/api` | 3001 | CopilotKit runtime — bridges frontend ↔ agent |
| `apps/agent` | 8123 | LangGraph agent — Claude AI + tool execution |

### Tech stack

- **Frontend**: React 18, Vite, React Router v6, Tailwind CSS, CopilotKit React UI
- **AI Agent**: LangGraph, LangChain, Google Gemini (`gemini-1.5-flash`)
- **Runtime Bridge**: Express, CopilotKit Runtime
- **Health Records**: Medplum (FHIR R4)
- **Build**: pnpm workspaces, Turbo

---

## Prerequisites

- Node.js 22.18+ or 24.12+
- pnpm 9.15.0+
- A [Medplum](https://app.medplum.com/register) project
- A [Google Gemini](https://aistudio.google.com/app/apikey) API key (free)
- A [reCAPTCHA](https://www.google.com/recaptcha/admin/create) site key (for patient self-registration)

---

## Medplum setup

### 1. Create a project

Register at [app.medplum.com/register](https://app.medplum.com/register) and note your **Project ID** from the [Project page](https://app.medplum.com/admin/project).

### 2. Create a patient access policy

1. Go to [app.medplum.com/AccessPolicy/new/json](https://app.medplum.com/AccessPolicy/new/json)
2. Paste the contents of [`patient-access-policy.json`](patient-access-policy.json)
3. Click **OK**

### 3. Enable open patient registration

1. Go to the [Project page](https://app.medplum.com/Project) → **Edit** tab
2. Set **Default Patient Access Policy** to the policy you just created
3. Click **Update**

### 4. Configure reCAPTCHA

1. Create a key pair at [google.com/recaptcha/admin/create](https://www.google.com/recaptcha/admin/create)
2. In Medplum → **Project → Sites**, create a site for `localhost` / `127.0.0.1` and enter both keys

---

## Environment variables

Three `.env` files need to be populated — they are already present and gitignored.

**`.env`** (root — consumed by `apps/agent`)
```env
LANGGRAPH_DEPLOYMENT_URL=http://localhost:8123
LANGSMITH_API_KEY=

GOOGLE_API_KEY=your-google-api-key-here
GOOGLE_MODEL=gemini-1.5-flash
```

**`apps/api/.env`**
```env
PORT=3001
GOOGLE_API_KEY=your-google-api-key-here
LANGGRAPH_DEPLOYMENT_URL=http://localhost:8123
LANGSMITH_API_KEY=
CORS_ORIGIN=http://localhost:3000
```

**`apps/web-react/src/.env`**
```env
REACT_APP_MEDPLUM_BASE_URL=https://api.medplum.com/
REACT_APP_MEDPLUM_PROJECT_ID=your-project-id
REACT_APP_MEDPLUM_RECAPTCHA_SITE_KEY=your-recaptcha-site-key
REACT_APP_COPILOT_RUNTIME_URL=http://localhost:3001/api/copilotkit
```

---

## Running locally

```bash
# Install all dependencies
pnpm install

# Start all three services in parallel
pnpm dev
```

Or run each service individually:

```bash
# Terminal 1 — LangGraph agent
cd apps/agent && pnpm dev

# Terminal 2 — CopilotKit API server
cd apps/api && pnpm dev

# Terminal 3 — React frontend
cd apps/web-react && pnpm dev
```

**URLs**

- Frontend: http://localhost:3000
- CopilotKit API: http://localhost:3001
- LangGraph agent: http://localhost:8123
- LangSmith Studio: https://smith.langchain.com/studio?baseUrl=http://localhost:8123

---

## Usage

### Sign up / Sign in

New patients click **Register here** on the sign-in page. Existing patients sign in directly.

### Load sample data

After signing in, click **Load Sample Data**. This generates 12 months of realistic FHIR observations, care plans, medications, and conditions for a diabetes/weight-loss patient journey.

### Chat with the AI

Ask the assistant to show your health data in natural language:

```
My blood pressure over the last 6 months
Show my glucose levels for the past year
Display my cholesterol
Show my kidney function (eGFR)
My glycated hemoglobin trends
All lab widgets, 1 year
```

The assistant adds the matching widget to your dashboard instantly.

### Available widgets

| Widget | What it shows |
|--------|--------------|
| Vitals chart | Blood pressure, heart rate, weight, BMI, waist circumference, temperature |
| Lab results | Glucose, HbA1c, cholesterol (LDL + Total), HDL, triglycerides, eGFR, fasting insulin |
| FHIR search table | Any FHIR resource type with filters, sorting, and pagination |

All widgets can be updated (e.g. change date range) or removed by asking the assistant, or removed manually via the × button.

### Interpret Data

Click **Interpret Data** to ask the AI to summarize all visible widgets in the context of your active care plans — useful before a doctor appointment.

### Care Plans

The Care Plans page shows active care plans with their activities, timeline, and progress notes. The AI assistant can answer questions about them from any page.

### Medications

The Medications page lists current and historical medications. The assistant can explain dosage, purpose, and correlations with care plans.

---

## Project structure

```
apps/
├── agent/
│   └── src/
│       ├── agent.ts        # LangGraph graph — Claude model, tool routing, memory
│       └── index.ts        # Graph export
├── api/
│   └── src/
│       └── index.ts        # Express + CopilotKit runtime endpoint
└── web-react/
    └── src/
        ├── components/
        │   ├── ui/             # Button, Badge, Card, Dialog primitives
        │   ├── widgets/        # VitalsWidget, LabResultsWidget, FHIRSearchWidget
        │   ├── Dashboard.tsx
        │   ├── CarePlansPage.tsx
        │   ├── MedicationsPage.tsx
        │   └── AuthenticatedLayout.tsx
        ├── context/            # DashboardProvider — widget state
        ├── hooks/
        │   └── useCopilotWidgets.tsx  # All CopilotKit actions
        ├── constants/          # LOINC codes
        ├── fixtures/           # Sample FHIR JSON data
        └── utils/              # Data generator, sample data loader
```

---

## Extending the project

### Add a new widget

1. Add the type to `apps/web-react/src/types/widgets.ts`
2. Register the CopilotKit action in `apps/web-react/src/hooks/useCopilotWidgets.tsx`
3. Build the component in `apps/web-react/src/components/widgets/`
4. Add the render case in `apps/web-react/src/components/Dashboard.tsx`

### Add backend agent tools

Add entries to the `tools` array in `apps/agent/src/agent.ts`. The agent automatically receives all registered frontend tools via CopilotKit on top of any backend tools you add.

### Change the Gemini model

Set `GOOGLE_MODEL` in `.env`. Available models: `gemini-1.5-flash` (free, fast), `gemini-1.5-pro` (more capable), `gemini-2.0-flash`.

---

## Commands

```bash
pnpm dev          # Start all services
pnpm build        # Build all packages
pnpm lint         # Lint all packages
pnpm lint:fix     # Lint and auto-fix
pnpm test         # Run tests (web-react)
```

---

## License

Apache 2.0 — see [LICENSE.txt](LICENSE.txt)

---

## Resources

- [Medplum docs](https://www.medplum.com/docs/)
- [CopilotKit docs](https://docs.copilotkit.ai/)
- [LangGraph docs](https://langchain-ai.github.io/langgraphjs/)
- [Google AI Studio](https://aistudio.google.com/) — get your free API key here
- [AG-UI Protocol](https://docs.ag-ui.com/introduction)
