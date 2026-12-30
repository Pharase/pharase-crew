#!/usr/bin/env node
// A fake worker program for the tests. FAKE_MODE picks what it does.
import { spawn } from "node:child_process"
import { writeFileSync } from "node:fs"

const mode = process.env.FAKE_MODE ?? "echo"
let stdin = ""
process.stdin.setEncoding("utf8").on("data", (d) => (stdin += d))

const finish = () => {
  const args = process.argv.slice(2)
  if (mode === "echo") return console.log(JSON.stringify({ args, stdin, cwd: process.cwd(), worker: process.env.PHARASE_CREW_WORKER }))
  if (mode === "claude-json") return console.log(JSON.stringify([{ type: "result", result: JSON.stringify({ args, stdin }), is_error: false }]))
  if (mode === "edit") { writeFileSync(process.env.FAKE_EDIT, "changed by the fake worker\n"); return console.log("edited " + process.env.FAKE_EDIT) }
  if (mode === "signedout") { console.error("Error: not logged in. Please sign in first."); process.exit(1) }
  if (mode === "quota") { console.log("You've hit your usage limit. Try again later."); process.exit(1) }
  if (mode === "silent") process.exit(0)
}

if (mode === "sleep") {
  // Starts a child that would run for a long time, saves both process ids, then waits.
  const child = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { stdio: "ignore" })
  writeFileSync(process.env.FAKE_PIDS, JSON.stringify([process.pid, child.pid]))
  setInterval(() => {}, 1000)
} else process.stdin.on("end", finish)
