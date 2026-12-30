# Pharase Crew

Claude as the lead of a team. Claude splits your task and asks the coding tools you already have for proposals and reviews. They only read. Claude checks their answers and makes the changes itself.

| Member | Role |
|--------|------|
| **Claude** | Plans, checks every answer, makes all changes, talks to you |
| **Codex**, **GitHub Copilot** | Propose code from a spec, review each other's proposals |
| **Antigravity** | Second opinions and small proposals |
| **Local model** (Ollama) | Summaries and short questions, on your computer |

Every worker is optional. Set up the ones you want by following their own guides: [Codex](https://developers.openai.com/codex/cli), [GitHub Copilot CLI](https://docs.github.com/copilot/how-tos/copilot-cli), [Antigravity](https://antigravity.google), [Ollama](https://ollama.com).

Pharase Crew needs a Claude app that can work on your computer, such as Claude Code.

## Use

Ask Claude for the team:

- "Add CSV export to the report page with the team. Codex proposes it, Copilot reviews it."
- "Ask Codex and Copilot to review my uncommitted changes, then tell me which findings are real."
- "Have the local model summarise this log."

## Choosing workers

The first time you ask for the team in a session, Claude asks which workers you want, unless you already named them. Claude uses only the ones you choose. To be certain that a worker cannot run, sign out of it or remove it from your computer.

## What it runs and sends

Pharase Crew is only written instructions for Claude. It has no scripts, servers or background code of its own. **It asks other companies' coding tools for help, and only after you say yes:** Claude shows you the worker, the job, the files and the exact request each time, and Claude Code still asks for its own approval as well.

| Worker | What goes out | What it may do |
|--------|---------------|----------------|
| Codex | The brief and the files it reads go to OpenAI | Read only, in Codex's read-only mode |
| GitHub Copilot | The brief and the files it reads go to GitHub | Read only; file changes are refused |
| Antigravity | The brief and the files it reads go to Google | Read only, in plan mode |
| Ollama | The text you give it stays on your own computer | Answer only |

Workers are started without the right to change your files. They send proposals, and Claude makes the changes you allow. Claude writes briefs to a temporary folder. The workers use your own accounts and quota, so use only the ones your employer or client allows. See [PRIVACY.md](PRIVACY.md).

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Claude can't find a worker | Set it up by following its own guide |
| A worker asks you to sign in | Open that tool yourself once and sign in |
| The local model does not answer | Open Ollama yourself. Pharase Crew never opens it for you |

## Support

Questions, bugs and security concerns: [open an issue](https://github.com/Pharase/pharase-crew/issues). Leave out private code and account details.

## License

MIT
