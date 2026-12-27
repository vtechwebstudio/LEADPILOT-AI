import dotenv from "dotenv";
import express from "express";
import type { WebSocketLikeConstructor } from "@supabase/realtime-js";
import { createClient } from "@supabase/supabase-js";
import WebSocket from "ws";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const serverDirectory = dirname(fileURLToPath(import.meta.url));
const projectRoot = existsSync(resolve(serverDirectory, "package.json"))
  ? serverDirectory
  : resolve(serverDirectory, "..");
const projectEnvPath = resolve(projectRoot, ".env");
if (existsSync(projectEnvPath)) {
  const keyAssignments = readFileSync(projectEnvPath, "utf8")
    .split(/\r?\n/)
    .filter((line) => /^\s*(?:export\s+)?GEMINI_API_KEY\s*=/.test(line));
  if (keyAssignments.length > 1) {
    console.warn("Multiple GEMINI_API_KEY assignments found; dotenv uses the last one. Remove duplicates.");
  }
}
dotenv.config({ path: projectEnvPath });

const app = express();
const port = Number(process.env.PORT ?? 3001);
app.use(express.json({ limit: "1mb" }));

type ChatMessage = { role: "user" | "assistant"; content: string };

// ws implements Supabase's WebSocket API; its Node-specific event types differ from the browser-shaped interface.
const nodeWebSocketTransport = WebSocket as unknown as WebSocketLikeConstructor;

function getGeminiModel() {
  return process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
}

function getSafeErrorDetails(error: unknown) {
  const name = error instanceof Error ? error.name : "UnknownError";
  let message = error instanceof Error ? error.message : "Unexpected non-error value";
  let stack = error instanceof Error
    ? error.stack?.split(/\r?\n/).slice(1).join("\n") ?? ""
    : "";
  const secrets = [
    process.env.GEMINI_API_KEY,
    process.env.SUPABASE_PUBLISHABLE_KEY,
    process.env.SUPABASE_ANON_KEY,
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    process.env.VITE_SUPABASE_ANON_KEY,
  ].filter((secret): secret is string => Boolean(secret?.trim()));
  for (const secret of secrets) {
    message = message.replaceAll(secret, "[redacted]");
    stack = stack.replaceAll(secret, "[redacted]");
  }
  message = message.replace(/Bearer\s+\S+/gi, "Bearer [redacted]");
  stack = stack.replace(/Bearer\s+\S+/gi, "Bearer [redacted]");
  return { name, message: message.slice(0, 500), stack: stack.slice(0, 5000) };
}

function logSafeError(event: string, error: unknown) {
  const details = getSafeErrorDetails(error);
  console.error(`${event}: ${details.name}: ${details.message}\n${details.stack}`);
}

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.trim();
  const key = (
    process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY
  )?.trim();
  return { url, key };
}

function getSupabaseAuthClient(token: string) {
  const { url, key } = getSupabaseConfig();
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
    realtime: { transport: nodeWebSocketTransport },
  });
}

