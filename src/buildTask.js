'use strict';

const crypto = require('node:crypto');

const SCHEMA = 'grok-build-task/v1';

function slugify(s, max = 48) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/g, '');
}

const VERBS = 'make|run|package|write|generate|build|test|deploy|publish|create|add|push|ship|verify|check|update|commit';
const VERB_SPLIT = new RegExp('\\s+(?:and|then)\\s+(?=(?:' + VERBS + ')\\b)', 'i');

// Split on , ; or "then" outside parentheses/brackets, then on "and <verb>".
function toSteps(nextAction) {
  const parts = [];
  let depth = 0;
  let buf = '';
  for (const ch of nextAction) {
    if ('([{'.includes(ch)) depth++;
    else if (')]}'.includes(ch)) depth = Math.max(0, depth - 1);
    if (depth === 0 && (ch === ',' || ch === ';')) { parts.push(buf); buf = ''; }
    else buf += ch;
  }
  parts.push(buf);
  return parts
    .flatMap((p) => p.split(VERB_SPLIT))
    .flatMap((p) => p.split(/\s+then\s+/i))
    .map((s) => s.trim().replace(/^(?:and|then)\s+/i, '').replace(/[.\s]+$/, ''))
    .filter(Boolean);
}

/**
 * Build a structured Grok Build task from a parsed handshake.
 * @param {{intent: string, constraints: string[], nextAction: string}} hs
 * @param {{now?: Date, title?: string}} [opts]
 */
function buildTask(hs, opts = {}) {
  if (!hs || !hs.intent || !hs.nextAction || !Array.isArray(hs.constraints)) {
    throw new TypeError('buildTask expects a parsed handshake');
  }
  const now = opts.now instanceof Date ? opts.now : new Date();
  const canonical = JSON.stringify([hs.intent, hs.constraints, hs.nextAction]);
  const hash = crypto.createHash('sha256').update(canonical).digest('hex').slice(0, 12);
  const title = opts.title || hs.intent.split(/[.\n]/)[0].trim();

  return {
    schema: SCHEMA,
    id: `${slugify(title) || 'task'}-${hash}`,
    title,
    intent: hs.intent,
    constraints: hs.constraints,
    next_action: hs.nextAction,
    steps: toSteps(hs.nextAction).map((description, i) => ({ n: i + 1, description, status: 'todo' })),
    acceptance: [
      'All steps completed',
      ...hs.constraints.map((c) => `Respects constraint: ${c}`),
    ],
    created_at: now.toISOString(),
  };
}

module.exports = { buildTask, toSteps, slugify, SCHEMA };
