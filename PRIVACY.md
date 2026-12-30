# Privacy

Pharase Crew has no server of its own on the internet, no analytics and no tracking, and its author receives nothing.

The plugin includes a small local server that runs on your computer. When you approve a plan, it starts the worker programs you have, signed in with your own accounts. The task text Claude writes, and the project files that worker reads, go to that worker's company:

| Worker | Company | Policy |
|--------|---------|--------|
| Codex | OpenAI | https://openai.com/policies/privacy-policy |
| GitHub Copilot | GitHub | https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement |
| Antigravity | Google | https://policies.google.com/privacy |
| CodeGPT | CodeGPT, and the model provider you choose in it | Their own policies |
| Second Claude account | Anthropic | https://www.anthropic.com/legal |
| Local model (Ollama) | None. It stays on your computer, unless `OLLAMA_URL` or an Ollama cloud model points elsewhere | https://ollama.com/privacy |

Those companies decide how long they keep it. A worker may read other files in the project than the ones Claude names, within its own read-only or edit mode.

The local server refuses to point a worker at files that look like keys or passwords, such as `.env` or `*.pem`, and it never logs or sends account details. It keeps only quota notes on your computer: the second Claude account's last known limits and a count of CodeGPT jobs, in the plugin's data folder.

Questions: https://github.com/Pharase/pharase-crew/issues
