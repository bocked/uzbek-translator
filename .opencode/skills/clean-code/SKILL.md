---
name: clean-code
description: Use when writing or refactoring JavaScript in this project, to keep code small, readable and consistent with what already exists.
---
- Follow the naming and file layout already in the repo.
- Small functions, early returns, clear names. Keep conversion logic separate from DOM code.
- No speculative abstractions, unused helpers or "just in case" options.
- Comments explain why, never restate the code. No emoji or banner comments.
- Do not wrap everything in try/catch. Handle errors where the user can be told something useful; never swallow them.
- Use textContent for user data; escape anything placed in HTML.
- No leftover console.log, dead code or TODOs.
- Do not reformat or rewrite files unrelated to the task.
- Before finishing: run the tests, then review the diff line by line.
