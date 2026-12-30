# Pharase Crew

Claude as the lead of a team. Claude splits your task and asks the coding tools you already use for proposals and reviews. Claude checks every answer and every change.

| Member | Role |
|--------|------|
| **Claude** | Plans, checks every answer, makes all changes, talks to you |
| **Codex**, **GitHub Copilot** | Propose code from a spec, review each other's proposals |
| **Antigravity** | Second opinions and small proposals |
| **Local model** (Ollama) | Summaries and short questions, on your computer |

## What you need

Pharase Crew is written instructions for Claude only. It doesn't include a server and doesn't set anything up for you. To use it, you bring:

- **A local MCP server that you build yourself**, connected to Claude, with a tool for each worker you want. How you build it is up to you; Pharase Crew works with any server whose tools let Claude send a brief to a worker and get its answer back.
- **The workers themselves**, signed in with your own accounts. Each one's own guide: [Codex](https://developers.openai.com/codex/cli), [GitHub Copilot CLI](https://docs.github.com/copilot/how-tos/copilot-cli), [Antigravity](https://antigravity.google), [Ollama](https://ollama.com).
- **A Claude app that can use local MCP servers**, such as Claude Code.

Every worker is optional. If Claude finds no worker tools, it tells you once and does the work itself.

## Where the workers run

**The workers run outside Claude's sandbox.** They are programs on your own computer, started by your MCP server with your own accounts, so Claude's sandbox and approval prompts don't cover what they do there. Claude tells you this the first time you ask for the team in a session, and asks whether you agree:

- **If you agree:** workers can do what your MCP server lets them do, which may include running checks or changing files. After each worker call, Claude looks at what changed, reviews it and tells you.
- **If you don't agree:** workers only read and review. Claude asks them for findings and proposed changes, turns on any read-only or plan option they have, and makes every change itself.

Claude never changes its own sandbox or approval settings in either case. For the safest setup, have your server start each worker in its read-only or plan mode.

## Use

Ask Claude for the team:

- "Add CSV export to the report page with the team. Codex proposes it, Copilot reviews it."
- "Ask Codex and Copilot to review my uncommitted changes, then tell me which findings are real."
- "Have the local model summarise this log."

The first time you ask for the team in a session, Claude asks which workers you want, unless you already named them. Claude uses only the ones you choose.

## What it sends

**Pharase Crew asks other companies' coding tools for help, and only after you say yes.** Before every call, Claude shows you the worker, the job, the files and the full brief, and Claude Code still asks for its own approval as well.

| Worker | What goes out | What it may do |
|--------|---------------|----------------|
| Codex | The brief and the files it reads go to OpenAI | Propose and review; more only if you agree |
| GitHub Copilot | The brief and the files it reads go to GitHub | Propose and review; more only if you agree |
| Antigravity | The brief and the files it reads go to Google | Second opinions; more only if you agree |
| Ollama | The text Claude puts in the brief stays on your computer | Answer only |

In review-only mode, workers send proposals and Claude makes the changes you allow. Briefs pass through your own MCP server, so what it logs or keeps depends on how you built it. The workers use your own accounts and quota, so use only the ones your employer or client allows. See [PRIVACY.md](PRIVACY.md).

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Claude says it found no worker tools | Check that your MCP server is running and connected to Claude |
| A worker asks you to sign in | Open that tool yourself once and sign in |
| The local model does not answer | Open Ollama yourself. Pharase Crew never opens it for you |

## Support

Questions, bugs and security concerns: [open an issue](https://github.com/Pharase/pharase-crew/issues). Leave out private code and account details.

## License

MIT
