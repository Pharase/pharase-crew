# Privacy

Pharase Crew is a set of written instructions for Claude. It has no server, no analytics and no tracking, and its author receives nothing.

When you use the team and say yes, Claude calls one of the crew tools named in the README. Its inputs, and the project files that worker reads, go through the local MCP server that you set up yourself, and then through that worker, signed in with your account, to:

| Worker | Company | Policy |
|--------|---------|--------|
| Codex | OpenAI | https://openai.com/policies/privacy-policy |
| CodeGPT | CodeGPT, and the model provider you choose in it | Their own policies |
| GitHub Copilot | GitHub | https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement |
| Antigravity | Google | https://policies.google.com/privacy |
| Claude in VS Code | Anthropic | https://www.anthropic.com/legal |
| Local model | None. It stays on your computer, unless you choose an Ollama cloud model | https://ollama.com/privacy |

Those companies decide how long they keep it. Claude asks you every time before it calls one of them. What your own MCP server keeps is up to how you built it.

The plugin itself keeps nothing.

Questions: https://github.com/Pharase/pharase-crew/issues
