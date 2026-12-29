# Pharase Crew

Claude as the lead of a team. Claude splits your task, briefs the coding agents you already have, reviews what they return, and does the hard parts itself.

| Member | Role |
|--------|------|
| **Claude** | Plans, reviews, does design and security work, talks to you |
| **Codex**, **GitHub Copilot** | Write code from a spec, review each other's changes |
| **Antigravity** | Small code, tests and second opinions |
| **Local model** (Ollama) | Summaries and short questions, on your computer |

Every worker is optional. Install and sign in to the ones you want by following their own instructions: [Codex](https://developers.openai.com/codex/cli), [GitHub Copilot CLI](https://docs.github.com/copilot/how-tos/copilot-cli), [Antigravity](https://antigravity.google), [Ollama](https://ollama.com).

Pharase Crew needs a Claude app that can run commands on your computer, such as Claude Code.

## Use

Ask for the team, or start it with `/pharase-crew:team`:

- "Add CSV export to the report page with the team. Codex writes it, Copilot reviews it."
- "Ask Codex and Copilot, read-only, to review my uncommitted changes, then tell me which findings are real."
- "Have the local model summarise this log."

## Settings

Change these at any time in `/config`, or in `/plugin` under Installed:

| Setting | Choices | At the start |
|---------|---------|--------------|
| Use Codex | on, off | on |
| Use GitHub Copilot | on, off | on |
| Use Antigravity | on, off | on |
| Use local model (Ollama) | on, off | on |
| What workers may do | `edit`, `read-only` | `edit` |
| Ask before sending work | on, off | on |

Run `/reload-plugins` or start a new session to use a change. The settings are instructions to Claude. To be certain that a worker cannot run, sign out of it or uninstall it.

## What it runs and sends

Pharase Crew is only written instructions for Claude. It has no scripts, hooks or servers of its own. When you use the team, Claude uses these programs, and Claude Code's normal permission rules apply to them:

| Program | What happens | Limits Claude sets |
|---------|--------------|--------------------|
| `codex` | The brief and the files it reads go to OpenAI | Codex's sandbox: writes in the project and temporary folders, or read-only |
| `copilot` | The brief and the files it reads go to GitHub | May edit files, may not run commands |
| `agy` | The brief and the files it reads go to Google | May edit files, may not run commands |
| Ollama | A web request with the text you give it goes to `127.0.0.1`, which is your own computer | None needed: it only answers |

Claude writes each brief to a temporary folder. The workers use your own accounts and quota. Use only workers that your employer or client allows, work in a git repository, and review the changes. See [PRIVACY.md](PRIVACY.md).

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Command not found | Install that worker, or add its folder to your PATH |
| A worker asks you to sign in | Run its program once in your own terminal and sign in |
| The local model does not answer | Open Ollama yourself. Pharase Crew never opens it for you |

## Support

Questions, bugs and security concerns: [open an issue](https://github.com/Pharase/pharase-crew/issues). Leave out private code and account details.

## License

MIT
