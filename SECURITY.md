# Security

This is an honest account of what Pharase Crew runs, what leaves your computer, and where the risks are. Read it before you turn on the team for work that touches private code or accounts.

## What the plugin is

Pharase Crew is a skill and one local MCP server (`scripts/mcp.mjs`), run by Node.js on your own computer. It has no server on the internet, no analytics and no background process. It starts only when Claude Code calls one of its two tools.

## What it starts

When you approve a job, the server starts one coding program you already have — Codex, GitHub Copilot, Antigravity, CodeGPT, a second Claude account, or a local Ollama model — as a child process, signed in with your own account.

- Each program is started with a **list of arguments**, never through a shell. Your task text is passed as one argument or on standard input, so quotes, `&`, `|`, `$()` and backticks in it are never run as commands.
- On Windows, npm-style `.cmd` launchers are read and the real program is started directly, never through `cmd.exe`. A `.cmd` the plugin cannot read as a plain launcher is refused.
- The plugin never starts Ollama, and never installs anything.

## What leaves your computer

**Your task text and the files a worker reads go to that worker's company** — OpenAI, GitHub, Google, CodeGPT, or Anthropic — over that program's own connection, on your quota. Only the local Ollama model keeps everything on your computer. The plugin sends nothing to its author. See [PRIVACY.md](PRIVACY.md).

## What a worker may do

Access is `read` (the default) or `edit`. There is no full-access or no-sandbox mode.

| Worker | `read` | `edit` |
|--------|--------|--------|
| Codex | its read-only sandbox | its workspace sandbox (project and temp folders) |
| GitHub Copilot | file writes and shell refused | writes in the project; shell refused |
| Antigravity | plan mode | edits in the project; no commands |
| CodeGPT | asked to stay read-only (no real switch) | not offered |
| Second Claude account | Read, Glob, Grep only | edits only; Bash refused |
| Local model (Ollama) | reads files in the project | reads and writes files in the project; runs no commands |

Every job also tells the worker never to push, publish, deploy, commit or delete.

## Safeguards, and their limits

What the plugin enforces in code:

- **Project only.** File paths outside the open project are refused, including paths that reach outside through a symbolic link, paths inside `.git`, and files whose names look like keys or passwords (`.env`, `*.pem`, and similar).
- **No shell from task text.** Covered above.
- **A time limit** (30 minutes by default, 120 for the second Claude account) stops the worker and every process it started. So does cancelling the job or closing Claude Code.
- **A worker cannot start another worker.**
- **A worker that is switched off is refused**, even if Claude tries to use it.

Be honest about what these do **not** guarantee:

- **`read` and `edit` rely on each external program's own mode.** Pharase Crew asks Codex for its read-only sandbox, Copilot with write and shell refused, and so on, but it does not sandbox those programs itself. If one of them has a bug or a setting that lets it do more, it can. Trust each worker as much as you trust that company's tool with your code.
- **A worker may read other files in the project** than the ones you list, within its own read mode. The file list tells it what the job is about; it is not a hard allow-list inside the worker.
- **The secret-file filter is a name-based heuristic.** It catches common names, not every file that holds a secret. Don't point a worker at a project that keeps live credentials in oddly named files.
- **Blocked actions are not a security boundary.** "Never push or delete" is an instruction to the worker, not a wall. Work in a git repository and review the diff before you keep anything.
- **Quota reading runs other programs.** To show what each worker has left, the plugin runs `gh` for Copilot, `agy usage` for Antigravity, and reads Codex's own session files. It spends no quota, but it does read those files and run those commands.

## Your part

- Use only worker accounts you are entitled to, and follow each company's terms, including Anthropic's on a second account. Skip any worker your employer or client does not allow.
- Review every change a worker makes before you commit it.
- Keep live credentials out of the project you run the team in.

## Reporting a problem

Found a security problem? [Open an issue](https://github.com/Pharase/pharase-crew/issues) with what you saw and how to reproduce it. Leave out private code and any real credentials.
