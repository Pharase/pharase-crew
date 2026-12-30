// Who is installed, signed in, and how much quota each worker has left. Based on Co-Agent's limits. Nothing here spends quota.
import { spawn } from "node:child_process"
import { appendFileSync, closeSync, existsSync, fstatSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { localModel } from "./local.mjs"
import { HOME, WORKERS, dataFolder, turnedOff } from "./shared.mjs"
import { ACCESS, claudeBDir, find } from "./workers.mjs"

const DAY = 86_400_000
const LOW = 75

/** Runs a program without a shell; resolves to its output, rejects on failure. */
function output(cmd, args, env = {}, timeout = 20_000) {
  return new Promise((done, fail) => {
    const p = spawn(cmd, args, { env: { ...process.env, ...env }, windowsHide: true, timeout, shell: false })
    let out = "", err = ""
    p.stdout.setEncoding("utf8").on("data", (d) => (out += d))
    p.stderr.setEncoding("utf8").on("data", (d) => (err += d))
    p.on("error", fail)
    p.stdin.on("error", () => {})
    p.stdin.end()
    p.on("close", (code) => (code === 0 ? done(out) : fail(new Error((err || out).trim().slice(-300) || `exit ${code}`))))
  })
}

/** Turns quota windows { name, used 0-100, resets } into one state: the fullest window decides. A window past its reset is empty again. */
export function verdict(windows, now = Date.now()) {
  const live = windows.map((w) => (w.resets && Date.parse(w.resets) <= now ? { ...w, used: 0, resets: null } : w))
  if (!live.length) return { state: "unknown", used: null, windows: [] }
  const used = Math.max(...live.map((w) => w.used))
  const resets = live.filter((w) => w.used >= 100 && w.resets).map((w) => w.resets).sort().at(-1) ?? null
  return { state: used >= 100 ? "out" : used >= LOW ? "low" : "ok", used, windows: live, resets }
}

// ---------- the second Claude account ----------

const claudeFile = () => join(dataFolder(), "claude-b-limits.json")
export function saveClaudeLimits(info) {
  const windows = Object.entries(info?.unifiedWindows ?? {}).map(([name, w]) => ({ name, used: Math.round(w.utilization * 1000) / 10, resets: new Date(w.resetsAt * 1000).toISOString() }))
  if (!windows.length) return
  mkdirSync(dataFolder(), { recursive: true })
  writeFileSync(claudeFile(), JSON.stringify({ savedAt: Date.now(), windows }))
}
function claudeBLimits() {
  try { return JSON.parse(readFileSync(claudeFile(), "utf8")) } catch { return { windows: [], note: "known after its first job" } }
}
async function claudeBSignedIn(bin) {
  try {
    const d = JSON.parse(await output(bin.cmd, [...bin.pre, "auth", "status"], { ...bin.env, CLAUDE_CONFIG_DIR: claudeBDir() }))
    return d.loggedIn === false ? "no" : d.loggedIn || d.email || d.subscriptionType ? "yes" : "unknown"
  } catch { return "no" }
}

// ---------- other workers ----------

function tail(file, bytes = 512 * 1024) {
  const fd = openSync(file, "r")
  try {
    const { size } = fstatSync(fd), buf = Buffer.alloc(Math.min(size, bytes))
    readSync(fd, buf, 0, buf.length, size - buf.length)
    return buf.toString("utf8")
  } finally { closeSync(fd) }
}

const codexHome = () => process.env.CODEX_HOME || join(HOME, ".codex")

/** Codex writes its limits into its session files after every reply. */
export function codexLimits() {
  const root = join(codexHome(), "sessions")
  if (!existsSync(root)) return { windows: [], note: "no Codex session yet" }
  const files = readdirSync(root, { recursive: true }).filter((f) => String(f).endsWith(".jsonl")).sort().slice(-5)
  let last
  for (const f of files) for (const line of tail(join(root, String(f))).split("\n")) {
    if (!line.includes('"rate_limits"')) continue
    try {
      const { timestamp, payload } = JSON.parse(line), limits = payload.rate_limits ?? payload.info?.rate_limits
      if (limits && (!last || timestamp > last.timestamp)) last = { timestamp, limits }
    } catch {} // a line cut off by reading only the tail
  }
  if (!last) return { windows: [], note: "no Codex session with limits yet" }
  const windows = [last.limits.primary, last.limits.secondary].filter(Boolean)
    .map((w) => ({ name: w.window_minutes >= 1440 ? `${Math.round(w.window_minutes / 1440)}-day` : `${Math.round(w.window_minutes / 60)}-hour`, used: w.used_percent, resets: w.resets_at ? new Date(w.resets_at * 1000).toISOString() : null }))
  return { savedAt: Date.parse(last.timestamp), windows }
}

// An internal GitHub address, the only source there is; if it goes away Copilot shows as unknown.
async function copilotLimits() {
  const d = JSON.parse(await output("gh", ["api", "copilot_internal/user"]))
  const windows = Object.entries(d.quota_snapshots ?? {}).filter(([name, q]) => name !== "completions" && q.has_quota !== false && (q.unlimited || q.entitlement > 0))
    .map(([name, q]) => ({ name, used: q.unlimited ? 0 : Math.round((100 - q.percent_remaining) * 10) / 10, resets: d.quota_reset_date ? new Date(d.quota_reset_date).toISOString() : null }))
  return { windows }
}

async function antigravityLimits(bin) {
  const d = JSON.parse(await output(bin.cmd, [...bin.pre, "usage", "--json"], bin.env))
  return { windows: (d.command?.data?.groups ?? []).flatMap((g) => g.buckets ?? []).filter((b) => typeof b.remaining_fraction === "number")
    .map((b) => ({ name: b.window ?? b.name, used: Math.round((1 - b.remaining_fraction) * 1000) / 10, resets: b.reset_time ?? null })) }
}

const codegptLog = () => join(dataFolder(), "codegpt-uses.txt")
export function countCodegpt(uses) {
  mkdirSync(dataFolder(), { recursive: true })
  appendFileSync(codegptLog(), `${Date.now()} ${uses}\n`)
}
/** CodeGPT has no usage command: this counts the jobs sent from here against the free plan's 10 a day. */
function codegptLimits(now = Date.now()) {
  const daily = Number(process.env.PHARASE_CREW_CODEGPT_DAILY ?? 10)
  if (!(daily > 0)) return { windows: [], note: "no daily limit set" }
  const today = Math.floor(now / DAY) * DAY
  let lines = []
  try { lines = readFileSync(codegptLog(), "utf8").trim().split("\n") } catch {}
  const uses = lines.map((l) => l.split(" ").map(Number)).filter(([at]) => at >= today).reduce((n, [, steps]) => n + steps, 0)
  return { windows: [{ name: `${daily} a day`, used: Math.min(100, Math.round((uses / daily) * 100)), resets: new Date(today + DAY).toISOString() }], note: "estimate: counts only jobs sent from here" }
}

// ---------- one row per worker ----------

/** { worker, state: off | missing | ok | low | out | unknown, signedIn, used, resets, note }. */
export async function status(worker) {
  const row = (fields) => ({ worker, signedIn: "unknown", used: null, resets: null, windows: [], read: ACCESS[worker].read, edit: ACCESS[worker].edit ?? "not offered", ...fields })
  if (turnedOff().has(worker)) return row({ state: "off", note: "switched off in the plugin's settings" })
  if (worker === "ollama") {
    try { const model = await localModel(); return row({ state: "ok", signedIn: "not needed", note: `model ${model}; free, stays on this computer` }) }
    catch (e) { return row({ state: "missing", note: e.message }) }
  }
  const bin = find(worker)
  if (!bin) return row({ state: "missing", note: "not installed" })
  try {
    if (worker === "codex") {
      const signedIn = existsSync(join(codexHome(), "auth.json")) ? "yes" : "no"
      const l = codexLimits()
      return row({ ...verdict(l.windows), signedIn, note: l.note })
    }
    if (worker === "claude-b") {
      claudeBDir()
      const l = claudeBLimits()
      return row({ ...verdict(l.windows), signedIn: await claudeBSignedIn(bin), note: l.note })
    }
    if (worker === "copilot") {
      try { const l = await copilotLimits(); return row({ ...verdict(l.windows), signedIn: "yes" }) }
      catch { return row({ state: "unknown", note: "quota needs the gh program, signed in; sign-in is checked on the first job" }) }
    }
    if (worker === "antigravity") {
      try { const l = await antigravityLimits(bin); return row({ ...verdict(l.windows), signedIn: "yes" }) }
      catch { return row({ state: "unknown", signedIn: "no", note: "agy usage failed: probably signed out" }) }
    }
    if (worker === "codegpt") { const l = codegptLimits(); return row({ ...verdict(l.windows), note: l.note }) }
  } catch (e) { return row({ state: "missing", note: e.message }) }
  return row({ state: "unknown" })
}

export const statusAll = () => Promise.all(WORKERS.map(status))

const time = (iso) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })

export function report(rows) {
  return rows.map((r) => [r.worker.padEnd(12), r.state.padEnd(8), `signed in: ${r.signedIn}`.padEnd(22),
    [r.used !== null ? `${r.used}% used` : null, r.windows.map((w) => `${w.name} ${w.used}%${w.resets ? ` until ${time(w.resets)}` : ""}`).join("; ") || null, r.note,
      `read = ${r.read}`, `edit = ${r.edit}`].filter(Boolean).join(" | ")].join(" ").trimEnd()).join("\n") +
    "\n\nStates: ok, low (75% or more used: give it small jobs), out (skip), unknown (may still work), missing, off (never use)."
}
