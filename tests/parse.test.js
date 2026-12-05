'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const { parseHandshake, buildTask, handshakeToTask, HandshakeError, SCHEMA } = require('../src/index');

const CLI = path.join(__dirname, '..', 'src', 'cli.js');
const SAMPLE = [
  'Intent: working CLI that turns a handshake into task JSON',
  'Constraint: MIT license, zero dependencies; Node >=18',
  'Next action: write the files, run the tests and package as tar.gz',
].join('\n');

test('parses the three fields', () => {
  const hs = parseHandshake(SAMPLE);
  assert.equal(hs.intent, 'working CLI that turns a handshake into task JSON');
  assert.deepEqual(hs.constraints, ['MIT license', 'zero dependencies', 'Node >=18']);
  assert.equal(hs.nextAction, 'write the files, run the tests and package as tar.gz');
});

test('labels are case-insensitive and accept aliases', () => {
  const hs = parseHandshake('INTENT - a\nconstraints: b\nNEXT: c');
  assert.equal(hs.intent, 'a');
  assert.deepEqual(hs.constraints, ['b']);
  assert.equal(hs.nextAction, 'c');
});

test('multi-line fields and bullet constraints', () => {
  const hs = parseHandshake('Intent: build\n  a tool\nConstraint:\n- MIT\n- no deps\nNext action: ship it');
  assert.equal(hs.intent, 'build a tool');
  assert.deepEqual(hs.constraints, ['MIT', 'no deps']);
});

test('handles CRLF line endings', () => {
  const hs = parseHandshake(SAMPLE.replace(/\n/g, '\r\n'));
  assert.equal(hs.constraints.length, 3);
});

test('throws HandshakeError listing missing fields', () => {
  assert.throws(() => parseHandshake('Intent: x'), (e) => {
    assert.ok(e instanceof HandshakeError);
    assert.deepEqual(e.missing, ['constraint', 'nextAction']);
    return true;
  });
  assert.throws(() => parseHandshake(''), HandshakeError);
  assert.throws(() => parseHandshake(null), HandshakeError);
});

test('buildTask produces a structured, deterministic task', () => {
  const now = new Date('2026-12-05T08:00:00Z');
  const a = buildTask(parseHandshake(SAMPLE), { now });
  const b = buildTask(parseHandshake(SAMPLE), { now });
  assert.deepEqual(a, b);
  assert.equal(a.schema, SCHEMA);
  assert.match(a.id, /^working-cli-that-turns-a-handshake-into-task-jso-[0-9a-f]{12}$/);
  assert.equal(a.created_at, '2026-12-05T08:00:00.000Z');
  assert.deepEqual(a.steps.map((s) => s.description), ['write the files', 'run the tests', 'package as tar.gz']);
  assert.equal(a.acceptance.length, 1 + a.constraints.length);
});

test('handshakeToTask honours title override', () => {
  assert.equal(handshakeToTask(SAMPLE, { title: 'Custom' }).title, 'Custom');
});

test('buildTask rejects bad input', () => {
  assert.throws(() => buildTask({}), TypeError);
});

test('CLI reads stdin and prints JSON', () => {
  const out = execFileSync(process.execPath, [CLI, '--compact'], { input: SAMPLE, encoding: 'utf8' });
  const task = JSON.parse(out);
  assert.equal(task.schema, SCHEMA);
  assert.equal(out.trim().split('\n').length, 1);
});

test('CLI reads a file', () => {
  const file = path.join(__dirname, '..', 'examples', 'handshake.txt');
  const task = JSON.parse(execFileSync(process.execPath, [CLI, file], { encoding: 'utf8' }));
  assert.ok(task.constraints.includes('zero dependencies'));
});

test('CLI exits 1 with JSON error on invalid handshake', () => {
  const r = spawnSync(process.execPath, [CLI], { input: 'Intent: only', encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.deepEqual(JSON.parse(r.stderr).missing, ['constraint', 'nextAction']);
});

test('CLI exits 2 on unknown option', () => {
  const r = spawnSync(process.execPath, [CLI, '--nope'], { input: '', encoding: 'utf8' });
  assert.equal(r.status, 2);
});

test('steps ignore commas inside parentheses', () => {
  const { toSteps } = require('../src/index');
  assert.deepEqual(
    toSteps('generate all files (package.json, LICENSE, src/cli.js), make sure tests pass, and package as tar.gz'),
    ['generate all files (package.json, LICENSE, src/cli.js)', 'make sure tests pass', 'package as tar.gz']
  );
});