async function authenticatedUser(req: express.Request, res: express.Response) {
  const { url, key } = getSupabaseConfig();
  if (!url || !key) {
    res.status(503).json({ error: "Connect Supabase to use the AI assistant." });
    return false;
  }
  const authorization = req.header("authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) {
    res.status(401).json({ error: "Please sign in to use the AI assistant." });
    return false;
  }
  try {
    const client = getSupabaseAuthClient(token);
    if (!client) {
      res.status(503).json({ error: "Connect Supabase to use the AI assistant." });
      return false;
    }
    const { data, error } = await client.auth.getUser(token);
    if (error || !data.user) {
      res.status(401).json({ error: "Your session has expired. Please sign in again." });
      return false;
    }
    return true;
  } catch (error) {
    logSafeError("Supabase session verification failed", error);
    res.status(503).json({ error: "Unable to verify your session. Please try again." });
    return false;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPriority(value: unknown): value is "High" | "Medium" | "Low" {
  return value === "High" || value === "Medium" || value === "Low";
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function getGeminiKey(res: express.Response) {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    res.status(503).json({ error: "Add GEMINI_API_KEY to the server environment to enable AI." });
    return null;
  }
  return key;
}

async function generateGemini(
  key: string,
  prompt: string,
  options: { json?: boolean } = {},
) {
  const model = getGeminiModel();
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: options.json ? { responseMimeType: "application/json" } : undefined,
      }),
    },
  );
  const payload: unknown = await response.json();
  if (!response.ok) {
    const message = typeof payload === "object" && payload !== null && "error" in payload
      ? String((payload.error as { message?: unknown }).message ?? "The AI provider returned an error.")
      : "The AI provider returned an error.";
    const safeMessage = message.replaceAll(key, "[redacted]");
    if (/api key not valid|invalid api key|api_key_invalid/i.test(safeMessage)) {
      throw new Error("Gemini rejected GEMINI_API_KEY. Set a valid Google AI Studio API key in the server environment and restart the server.");
    }
    if (response.status === 404 || /model.+not found|not supported/i.test(safeMessage)) {
      throw new Error(`Gemini model "${model}" is unavailable for generateContent. Set GEMINI_MODEL to an available text-generation model.`);
    }
    throw new Error(`Gemini API returned HTTP ${response.status}: ${safeMessage}`);
  }
  if (
    typeof payload !== "object" || payload === null || !("candidates" in payload) ||
    !Array.isArray(payload.candidates)
  ) {
    throw new Error("The AI provider returned an unexpected response.");
  }
  const first = payload.candidates[0] as { content?: { parts?: { text?: string }[] } } | undefined;
  const text = first?.content?.parts?.map((part) => part.text ?? "").join("").trim();
  if (!text) throw new Error("The AI did not return a response. Please try again.");
  return text;
}

app.get("/api/health", (_req, res) => {
  const { url, key } = getSupabaseConfig();
  res.json({
    supabaseConfigured: Boolean(url && key),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
  });
});

app.post("/api/assistant", async (req, res) => {
  if (!(await authenticatedUser(req, res))) return;
  const key = getGeminiKey(res);
  if (!key) return;
  const messages = req.body?.messages as unknown;
  const business = req.body?.business as unknown;
  if (
    !Array.isArray(messages) || messages.length < 1 || messages.length > 30 ||
    !messages.every((message): message is ChatMessage =>
      typeof message?.content === "string" &&
      message.content.length > 0 && message.content.length <= 4000 &&
      (message.role === "user" || message.role === "assistant"))
  ) {
    res.status(400).json({ error: "Send a conversation with 1–30 valid messages." });
    return;
  }
  const businessText = typeof business === "string" ? business.slice(0, 1000) : "";
  const transcript = messages.map((message) =>
    `${message.role === "user" ? "Customer" : "Assistant"}: ${message.content}`,
  ).join("\n");
  try {
    const reply = await generateGemini(
      key,
      `You are a helpful, professional customer-support assistant for a small business. ` +
      `Answer accurately based on the provided business context. Never invent policies, prices, ` +
      `or services. If information is missing, say so and ask a useful follow-up. Be warm, clear, ` +
      `and concise. Business context: ${businessText || "Not provided."}\n\nConversation:\n${transcript}\n\nAssistant:`,
    );
    res.json({ reply });
  } catch (error) {
    logSafeError("Gemini assistant request failed", error);
    res.status(502).json({
      error: getSafeErrorDetails(error).message,
    });
  }
});

