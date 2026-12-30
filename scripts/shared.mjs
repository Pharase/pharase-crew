// Small helpers shared by the server, the runner and the local model. No dependencies.
import { existsSync, realpathSync } from "node:fs"
import { homedir } from "node:os"
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path"

export const WIN = process.platform === "win32"
export const HOME = homedir()

/** The workers, in the order they are listed. */
export const WORKERS = ["codex", "copilot", "antigravity", "codegpt", "claude-b", "ollama"]

/** Where the plugin keeps what it learns about quota. Never in the project. */
export const dataFolder = (env = process.env) => env.PHARASE_CREW_HOME || env.CLAUDE_PLUGIN_DATA || join(HOME, ".pharase-crew")

/** The open project: Claude Code passes it to the server. */
export function projectDir(env = process.env) {
  const dir = env.PHARASE_CREW_PROJECT || env.CLAUDE_PROJECT_DIR || process.cwd()
  return realpathSync(resolve(dir))
}

/** Workers the user switched off. Only the exact text "false" switches one off. */
export function turnedOff(env = process.env) {
  return new Set(WORKERS.filter((w) => String(env[`PHARASE_CREW_USE_${w.toUpperCase().replace("-", "_")}`] ?? "").trim().toLowerCase() === "false"))
}

// Files that usually hold keys, passwords or account details. A worker is never pointed at them.
const SECRET = /(^|[\\/])(\.env(\.[^\\/]*)?|\.npmrc|\.pypirc|\.netrc|\.git-credentials|credentials(\.[^\\/]*)?|secrets?(\.[^\\/]*)?|id_(rsa|dsa|ecdsa|ed25519)(\.pub)?|[^\\/]*\.(pem|key|p12|pfx|keystore|jks))$/i
export const looksSecret = (path) => SECRET.test(path)

/**
 * The real path of `path` inside `project`, or an error.
 * Links are followed before the check, so a link that points outside the project is refused too.
 * A path that does not exist yet is checked through its nearest existing folder.
 */
export function inside(project, path) {
  if (typeof path !== "string" || !path.trim()) throw new Error("a file path is empty")
  if (path.includes("\0")) throw new Error("a file path contains a null character")
  const target = resolve(project, path)
  let base = target, rest = ""
  while (!existsSync(base)) {
    const up = dirname(base)
    if (up === base) break
    rest = rest ? join(basename(base), rest) : basename(base)
    base = up
  }
  const real = rest ? join(realpathSync(base), rest) : realpathSync(base)
  const rel = relative(project, real)
  if (rel === "" ) return real
  if (isAbsolute(rel) || rel.split(/[\\/]/)[0] === "..") throw new Error(`refused: ${path} is outside the project folder`)
  if (rel.split(/[\\/]/).some((part) => part.toLowerCase() === ".git")) throw new Error(`refused: ${path} is inside .git`)
  return real
}

/** Removes terminal colour codes and carriage returns. */
export const clean = (s) => String(s ?? "").replace(/\x1b\[[0-9;?]*[A-Za-z]|\r/g, "")
