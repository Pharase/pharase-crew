import test from "node:test"
import assert from "node:assert/strict"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const fake = fileURLToPath(new URL("./fake-worker.mjs", import.meta.url))
const root = realpathSync(mkdtempSync(join(tmpdir(), "crew-test-")))
const project = join(root, "project")
const outside = join(root, "outside")
mkdirSync(project); mkdirSync(outside)
writeFileSync(join(project, "a.js"), "export const a = 1\n")
writeFileSync(join(project, ".env"), "TOKEN=not-a-real-one\n")
writeFileSync(join(outside, "secret.txt"), "outside\n")
symlinkSync(outside, join(project, "link-out"))

// Every test runs with fake programs and a fake home, never the real workers.
const base = {
  PHARASE_CREW_PROJECT: project,
  PHARASE_CREW_HOME: join(root, "data"),
  CODEX_HOME: join(root, "codex-home"),
  PHARASE_CREW_CLAUDE_B_DIR: join(root, "claude-b"),
  CLAUDE_CONFIG_DIR: join(root, "claude-a"),
  OLLAMA_URL: "http://127.0.0.1:9",
  PATH: "",
}
mkdirSync(base.PHARASE_CREW_CLAUDE_B_DIR); mkdirSync(base.CLAUDE_CONFIG_DIR)
for (const w of ["CODEX", "COPILOT", "ANTIGRAVITY", "CODEGPT", "CLAUDE_B"]) base[`PHARASE_CREW_${w}_BIN`] = fake

function withEnv(extra, fn) {
  const saved = { ...process.env }
  for (const k of Object.keys(process.env)) if (k.startsWith("PHARASE_CREW_") || k.startsWith("FAKE_")) delete process.env[k]
  Object.assign(process.env, base, extra)
  return Promise.resolve().then(fn).finally(() => { for (const k of Object.keys(process.env)) delete process.env[k]; Object.assign(process.env, saved) })
}

const { job, command, parseShim, launcher, checkFiles } = await import("../scripts/workers.mjs")
const { status } = await import("../scripts/limits.mjs")
const { inside, turnedOff } = await import("../scripts/shared.mjs")
const reply = (text) => JSON.parse(text.split("\n")[0])

const tricky = `He said "hi" & echo pwned > ${join(project, "pwned.txt")} | cat $(touch ${join(project, "pwned2.txt")}) 'x' \`id\` ; ls`

test("read job: codex gets its read-only sandbox and the task on standard input, unchanged", () => withEnv({ FAKE_MODE: "echo" }, async () => {
  const r = await job("codex", { task: tricky, files: ["a.js"] })
  assert.equal(r.code, 0, r.text)
  const { args, stdin, cwd, worker } = reply(r.text)
  assert.deepEqual(args.slice(0, 3), ["exec", "-s", "read-only"])
  assert.ok(stdin.startsWith(tricky), "the task text arrives exactly as written")
  assert.match(stdin, /- a\.js/)
  assert.match(stdin, /This job is read-only/)
  assert.equal(cwd, project)
  assert.equal(worker, "1")
  assert.ok(!existsSync(join(project, "pwned.txt")) && !existsSync(join(project, "pwned2.txt")), "no shell ran the task text")
}))

test("task text with quotes, &, |, $() and backticks reaches argument-taking workers as one argument", () => withEnv({ FAKE_MODE: "echo" }, async () => {
  for (const worker of ["copilot", "antigravity"]) {
    const r = await job(worker, { task: tricky })
    assert.equal(r.code, 0, r.text)
    const { args } = reply(r.text)
    assert.equal(args[0], "-p")
    assert.ok(args[1].startsWith(tricky), `${worker} got the task as one untouched argument`)
  }
  assert.ok(!existsSync(join(project, "pwned.txt")) && !existsSync(join(project, "pwned2.txt")))
}))

