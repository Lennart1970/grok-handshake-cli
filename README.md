# grok-handshake-cli

Turn a plain-text **handshake** (Intent / Constraint / Next action) into a structured **Grok Build task** JSON.
Zero dependencies. Node >= 18. MIT.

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

## Handshake format

```
Intent: working CLI that turns a plain-text handshake into a structured Grok Build task JSON
Constraint: MIT license, zero dependencies, public data only, open-source, Node >=18
Next action: generate all working files, make sure tests pass, and package everything as a downloadable tar.gz
```

- Labels are case-insensitive. Aliases: `Goal` = Intent, `Constraints` = Constraint, `Next` = Next action.
- Separators `:`, `=` or `-` all work.
- Lines without a label continue the previous field.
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
