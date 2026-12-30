#!/usr/bin/env node
// Pharase Crew's MCP stdio server. Based on Co-Agent's server. stdout belongs to the protocol: nothing else may print there.
import { createInterface } from "node:readline"
import { report, status, statusAll } from "./limits.mjs"
import { WORKERS } from "./shared.mjs"
import { job, stopAll } from "./workers.mjs"

const VERSION = "3.0.0"

const TOOLS = [
  {
    name: "crew_list_workers",
    description: "Lists the six workers (codex, copilot, antigravity, codegpt, claude-b, ollama): which are installed, signed in, switched off, and how much quota each has left, with what read and edit mean for each one. Starts no worker and uses no quota. Call it before you hand out work.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { title: "List workers", readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  },
  {
    name: "crew_run",
    description: "Gives one job to one worker on this computer and waits for its reply. The worker is another company's coding agent signed in with the user's own account, so the task and the files it reads go to that company (ollama stays on this computer). access \"read\" (default) uses the worker's own read-only mode. access \"edit\" lets it change files in the open project only; it is refused for codegpt, which cannot be kept to the project. Workers never push, publish, deploy or delete. The project is the folder Claude Code is open in; files outside it are refused. Ask the user before calling it.",
    inputSchema: {
      type: "object",
      required: ["worker", "task"],
      additionalProperties: false,
      properties: {
        worker: { type: "string", enum: WORKERS, description: "codex, copilot, antigravity, codegpt (read only), claude-b (a second Claude account), or ollama (a local model)." },
        task: { type: "string", description: "The complete brief in plain English. The worker cannot see this conversation. It is passed as text, never run as a command." },
        files: { type: "array", items: { type: "string" }, maxItems: 50, description: "Paths inside the open project that the job is about. Paths outside it, inside .git, or that look like key or password files are refused." },
        access: { type: "string", enum: ["read", "edit"], default: "read", description: "read = findings and proposals only; edit = may change files in the open project." },
        timeout_minutes: { type: "number", minimum: 1, maximum: 720, description: "Default 30 (claude-b 120). When it is reached, the worker and every program it started are stopped." },
      },
    },
    annotations: { title: "Run a worker", readOnlyHint: false, destructiveHint: false, openWorldHint: true },
  },
]

const send = (msg) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...msg }) + "\n")
const running = new Map()

async function call(id, { name, arguments: a = {} } = {}) {
  if (name === "crew_list_workers") return { content: [{ type: "text", text: report(await statusAll()) }] }
  if (name !== "crew_run") throw new Error(`unknown tool ${name}`)
  const abort = new AbortController()
  running.set(id, abort)
  try {
    const { code, text } = await job(a.worker, { task: a.task, files: a.files ?? [], access: a.access ?? "read", timeout: a.timeout_minutes, signal: abort.signal, quota: status })
    return { content: [{ type: "text", text }], isError: code !== 0 }
  } finally { running.delete(id) }
}

createInterface({ input: process.stdin }).on("line", async (line) => {
  let req
  try { req = JSON.parse(line) } catch { return }
  const { id, method, params } = req
  if (method === "notifications/cancelled") return running.get(params?.requestId)?.abort()
  if (id === undefined) return
  if (method === "initialize") return send({ id, result: { protocolVersion: params?.protocolVersion ?? "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "pharase-crew", version: VERSION } } })
  if (method === "ping") return send({ id, result: {} })
  if (method === "tools/list") return send({ id, result: { tools: TOOLS } })
  if (method !== "tools/call") return send({ id, error: { code: -32601, message: `method not found: ${method}` } })
  try { send({ id, result: await call(id, params) }) }
  catch (e) { send({ id, result: { content: [{ type: "text", text: `pharase-crew: ${e.message}` }], isError: true } }) }
}).on("close", () => { stopAll(); process.exit(0) }) // the client is gone: do not leave workers running
