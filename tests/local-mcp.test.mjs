import test from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs"
import http from "node:http"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const root = realpathSync(mkdtempSync(join(tmpdir(), "crew-local-")))
const project = join(root, "project")
mkdirSync(project)
writeFileSync(join(project, "notes.txt"), "line one\nline two\n")

/** A fake Ollama that answers with the tool calls in `script`, one per chat request, then with text. */
function fakeOllama(script) {
  let step = 0
  const server = http.createServer((req, res) => {
    let body = ""
    req.on("data", (d) => (body += d)).on("end", () => {
      res.setHeader("content-type", "application/json")
      if (req.url === "/api/tags") return res.end(JSON.stringify({ models: [{ name: "fake:latest" }] }))
      if (req.url === "/api/show") return res.end(JSON.stringify({ capabilities: ["tools"] }))
      const next = script[step++]
      const tools = JSON.parse(body).tools.map((t) => t.function.name)
      res.end(JSON.stringify({ message: next ? { role: "assistant", content: "", tool_calls: [{ function: next }] } : { role: "assistant", content: `done; tools offered: ${tools.join(",")}` } }))
    })
  })
  return new Promise((done) => server.listen(0, "127.0.0.1", () => done({ server, url: `http://127.0.0.1:${server.address().port}` })))
}

const { runOllama } = await import("../scripts/local.mjs")

test("ollama read job reads in the project and is offered no write or command tool", async () => {
  const { server, url } = await fakeOllama([{ name: "read_file", arguments: { path: "notes.txt" } }, { name: "write_file", arguments: { path: "x.txt", content: "no" } }])
  process.env.OLLAMA_URL = url
  try {
    const r = await runOllama({ prompt: "summarise notes.txt", cwd: project, mode: "read", minutes: 1 })
    assert.equal(r.code, 0)
    assert.match(r.out, /tools offered: read_file$/m)
    assert.match(r.out, /read_file notes\.txt -> line one/)
    assert.match(r.out, /write_file x\.txt -> ERROR: there is no tool write_file/)
    assert.equal(existsSync(join(project, "x.txt")), false)
  } finally { server.close() }
})

test("ollama edit job writes in the project only, and never runs a command", async () => {
  const { server, url } = await fakeOllama([
    { name: "write_file", arguments: { path: "out.txt", content: "hello" } },
    { name: "write_file", arguments: { path: "../escape.txt", content: "no" } },
    { name: "run_command", arguments: { command: "echo pwned > pwned.txt" } },
  ])
  process.env.OLLAMA_URL = url
  try {
    const r = await runOllama({ prompt: "write out.txt", cwd: project, mode: "edit", minutes: 1 })
    assert.equal(readFileSync(join(project, "out.txt"), "utf8"), "hello")
    assert.match(r.out, /escape\.txt -> refused: .* outside the project/)
    assert.match(r.out, /run_command .* ERROR: there is no tool run_command/)
    assert.match(r.out, /tools offered: read_file,write_file$/m)
    assert.equal(existsSync(join(root, "escape.txt")), false)
    assert.equal(existsSync(join(project, "pwned.txt")), false)
  } finally { server.close() }
})

test("ollama not running: said plainly, never started", async () => {
  process.env.OLLAMA_URL = "http://127.0.0.1:9"
  const r = await runOllama({ prompt: "x", cwd: project, mode: "read", minutes: 1 })
  assert.equal(r.code, 1)
  assert.equal(r.state, "not running")
  assert.match(r.err, /Ollama is not running.*never starts it/)
})

// ---------- the MCP server over stdio ----------

function server(env) {
  const p = spawn(process.execPath, [fileURLToPath(new URL("../scripts/mcp.mjs", import.meta.url))], { env: { ...process.env, ...env }, stdio: ["pipe", "pipe", "inherit"] })
  let buf = ""
  const waiting = new Map()
  p.stdout.setEncoding("utf8").on("data", (d) => {
    buf += d
    let i
    while ((i = buf.indexOf("\n")) >= 0) { const msg = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1); waiting.get(msg.id)?.(msg); waiting.delete(msg.id) }
  })
  let n = 0
  const ask = (method, params) => new Promise((done) => { const id = ++n; waiting.set(id, done); p.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n") })
  return { ask, close: () => p.stdin.end() }
}

test("MCP server: lists exactly two tools and runs a fake worker", async () => {
  const s = server({ PHARASE_CREW_PROJECT: project, PHARASE_CREW_HOME: join(root, "data"), PHARASE_CREW_CODEX_BIN: fileURLToPath(new URL("./fake-worker.mjs", import.meta.url)), FAKE_MODE: "echo", PHARASE_CREW_USE_COPILOT: "false", CODEX_HOME: join(root, "none"), OLLAMA_URL: "http://127.0.0.1:9", PATH: "" })
  try {
    const init = await s.ask("initialize", { protocolVersion: "2025-06-18" })
    assert.equal(init.result.serverInfo.version, "3.0.0")
    const { result: { tools } } = await s.ask("tools/list", {})
    assert.deepEqual(tools.map((t) => t.name), ["crew_list_workers", "crew_run"])
    assert.deepEqual(tools[1].inputSchema.properties.access.enum, ["read", "edit"])
    const list = await s.ask("tools/call", { name: "crew_list_workers", arguments: {} })
    assert.match(list.result.content[0].text, /copilot\s+off/)
    assert.match(list.result.content[0].text, /ollama\s+missing/)
    const run = await s.ask("tools/call", { name: "crew_run", arguments: { worker: "codex", task: "say hi", files: ["notes.txt"] } })
    assert.equal(run.result.isError, false, run.result.content[0].text)
    assert.match(run.result.content[0].text, /\[codex, done, exit 0, .*read: Codex's read-only sandbox\]/)
    const off = await s.ask("tools/call", { name: "crew_run", arguments: { worker: "copilot", task: "x" } })
    assert.equal(off.result.isError, true)
    assert.match(off.result.content[0].text, /switched off/)
    const out = await s.ask("tools/call", { name: "crew_run", arguments: { worker: "codex", task: "x", files: ["/etc/passwd"] } })
    assert.match(out.result.content[0].text, /outside the project/)
  } finally { s.close() }
})
