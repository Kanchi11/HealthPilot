/**
 * CopilotKit Runtime API Server
 *
 * Bridges the React frontend with the LangGraph agent backend.
 * Uses raw Node.js HTTP so copilotRuntimeNodeHttpEndpoint gets the exact
 * IncomingMessage / ServerResponse objects it expects (no Express middleware
 * consuming the body or blocking streaming).
 */

import http from 'http';
import {
  CopilotRuntime,
  ExperimentalEmptyAdapter,
  copilotRuntimeNodeHttpEndpoint,
} from '@copilotkit/runtime';
import { LangGraphAgent } from '@copilotkit/runtime/langgraph';

const PORT = Number(process.env.PORT) || 3001;
const deploymentUrl = process.env.LANGGRAPH_DEPLOYMENT_URL || 'http://localhost:8123';
const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:3000';

const serviceAdapter = new ExperimentalEmptyAdapter();
const runtime = new CopilotRuntime({
  agents: {
    medplumAgent: new LangGraphAgent({
      deploymentUrl,
      graphId: 'medplumAgent',
      langsmithApiKey: process.env.LANGSMITH_API_KEY || '',
    }),
  },
});

const copilotHandler = copilotRuntimeNodeHttpEndpoint({
  endpoint: '/api/copilotkit',
  runtime,
  serviceAdapter,
});

const server = http.createServer(async (req, res) => {
  // CORS headers for every response
  res.setHeader('Access-Control-Allow-Origin', corsOrigin);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, baggage, sentry-trace');
  res.setHeader('Access-Control-Allow-Credentials', 'true');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', deploymentUrl }));
    return;
  }

  if (req.url?.startsWith('/api/copilotkit')) {
    try {
      await copilotHandler(req, res);
    } catch (err) {
      console.error('CopilotKit handler error:', err);
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Internal server error' }));
      }
    }
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, () => {
  console.log(`✅ CopilotKit API server running at http://localhost:${PORT}`);
  console.log(`   LangGraph agent: ${deploymentUrl}`);
});
