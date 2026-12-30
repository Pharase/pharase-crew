# Pharase Crew

Claude as the lead of a team. Claude splits your task and asks the coding tools you already use for proposals and reviews. Claude checks every answer and every change.

| Member | Role |
|--------|------|
| **Claude** | Plans, checks every answer, makes all changes, talks to you |
| **Codex**, **CodeGPT**, **GitHub Copilot**, **Claude in VS Code** | Propose code from a spec, review each other's proposals |
| **Antigravity** | Second opinions |
| **Local model** (Ollama) | Summaries of text Claude gives it, on your computer |

## What you need

Pharase Crew is written instructions for Claude only. It doesn't include a server, gives no default address and doesn't set anything up for you. To use it, you bring:

- **A local MCP server that you build and run yourself**, connected to Claude, with the six crew tools below. Pharase Crew uses only these tools and no others, even if your server has more.
- **The workers, each added to VS Code as its extension and signed in with your own account, before you use this plugin.** Pharase Crew has been tested only with these six, and works only with them: [Codex](https://developers.openai.com/codex/ide), [CodeGPT](https://github.com/JudiniLabs/code-gpt-docs), [Antigravity](https://antigravity.google), [GitHub Copilot](https://code.visualstudio.com/docs/copilot/setup), [Claude](https://code.claude.com/docs/en/vs-code) and [Ollama](https://docs.ollama.com/integrations/vscode).
- **A Claude app that can use local MCP servers**, such as Claude Code.

Every worker and tool is optional. If Claude finds none of the crew tools, it tells you once and does the work itself.

## The crew tools

Your server should provide these tools, with these names and inputs. None of them takes a command, a script or code to run.

| Tool | Inputs | Its job |
|------|--------|---------|
| `crew_list_workers` | none | Says which of `codex`, `codegpt`, `antigravity`, `copilot`, `claude` and `ollama` are set up and signed in |
| `crew_review` | `worker`, `diff`, `focus` | The worker reads the diff and returns findings with file and line. Changes nothing |
| `crew_propose` | `worker`, `goal`, `files` | The worker reads the listed files and returns proposed changes as a unified diff. Changes nothing |
| `crew_second_opinion` | `worker`, `question`, `files` | The worker reads the listed files and answers the question. Changes nothing |
| `crew_summarize` | `text` | The local model summarises the text it is given. Reads no files |
| `crew_edit` | `worker`, `goal`, `files` | Only if you agree to full mode: the worker changes only the listed files and returns the diff of what it changed |

- `worker` is one of `codex`, `codegpt`, `antigravity`, `copilot`, `claude` or `ollama`.
- `goal`, `focus` and `question` are one or two plain sentences that describe the job.
- `files` is a list of paths inside the project you have open.
- `diff` and `text` are content for the worker to read, never to run.

For the safest setup, have your server start each worker in its read-only or plan mode for every tool except `crew_edit`, and limit `crew_edit` to the files it is given.

## Where the workers run

**The workers run outside Claude's sandbox.** They are programs on your own computer, started by your server with your own accounts, so Claude's sandbox and approval prompts don't cover what they do there. The first time you ask for the team in a session, Claude tells you this and asks which workers you want and whether workers may edit files:

- **If you agree:** Claude may use `crew_edit`. After each edit, Claude compares the worker's diff with what changed, reviews it and tells you.
- **If you don't agree:** Claude never uses `crew_edit`. Workers only read and review, and Claude makes every change itself.

Claude never changes its own sandbox or approval settings in either case.

## Use

Ask Claude for the team:

- "Add CSV export to the report page with the team. Codex proposes it, Copilot reviews it."
- "Ask Codex and Copilot to review my uncommitted changes, then tell me which findings are real."
- "Have the local model summarise this log."

## What it sends

**Pharase Crew asks other companies' coding tools for help, and only after you say yes.** Before every call except `crew_list_workers`, Claude shows you the tool, the worker and every input, and Claude Code still asks for its own approval as well.

| Worker | What goes out | What it may do |
|--------|---------------|----------------|
| Codex | The inputs and the files it reads go to OpenAI | Propose and review; edit listed files only if you agree |
| CodeGPT | The inputs and the files it reads go to CodeGPT and the model provider you chose in it | Propose and review; edit listed files only if you agree |
| GitHub Copilot | The inputs and the files it reads go to GitHub | Propose and review; edit listed files only if you agree |
| Claude in VS Code | The inputs and the files it reads go to Anthropic | Propose and review; edit listed files only if you agree |
| Antigravity | The inputs and the files it reads go to Google | Second opinions; edit listed files only if you agree |
| Ollama | The text Claude sends stays on your computer | Summaries only |

Everything passes through your own server, so what it logs or keeps depends on how you built it. The workers use your own accounts and quota, so use only the ones your employer or client allows. See [PRIVACY.md](PRIVACY.md).

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Claude says it found no crew tools | Check that your MCP server is running, connected to Claude, and names its tools as above |
| A worker asks you to sign in | Open its extension in VS Code yourself and sign in |
| A worker isn't listed | Check that its extension is in VS Code and signed in. Workers other than the six above aren't supported |
| The local model does not answer | Open Ollama yourself. Pharase Crew never opens it for you |

## Support

Questions, bugs and security concerns: [open an issue](https://github.com/Pharase/pharase-crew/issues). Leave out private code and account details.

## License

MIT
