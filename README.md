# grok-handshake-cli

## What is this?

A zero-dependency CLI that turns a plain-text handshake into structured JSON for Grok Build.

The handshake is three labeled fields:

```
@grok handshake
Intent: <what you want>
Constraint: <limits>
Next action: <what should happen next>
```

This replaces harnesses, plugins, and middle layers with pure intention.

## Why

Most agent tools add complexity. This keeps the interface to three fields so the intent stays clear and the interaction stays noise-free.

## Example

```bash
echo '@grok handshake
Intent: create a public CLI that parses handshakes
Constraint: MIT, zero dependencies, public data only
Next action: generate the code and repo' | node src/cli.js
```

## Recognition rule

A message is a handshake when it contains "handshake" (case-insensitive) and the three labeled fields: Intent, Constraint, and Next action.

## Install

```sh
npm install -g grok-handshake-cli   # once published
# or from a clone
git clone https://github.com/<you>/grok-handshake-cli && cd grok-handshake-cli && npm link
```

## Usage

```sh
grok-handshake examples/handshake.txt
cat handshake.txt | grok-handshake --compact
grok-handshake handshake.txt -o task.json -t "My task"
```

Options: `-o/--out <file>`, `-t/--title <text>`, `--compact`, `-h/--help`, `-v/--version`.
Exit codes: `0` ok, `1` invalid handshake (JSON error on stderr), `2` usage or I/O error.

## Parsing details

- Labels are case-insensitive. Aliases: `Goal` = Intent, `Constraints` = Constraint, `Next` = Next action.
- Separators `:`, `=` or `-` all work.
- Lines without a label continue the previous field; other lines (like `@grok handshake`) are ignored.
- Constraints split on commas, semicolons, newlines or bullets.

## Output

```json
{
  "schema": "grok-build-task/v1",
  "id": "working-cli-that-turns-a-plain-text-handshake-in-<hash12>",
  "title": "working CLI that turns a plain-text handshake into a structured Grok Build task JSON",
  "intent": "...",
  "constraints": ["MIT license", "zero dependencies", "public data only", "open-source", "Node >=18"],
  "next_action": "...",
  "steps": [
    { "n": 1, "description": "generate all working files", "status": "todo" },
    { "n": 2, "description": "make sure tests pass", "status": "todo" },
    { "n": 3, "description": "package everything as a downloadable tar.gz", "status": "todo" }
  ],
  "acceptance": ["All steps completed", "Respects constraint: MIT license", "..."],
  "created_at": "2026-12-05T08:00:00.000Z"
}
```

`id` is a slug of the title (max 48 chars) plus a SHA-256 prefix of the handshake content, so the same handshake always gets the same id.

## Library

```js
const { handshakeToTask, parseHandshake, buildTask } = require('grok-handshake-cli');
const task = handshakeToTask(text);
```

## Test

```sh
npm test
```

## License

MIT
