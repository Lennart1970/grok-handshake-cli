#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { handshakeToTask, HandshakeError } = require('./index');

const HELP = `grok-handshake - turn a plain-text handshake into a Grok Build task JSON

Usage:
  grok-handshake [file] [options]
  cat handshake.txt | grok-handshake

Options:
  -o, --out <file>    Write JSON to file instead of stdout
  -t, --title <text>  Override the task title
      --compact       Single-line JSON (default: pretty)
  -h, --help          Show help
  -v, --version       Show version

Handshake format:
  Intent: <what to build>
  Constraint: <comma or semicolon separated constraints>
  Next action: <what to do next>

Exit codes: 0 ok, 1 invalid handshake, 2 usage or I/O error`;

function parseArgs(argv) {
  const a = { file: null, out: null, title: null, compact: false, help: false, version: false };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (x === '-h' || x === '--help') a.help = true;
    else if (x === '-v' || x === '--version') a.version = true;
    else if (x === '--compact') a.compact = true;
    else if (x === '-o' || x === '--out') a.out = argv[++i];
    else if (x === '-t' || x === '--title') a.title = argv[++i];
    else if (x.startsWith('-') && x !== '-') throw new Error(`Unknown option: ${x}`);
    else if (!a.file) a.file = x;
    else throw new Error(`Unexpected argument: ${x}`);
  }
  if ((a.out === undefined) || (a.title === undefined)) throw new Error('Option is missing its value');
  return a;
}

function readStdin() {
  return new Promise((resolve, reject) => {
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (c) => (data += c));
    process.stdin.on('end', () => resolve(data));
    process.stdin.on('error', reject);
  });
}

async function main(argv = process.argv.slice(2)) {
  let args;
  try {
    args = parseArgs(argv);
  } catch (e) {
    process.stderr.write(`error: ${e.message}\n\n${HELP}\n`);
    return 2;
  }
  if (args.help) { process.stdout.write(HELP + '\n'); return 0; }
  if (args.version) {
    const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
    process.stdout.write(pkg.version + '\n');
    return 0;
  }

  let text;
  try {
    if (args.file && args.file !== '-') text = fs.readFileSync(args.file, 'utf8');
    else if (process.stdin.isTTY) { process.stderr.write(HELP + '\n'); return 2; }
    else text = await readStdin();
  } catch (e) {
    process.stderr.write(`error: ${e.message}\n`);
    return 2;
  }

  let task;
  try {
    task = handshakeToTask(text, { title: args.title || undefined });
  } catch (e) {
    if (e instanceof HandshakeError) {
      process.stderr.write(JSON.stringify({ error: e.message, missing: e.missing }) + '\n');
      return 1;
    }
    throw e;
  }

  const json = JSON.stringify(task, null, args.compact ? 0 : 2) + '\n';
  try {
    if (args.out) fs.writeFileSync(args.out, json);
    else process.stdout.write(json);
  } catch (e) {
    process.stderr.write(`error: ${e.message}\n`);
    return 2;
  }
  return 0;
}

if (require.main === module) {
  main().then((code) => { process.exitCode = code; });
}

module.exports = { main, parseArgs };
