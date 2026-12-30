# Pharase Crew

Claude as the lead of a team. Claude asks the coding tools you already use in VS Code for reviews, bug hunts, test proposals, explanations and summaries. They only read and answer. Claude checks every answer and makes every change itself.

| Member | Role |
|--------|------|
| **Claude** | Plans, checks every answer, makes all changes, talks to you |
| **Codex**, **CodeGPT**, **GitHub Copilot**, **Claude in VS Code** | Review changes, find bugs, propose tests, explain code |
| **Antigravity** | Second opinions on bugs and code |
| **Local model** (Ollama) | Summaries of files, on your computer |

## What you need

Pharase Crew is written instructions for Claude only. It doesn't include a server, gives no default address and doesn't set anything up for you. To use it, you bring:

- **A local MCP server that you build and run yourself**, connected to Claude, with the six crew tools below. Pharase Crew uses only these tools and no others, even if your server has more.
- **The workers, each added to VS Code as its extension and signed in with your own account, before you use this plugin.** Pharase Crew has been tested only with these six, and works only with them: [Codex](https://developers.openai.com/codex/ide), [CodeGPT](https://github.com/JudiniLabs/code-gpt-docs), [Antigravity](https://antigravity.google), [GitHub Copilot](https://code.visualstudio.com/docs/copilot/setup), [Claude](https://code.claude.com/docs/en/vs-code) and [Ollama](https://docs.ollama.com/integrations/vscode).
- **A Claude app that can use local MCP servers**, such as Claude Code.

Every worker and tool is optional. If Claude finds none of the crew tools, it tells you once and does the work itself.

## The crew tools

Your server should provide exactly these six tools, with these names and inputs. Each one does one set job. None of them takes free text, a request, a command or code, and none of them changes a file.

| Tool | Inputs | Its one job |
|------|--------|-------------|
| `crew_list_workers` | none | Says which of the six workers are set up and signed in |
| `crew_review_changes` | `worker`, `files` | Reviews the uncommitted changes in the listed files and returns findings with file and line |
| `crew_find_bugs` | `worker`, `files` | Reads the listed files and returns likely bugs with file and line |
| `crew_write_tests` | `worker`, `files` | Reads the listed files and returns proposed tests for them as a unified diff |
| `crew_explain_code` | `worker`, `files` | Reads the listed files and returns a plain explanation of what they do |
| `crew_summarize_file` | `files` | The local Ollama model reads the listed files and returns a short summary |

- `worker` is one of `codex`, `codegpt`, `antigravity`, `copilot`, `claude` or `ollama`.
- `files` is a list of up to 20 paths inside the project you have open.

For the safest setup, have your server start each worker in its read-only or plan mode, and refuse any path outside the open project.

## Where the workers run

**The workers run outside Claude's sandbox.** They are programs on your own computer, started by your server with your own accounts, so Claude's sandbox and approval prompts don't cover what they do there. The first time you ask for the team in a session, Claude tells you this and asks whether you agree and which workers you want. If you don't agree, Claude uses no crew tool and does the work itself. Claude never changes its own sandbox or approval settings.

## Use

Ask Claude for the team:

- "Have Codex and Copilot review my uncommitted changes, then tell me which findings are real."
- "Ask CodeGPT to find bugs in the report page, and Antigravity for a second opinion."
- "Have the local model summarise this log."

## What it sends

**Pharase Crew asks other companies' coding tools for help, and only after you say yes.** Before every call except `crew_list_workers`, Claude shows you the tool, the worker and the files, and Claude Code still asks for its own approval as well.

| Worker | What goes out |
|--------|---------------|
| Codex | The listed files go to OpenAI |
| CodeGPT | The listed files go to CodeGPT and the model provider you chose in it |
| Antigravity | The listed files go to Google |
| GitHub Copilot | The listed files go to GitHub |
| Claude in VS Code | The listed files go to Anthropic |
| Ollama | The listed files stay on your computer |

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
