# Pharase Crew

Claude as the lead of a team. Claude splits your task and asks the coding agents you already have for proposals and reviews. They only read. Claude checks their answers and makes the changes itself.

| Member | Role |
|--------|------|
| **Claude** | Plans, checks every answer, makes all changes, talks to you |
| **Codex**, **GitHub Copilot** | Propose code from a spec, review each other's proposals |
| **Antigravity** | Second opinions and small proposals |
| **Local model** (Ollama) | Summaries and short questions, on your computer |

Every worker is optional. Install and sign in to the ones you want by following their own instructions: [Codex](https://developers.openai.com/codex/cli), [GitHub Copilot CLI](https://docs.github.com/copilot/how-tos/copilot-cli), [Antigravity](https://antigravity.google), [Ollama](https://ollama.com).

Pharase Crew needs a Claude app that can run commands on your computer, such as Claude Code.

## Use

Ask for the team, or start it with `/pharase-crew:team`:

- "Add CSV export to the report page with the team. Codex proposes it, Copilot reviews it."
- "Ask Codex and Copilot to review my uncommitted changes, then tell me which findings are real."
- "Have the local model summarise this log."

## Settings

Change these at any time in `/config`, or in `/plugin` under Installed:

| Setting | Choices | At the start |
|---------|---------|--------------|
| Use Codex | on, off | on |
| Use GitHub Copilot | on, off | on |
| Use Antigravity | on, off | on |
| Use local model (Ollama) | on, off | on |

Run `/reload-plugins` or start a new session to use a change. The settings are instructions to Claude. To be certain that a worker cannot run, sign out of it or uninstall it.

## What it runs and sends

Pharase Crew is only written instructions for Claude. It has no scripts, hooks, servers or permission settings of its own. **It starts other AI agents, and only after you say yes:** Claude shows you the worker, the job, the files and the exact command each time. Claude Code's own permission prompts still apply as well.

| Program | What goes out | What it may do |
|---------|---------------|----------------|
| `codex exec` | The brief and the files it reads go to OpenAI | Read, and run commands inside Codex's read-only sandbox, which blocks changes to files |
| `copilot -p` | The brief and the files it reads go to GitHub | Read; file changes and commands are refused |
| `agy -p` | The brief and the files it reads go to Google | Read, in plan mode |
| Ollama | A web request with the text you give it goes to `127.0.0.1`, which is your own computer | Answer only |

Workers are started without the right to change your files. Each one still follows its own settings, including any extra tools you added to it. They send proposals, and Claude makes the changes you allow. Claude writes briefs to a temporary folder. The workers use your own accounts and quota, so use only the ones your employer or client allows. See [PRIVACY.md](PRIVACY.md).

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
