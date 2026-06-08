#!/bin/bash
# HealthPilot — Git commit setup script
# Run once from the HealthPilot folder: bash git-setup.sh

set -e

cd "$(dirname "$0")"

echo "🔧 Setting up git repo..."

# Remove stale lock if present
rm -f .git/index.lock

# Config
git config user.name "Sweekar"
git config user.email "sweekarvb@gmail.com"
git branch -M main

echo ""
echo "📦 Commit 1/7 — Project scaffold..."
git add .gitignore README.md AGENTS.md LICENSE.txt package.json \
        pnpm-workspace.yaml pnpm-lock.yaml patient-access-policy.json
[ -f turbo.json ] && git add turbo.json
git commit -m "chore: initialise monorepo scaffold

- pnpm workspaces with turbo orchestration
- three apps: web-react (3000), api (3001), agent (8123)
- node engine pinned to >=22.18"

echo ""
echo "🧠 Commit 2/7 — AI agent..."
git add apps/agent/
git commit -m "feat(agent): add LangGraph AI agent with Groq LLM

- LangGraph state machine: chat_node → shouldContinue → tool_node loop
- ChatOpenAI pointed at Groq OpenAI-compatible endpoint (gpt-oss-120b)
- CopilotKitStateAnnotation bridges frontend tools into agent state
- MemorySaver for in-process conversation persistence per threadId
- System prompt with explicit tool list to prevent hallucination
- 6000 char context limit to stay within Groq TPM quota
- parallel_tool_calls disabled to avoid malformed tool call names"

echo ""
echo "🔌 Commit 3/7 — API bridge..."
git add apps/api/
git commit -m "feat(api): add CopilotKit runtime bridge over raw Node.js HTTP

- CopilotRuntime routes AG-UI protocol messages to LangGraph agent
- raw http.createServer instead of Express — required so CopilotKit
  receives an unmodified IncomingMessage stream for SSE streaming
- manual CORS headers scoped to localhost:3000"

echo ""
echo "🌐 Commit 4/7 — React frontend..."
git add apps/web-react/
git commit -m "feat(web): add React patient dashboard with AI chat sidebar

- CopilotChat sidebar persistent across all routes via AuthenticatedLayout
- DashboardProvider manages widget array in React context
- useCopilotWidgets registers 7 frontend tools (show/update/remove widgets)
- useCopilotReadable streams widget state + current page to AI on every turn
- VitalsWidget + LabResultsWidget: FHIR Observation search → Chart.js line chart
- FHIRSearchWidget: Medplum SearchControl for any FHIR resource type
- LOINC code mappings for all vitals and lab types in loincConstants.ts
- Sample data generator: 12 months of realistic observations via FHIR batch
- ClearPatientDataButton: hard-delete all FHIR resources for the patient
- Dark-theme CSS overrides scoped to .copilotkit-chat class"

echo ""
echo "🧹 Commit 5/7 — Remove dead Express/cors deps..."
git add apps/api/package.json
git commit -m "chore(api): remove unused express and cors dependencies

API server was rewritten to raw Node.js HTTP. express, cors,
@types/express and @types/cors are no longer imported anywhere
and can be removed from the dependency tree."

echo ""
echo "🧹 Commit 6/7 — Remove debug console.logs..."
git add apps/web-react/src/components/SignInPage.tsx
git commit -m "fix(auth): remove debug console.logs from registration flow

Four console.log statements were logging sensitive data to the
browser console: HTTP response bodies, login IDs, and auth codes.
Removed before any public exposure."

echo ""
echo "🧹 Commit 7/7 — Remove misleading env check + fix app name..."
git add apps/api/src/index.ts \
        apps/web-react/src/components/Header.tsx
git commit -m "fix: remove misleading GROQ_API_KEY check and correct app name

- api/index.ts: removed GROQ_API_KEY env warning — the API server
  does not use this key, only the agent does; warning was a false alarm
- Header.tsx: corrected app name from 'HealthPlot AI' to 'HealthPilot'
  to match the name used everywhere else in the project"

echo ""
echo "✅ All 7 commits done!"
echo ""
git log --oneline
echo ""
echo "👉 To push to GitHub:"
echo "   git remote add origin https://github.com/sweekarvb/HealthPilot.git"
echo "   git push -u origin main"
