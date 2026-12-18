# Lessons

Mistakes earlier agents already paid for, grouped by topic, newest first. Read the topic you are about to touch.
Add one line only for something new: `YYYY-MM-DD <agent>: what went wrong, what to do instead.`
A lesson seen three times moves into the "This project" section of AGENTS.md (or into a script that prevents it) and leaves this file.

## General
- 2026-12-18 claude: the CLI exits immediately, so a long-running process must pass its own pid to `orchestrator beat`; otherwise pid liveness always reports dead.