test("each worker's read and edit flags", () => {
  const o = { prompt: "x", cwd: project, minutes: 1 }
  const read = (w) => command(w, { ...o, mode: "read" }).args, edit = (w) => command(w, { ...o, mode: "edit" }).args
  assert.ok(read("codex").includes("read-only") && edit("codex").includes("workspace-write"))
  assert.deepEqual(read("copilot").slice(-4), ["--deny-tool", "write", "--deny-tool", "shell"])
  assert.deepEqual(edit("copilot").slice(-4), ["--allow-tool", "write", "--deny-tool", "shell"])
  assert.ok(read("antigravity").includes("plan") && edit("antigravity").includes("accept-edits"))
  assert.ok(!edit("antigravity").some((a) => /command\(/.test(a)), "antigravity edit allows no commands")
  assert.ok(read("claude-b").includes("dontAsk") && read("claude-b").includes("Bash"))
  assert.ok(edit("claude-b").includes("acceptEdits") && edit("claude-b").slice(edit("claude-b").indexOf("--disallowedTools")).includes("Bash"))
  for (const w of ["codex", "copilot", "antigravity", "claude-b"]) for (const a of [...read(w), ...edit(w)])
    assert.doesNotMatch(a, /dangerously|bypassPermissions|allow-all/, `${w} never gets a full-access flag`)
})

test("edit job: the worker may change a file in the project", () => withEnv({ FAKE_MODE: "edit", FAKE_EDIT: join(project, "a.js") }, async () => {
  const r = await job("codex", { task: "change a.js", files: ["a.js"], access: "edit" })
  assert.equal(r.code, 0, r.text)
  assert.match(readFileSync(join(project, "a.js"), "utf8"), /changed by the fake worker/)
  assert.match(r.text, /edit: Codex's workspace sandbox/)
  writeFileSync(join(project, "a.js"), "export const a = 1\n")
}))

test("codegpt is never offered edit", () => withEnv({}, async () => {
  await assert.rejects(job("codegpt", { task: "x", access: "edit" }), /read jobs only/)
}))

test("second Claude account: reply is read from its JSON, Bash refused", () => withEnv({ FAKE_MODE: "claude-json" }, async () => {
  const r = await job("claude-b", { task: "review a.js", files: ["a.js"] })
  assert.equal(r.code, 0, r.text)
  const { args } = JSON.parse(r.text.split("\n")[0])
  assert.ok(args.includes("Bash"))
}))

test("worker missing", () => withEnv({ PHARASE_CREW_COPILOT_BIN: join(root, "nope") }, async () => {
  const r = await job("copilot", { task: "x" })
  assert.notEqual(r.code, 0)
  assert.equal(r.state, "missing")
  assert.equal((await status("copilot")).state, "missing")
}))

test("worker signed out", () => withEnv({ FAKE_MODE: "signedout" }, async () => {
  const r = await job("antigravity", { task: "x" })
  assert.equal(r.state, "signed out")
  assert.match(r.text, /sign in/)
}))

test("worker switched off", () => withEnv({ PHARASE_CREW_USE_COPILOT: "false", PHARASE_CREW_USE_CODEX: "true" }, async () => {
  assert.deepEqual([...turnedOff()], ["copilot"])
  await assert.rejects(job("copilot", { task: "x" }), /switched off/)
  assert.equal((await status("copilot")).state, "off")
}))

test("an unsubstituted setting does not switch a worker off", () => withEnv({ PHARASE_CREW_USE_CODEX: "${user_config.use_codex}" }, async () => {
  assert.equal(turnedOff().has("codex"), false)
}))

test("worker out of quota: refused before it starts, and a quota reply is reported", () => withEnv({ FAKE_MODE: "echo" }, async () => {
  const dir = join(base.CODEX_HOME, "sessions", "2026")
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(base.CODEX_HOME, "auth.json"), "{}")
  const resets = Math.floor(Date.now() / 1000) + 3600
  writeFileSync(join(dir, "s.jsonl"), JSON.stringify({ timestamp: new Date().toISOString(), payload: { rate_limits: { primary: { used_percent: 100, window_minutes: 300, resets_at: resets } } } }) + "\n")
  const row = await status("codex")
  assert.equal(row.state, "out")
  assert.equal(row.signedIn, "yes")
  await assert.rejects(job("codex", { task: "x", quota: status }), /no quota left/)
  rmSync(base.CODEX_HOME, { recursive: true })
  process.env.FAKE_MODE = "quota"
  const r = await job("copilot", { task: "x" })
  assert.equal(r.state, "out of quota")
}))

test("time limit stops the worker and the program it started", { skip: process.platform === "win32" && "uses process ids the Unix way" }, () => withEnv({ FAKE_MODE: "sleep", FAKE_PIDS: join(root, "pids.json") }, async () => {
  const started = Date.now()
  const r = await job("codex", { task: "x", timeout: 0.03 })
  assert.equal(r.state, "time limit")
  assert.ok(Date.now() - started < 15_000)
  const pids = JSON.parse(readFileSync(join(root, "pids.json"), "utf8"))
  await new Promise((done) => setTimeout(done, 300))
  // A stopped process can stay a zombie when nothing reaps it (as in some containers): that counts as stopped.
  const running = (pid) => { try { process.kill(pid, 0) } catch { return false } try { return !/State:\s+Z/.test(readFileSync(`/proc/${pid}/status`, "utf8")) } catch { return true } }
  for (const pid of pids) assert.equal(running(pid), false, `process ${pid} is still running`)
}))

test("paths outside the project are refused, through links too", () => withEnv({}, async () => {
  assert.throws(() => checkFiles(project, ["../outside/secret.txt"]), /outside the project/)
  assert.throws(() => checkFiles(project, [join(outside, "secret.txt")]), /outside the project/)
  assert.throws(() => checkFiles(project, ["link-out/secret.txt"]), /outside the project/)
  assert.throws(() => checkFiles(project, [".git/config"]), /inside \.git/)
  assert.throws(() => checkFiles(project, [".env"]), /keys or passwords/)
  assert.deepEqual(checkFiles(project, ["a.js", "new/file.js"]), ["a.js", join("new", "file.js")])
  await assert.rejects(job("codex", { task: "x", files: ["link-out/secret.txt"] }), /outside the project/)
  assert.equal(inside(project, "a.js"), join(project, "a.js"))
}))

test("bad input is refused", () => withEnv({}, async () => {
  await assert.rejects(job("someone", { task: "x" }), /unknown worker/)
  await assert.rejects(job("codex", { task: "   " }), /empty/)
  await assert.rejects(job("codex", { task: "x", access: "full" }), /read" or "edit/)
  await assert.rejects(job("codex", { task: "x", timeout: 0 }), /timeout/)
}))

test("a worker cannot start other workers", () => withEnv({ PHARASE_CREW_WORKER: "1" }, async () => {
  await assert.rejects(job("codex", { task: "x" }), /already a worker/)
}))

test("Windows launchers are read, never run through cmd.exe", () => {
  assert.deepEqual(parseShim('"%_prog%" "%dp0%\\node_modules\\@openai\\codex\\bin\\codex.js" %*', "C:\\npm"), { cmd: process.execPath, pre: ["C:\\npm\\node_modules\\@openai\\codex\\bin\\codex.js"], env: {} })
  assert.deepEqual(parseShim('"C:\\tools\\agy.exe" %*', "C:\\tools"), { cmd: "C:\\tools\\agy.exe", pre: [], env: {} })
  assert.equal(parseShim("@echo off\r\ncall something %*", "C:\\x"), null)
  const odd = join(root, "odd.cmd")
  writeFileSync(odd, "@echo off\r\nstart evil %*\r\n")
  assert.equal(launcher(odd), null, "an unknown .cmd is refused")
})
