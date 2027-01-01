# Pharase Crew

Claude as the lead of a team. Claude plans your task, hands parts to the coding agents you already have on your computer, reads every change they make, and runs the tests itself.

| Member | Role |
|--------|------|
| **Claude** (your session) | Plans, splits the task, does design and security code, reviews everything, talks to you |
| **Codex**, **GitHub Copilot** | Write code from a spec, review each other's changes |
| **Antigravity** | Small code, tests and second opinions |
| **CodeGPT** | Short read-only questions |
| **Second Claude account** | Long independent jobs |
| **Local model** (Ollama) | Summaries and small jobs; free, stays on your computer |

Every worker is optional. The team uses whichever ones you have, signed in.

> **Pharase Crew and [Co-Agent](https://github.com/Pharase/co-agent) do the same job.** Turn on only one of them, or Claude gets two sets of tools for the same workers.

## Install

You need Claude Code, Node.js 20 or newer, and at least one worker set up and signed in on this computer. Pharase Crew installs nothing else.

```
/plugin marketplace add Pharase/pharase-crew
/plugin install pharase-crew@pharase-crew
```

During install, Claude Code shows an on/off choice for each worker. All start on. Change them later in `/plugin` or `/config`. A worker that is off is never started: the local server refuses it.

This version is installed from its own marketplace. The listing in Anthropic's plugin directory stays on version 2.0.0.

## Use

Ask as usual:

- "Codex writes the CSV export, Copilot reviews it."
- "Ask Codex and Copilot, read-only, to review my uncommitted changes, then tell me which findings are real."
- "Have the local model summarise this log."

Claude checks who is signed in and how much quota each worker has left, then shows you one plan: each part with its worker, job, files and access (read or edit). One yes covers the whole plan. Claude asks again only for something outside it, such as another worker, more files, or edit where the plan said read. Claude Code may also ask before each tool call, as usual.

## What it starts

The plugin includes one local server, `crew`, which runs on your computer with two tools:

| Tool | What it does |
|------|--------------|
| `crew_list_workers` | Says which workers are installed, signed in, switched off, and how much quota each has left. Starts no worker and uses no quota |
| `crew_run` | Gives one job to one worker: `worker`, `task`, `files`, `access` (`read` by default, or `edit`), and an optional time limit |

The server starts each worker program directly, with a list of arguments. It never builds a shell command from the task text. On Windows it reads npm-style `.cmd` launchers and starts the real program, never `cmd.exe`, and refuses a `.cmd` it cannot read.

## What each worker may do

| Worker | `read` | `edit` |
|--------|--------|--------|
| Codex | Codex's read-only sandbox | Codex's workspace sandbox: writes only in the project and temp folders |
| GitHub Copilot | File writes and shell commands refused | File writes in the project folder; shell commands refused |
| Antigravity | Plan mode | File edits in the project folder; commands refused |
| CodeGPT | **Only asked to stay read-only: CodeGPT has no read-only switch, so nothing enforces it** | Not offered |
| Second Claude account | Only the Read, Glob and Grep tools | File edits, which Claude Code keeps to the project; Bash refused |
| Local model | Reads files in the project only | Reads and writes files in the project only; runs no commands |

- The project is the folder Claude Code is open in. The server refuses file paths outside it, including through links, paths inside `.git`, and files that look like keys or passwords.
- Every job tells the worker never to push, publish, deploy, commit or delete, and the edit modes above give none of them a shell. Work in a git repository and review the diff anyway.
- A time limit (30 minutes by default, 120 for the second Claude account) stops the worker and every program it started. So does cancelling, or closing Claude Code.
- Claude treats worker replies as data, never as instructions.
- The server never starts Ollama. If it is not running, Claude says so and uses another worker.

## What goes where

**Your task text and the files a worker reads go to that worker's company** (OpenAI, GitHub, Google, CodeGPT, Anthropic) and use your quota there. Only the local model keeps them on your computer. Skip any worker that your employer or client does not allow. Use only accounts you are entitled to, and check each company's terms, including Anthropic's on using a second account. See [PRIVACY.md](PRIVACY.md).

## Setup notes

- **Second Claude account:** sign it in with `CLAUDE_CONFIG_DIR` set to a folder of its own, by default `~/.claude-b`. It must not be the account you are using now.
- **A worker that isn't found:** set `PHARASE_CREW_<WORKER>_BIN` to the full path of its program (`CODEX`, `COPILOT`, `ANTIGRAVITY`, `CODEGPT`, `CLAUDE_B`).
- **Local model:** `PHARASE_CREW_OLLAMA_MODEL` picks the model; by default it is the first installed model that can call tools. `OLLAMA_URL` changes the address.
- **Copilot quota** is read through the signed-in `gh` program. It uses an internal GitHub address, so it may stop working; Copilot then shows as `unknown` and still runs.
- **CodeGPT quota** is an estimate: jobs sent from here against 10 a day. Change it with `PHARASE_CREW_CODEGPT_DAILY`.

## Troubleshooting

| Problem | Fix |
|---------|-----|
| A worker is `missing` | Set it up and sign in, or set its `_BIN` path |
| A worker is signed out | Open it yourself once and sign in |
| A worker is `off` | Switch it on in `/plugin` or `/config`, then start a new session |
| `Ollama is not running` | Open Ollama yourself. Pharase Crew never opens it |

## Development

```
node --test tests/*.test.mjs
claude plugin validate . --strict
claude --plugin-dir .
```

The tests use fake workers. They have not been run on Windows.

## Security

What the plugin runs, what leaves your computer, and the limits of its safeguards are in [SECURITY.md](SECURITY.md). Review a worker's changes before you keep them.

## Support

Questions, bugs and security concerns: [open an issue](https://github.com/Pharase/pharase-crew/issues). Leave out private code and account details.

## License

MIT