app.post("/api/qualify", async (req, res) => {
  if (!(await authenticatedUser(req, res))) return;
  const key = getGeminiKey(res);
  if (!key) return;
  const enquiry = req.body?.enquiry;
  if (typeof enquiry !== "string" || enquiry.trim().length < 10 || enquiry.length > 8000) {
    res.status(400).json({ error: "Enter an enquiry between 10 and 8,000 characters." });
    return;
  }
  try {
    const raw = await generateGemini(
      key,
      `Analyze this customer enquiry for lead qualification. Return only JSON with keys ` +
      `"requirements", "service", "budget", "purchaseIntent", "priority", and "summary". ` +
      `Use null for information not stated. requirements should be a concise string, ` +
      `service and budget should be strings or null, purchaseIntent must be "High", "Medium", ` +
      `"Low", or null, priority must be "High", "Medium", or "Low", and summary a short string. ` +
      `Do not infer customer facts. Enquiry:\n${enquiry.trim()}`,
      { json: true },
    );
    const result: unknown = JSON.parse(raw);
    if (
      !isRecord(result) || !isNullableString(result.requirements) ||
      !isNullableString(result.service) || !isNullableString(result.budget) ||
      !isNullableString(result.purchaseIntent) ||
      (result.purchaseIntent !== null && !isPriority(result.purchaseIntent)) ||
      !isPriority(result.priority) || typeof result.summary !== "string"
    ) {
      throw new Error("The AI returned lead details in an unexpected format.");
    }
    res.json({
      qualification: {
        requirements: result.requirements,
        service: result.service,
        budget: result.budget,
        purchaseIntent: result.purchaseIntent,
        priority: result.priority,
        summary: result.summary,
      },
    });
  } catch (error) {
    logSafeError("Gemini lead qualification failed", error);
    res.status(502).json({
      error: getSafeErrorDetails(error).message,
    });
  }
});

app.post("/api/summarize", async (req, res) => {
  if (!(await authenticatedUser(req, res))) return;
  const key = getGeminiKey(res);
  if (!key) return;
  const messages = req.body?.messages as unknown;
  if (
    !Array.isArray(messages) || messages.length < 1 || messages.length > 100 ||
    !messages.every((message) =>
    (message?.role === "user" || message?.role === "assistant") &&
    typeof message?.content === "string" &&
    message.content.length > 0 && message.content.length <= 8000)
  ) {
    res.status(400).json({ error: "Select a conversation with valid messages to summarize." });
    return;
  }
  try {
    const transcript = messages.map((message) =>
      `${message.role === "user" ? "Customer" : "Assistant"}: ${message.content}`,
    ).join("\n");
    const summary = await generateGemini(
      key,
      `Summarize this customer conversation in 2–3 short sentences. State the customer's ` +
      `explicit needs, any stated budget or timeline, and a suggested next step only if supported ` +
      `by the conversation. Do not invent missing information.\n\n${transcript}`,
    );
    res.json({ summary });
  } catch (error) {
    logSafeError("Gemini conversation summary failed", error);
    res.status(502).json({
      error: getSafeErrorDetails(error).message,
    });
  }
});

const apiErrorHandler: express.ErrorRequestHandler = (error, req, res, next) => {
  if (!req.path.startsWith("/api/")) {
    next(error);
    return;
  }
  const errorStatus = isRecord(error) && typeof error.status === "number" ? error.status : 500;
  const type = isRecord(error) && typeof error.type === "string" ? error.type : "";
  if (type === "entity.parse.failed") {
    res.status(400).json({ error: "Request body must be valid JSON." });
    return;
  }
  if (errorStatus === 413 || type === "entity.too.large") {
    res.status(413).json({ error: "Request body is too large." });
    return;
  }
  const details = getSafeErrorDetails(error);
  console.error(JSON.stringify({
    event: "api_request_failed",
    method: req.method,
    path: req.path,
    status: 500,
    errorStatus,
    errorName: details.name,
    errorMessage: details.message,
    errorStack: details.stack,
  }));
  res.status(500).json({
    error: `The server could not process this request (HTTP 500). Check the backend logs for ${req.method} ${req.path}.`,
  });
};

app.use(apiErrorHandler);

if (process.env.NODE_ENV !== "production") {
  const { createServer: createViteServer } = await import("vite");
  const vite = await createViteServer({
    configFile: resolve(projectRoot, "vite.config.ts"),
    root: projectRoot,
    envDir: projectRoot,
    server: { middlewareMode: true },
    appType: "spa",
  });
  app.use(vite.middlewares);
} else {
  const distDirectory = resolve(projectRoot, "dist");
  app.use(express.static(distDirectory));
  app.use((_req, res) => res.sendFile("index.html", { root: distDirectory }));
}

app.listen(port, () => {
  console.log(
    `Gemini configuration: API key ${process.env.GEMINI_API_KEY?.trim() ? "present" : "missing"}; model ${getGeminiModel()}.`,
  );
  console.log(`LeadPilot AI is ready at http://localhost:${port}`);
});
