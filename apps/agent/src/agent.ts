/**
 * Medplum AI Concierge LangGraph Agent
 *
 * This agent provides healthcare dashboard assistance with widget management
 * and FHIR data interpretation capabilities.
 */

import { Annotation } from "@langchain/langgraph";
import { StateGraph, START, MemorySaver } from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";
import {
  CopilotKitStateAnnotation,
  convertActionsToDynamicStructuredTools,
} from "@copilotkit/sdk-js/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { SystemMessage, AIMessage } from "@langchain/core/messages";
import type { RunnableConfig } from "@langchain/core/runnables";

// Define agent state including CopilotKit state for frontend tools
const AgentStateAnnotation = Annotation.Root({
  ...CopilotKitStateAnnotation.spec,
  // Additional state properties can be added here if needed in the future
});

export type AgentState = typeof AgentStateAnnotation.State;

// Backend tools (currently empty, but can be extended)
// Future: Add FHIR API tools, data analysis tools, etc.
const tools: any[] = [];

/**
 * Build the system prompt for the agent.
 *
 * Since all pages share the same chat thread, the agent has a single unified
 * prompt that covers every capability. The current page context from the
 * application state tells the agent where the user is right now, so it can
 * tailor its responses accordingly.
 */
function getSystemInstructions(): string {
  const currentTime = new Date().toISOString();

  return `You are a healthcare dashboard AI assistant. Current time: ${currentTime}

AVAILABLE TOOLS (use ONLY these exact names):
- show_vitals_chart — vitals (blood_pressure, heart_rate, weight, bmi, waist, temperature)
- show_lab_results — labs (glucose, hba1c, cholesterol, hdl, triglycerides, egfr, fasting_insulin)
- render_fhir_data_table — any FHIR resource as a table
- update_vitals_chart — change params of existing vitals widget
- update_lab_results — change params of existing lab widget
- update_fhir_search — change params of existing FHIR table
- remove_widget — remove a widget by ID

NEVER invent tool names. Always use labType/vitalType params to specify what to show.
NEVER invent widget IDs. Always get the real widget ID from the Application State before calling update_* or remove_widget.

RULES:
- Be concise. Use plain language, no medical jargon.
- Read-only — never modify medical records.
- Widget tools only work on the Dashboard page.
- Check Application State for current page and loaded data.`;
}

/**
 * Chat node - handles the conversation and tool selection
 */
async function chat_node(state: AgentState, config: RunnableConfig) {
  const model = new ChatOpenAI({
    model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
    apiKey: process.env.GROQ_API_KEY,
    configuration: { baseURL: "https://api.groq.com/openai/v1" },
    modelKwargs: { parallel_tool_calls: false },
  });

  // Bind both frontend tools (from CopilotKit) and backend tools
  const modelWithTools = model.bindTools([
    ...convertActionsToDynamicStructuredTools(state.copilotkit?.actions ?? []),
    ...tools,
  ]);

  // Extract readable data from CopilotKit state
  const readableData = state.copilotkit?.context || [];
  // Compact JSON (no indentation) to minimize token usage
  const MAX_CONTEXT_CHARS = 6000;
  let rawContext = readableData.length > 0
    ? readableData.map((item: any) => `[${item.description}]: ${JSON.stringify(item.value)}`).join("\n")
    : "";
  if (rawContext.length > MAX_CONTEXT_CHARS) {
    rawContext = rawContext.slice(0, MAX_CONTEXT_CHARS) + "\n...(truncated)";
  }
  const readableContext = rawContext ? `\n\n## App State\n${rawContext}` : "";

  // System message with unified healthcare assistant instructions
  const systemMessage = new SystemMessage({
    content: `${getSystemInstructions()}\n\n${readableContext}`,
  });

  // Invoke the model with system message and conversation history
  const response = await modelWithTools.invoke(
    [systemMessage, ...state.messages],
    config,
  );

  return { messages: response };
}

/**
 * Determine whether to continue to tool node or end the conversation
 */
function shouldContinue({ messages, copilotkit }: AgentState): string {
  const lastMessage = messages[messages.length - 1] as AIMessage;

  // Check if the last message contains tool calls
  if (lastMessage.tool_calls?.length) {
    const actions = copilotkit?.actions;
    const toolCallName = lastMessage.tool_calls[0].name;

    // Only route to tool node if it's NOT a frontend tool
    // Frontend tools are handled by CopilotKit automatically
    if (!actions || actions.every((action) => action.name !== toolCallName)) {
      return "tool_node";
    }
  }

  // End the conversation and return response to user
  return "__end__";
}

/**
 * Build and compile the agent graph
 */
const workflow = new StateGraph(AgentStateAnnotation)
  .addNode("chat_node", chat_node)
  .addNode("tool_node", new ToolNode(tools))
  .addEdge(START, "chat_node")
  .addEdge("tool_node", "chat_node")
  .addConditionalEdges("chat_node", shouldContinue as any);

// Compile with memory saver for conversation persistence
const memory = new MemorySaver();

export const graph = workflow.compile({
  checkpointer: memory,
});
