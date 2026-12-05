'use strict';

// Recognised field labels (case-insensitive) mapped to canonical keys.
const LABELS = {
  intent: 'intent',
  goal: 'intent',
  constraint: 'constraint',
  constraints: 'constraint',
  'next action': 'nextAction',
  'next actions': 'nextAction',
  next: 'nextAction',
};

const LABEL_RE = new RegExp(
  '^\\s*(?:[-*]\\s*)?(' +
    Object.keys(LABELS)
      .sort((a, b) => b.length - a.length)
      .map((l) => l.replace(/ /g, '\\s+'))
      .join('|') +
    ')\\s*[:=-]\\s*(.*)$',
  'i'
);

class HandshakeError extends Error {
  constructor(message, missing = []) {
    super(message);
    this.name = 'HandshakeError';
    this.missing = missing;
  }
}

function splitList(value) {
  return value
    .split(/[,;\n]/)
    .map((s) => s.replace(/^\s*[-*]\s*/, '').trim())
    .filter(Boolean);
}

/**
 * Parse a plain-text handshake.
 * Lines without a label continue the previous field.
 * @param {string} text
 * @returns {{intent: string, constraints: string[], nextAction: string, raw: object}}
 */
function parseHandshake(text) {
  if (typeof text !== 'string' || !text.trim()) {
    throw new HandshakeError('Handshake text is empty', ['intent', 'constraint', 'nextAction']);
  }
  const fields = { intent: [], constraint: [], nextAction: [] };
  let current = null;

  for (const line of text.replace(/\r\n?/g, '\n').split('\n')) {
    const m = line.match(LABEL_RE);
    if (m) {
      current = LABELS[m[1].toLowerCase().replace(/\s+/g, ' ')];
      if (m[2].trim()) fields[current].push(m[2].trim());
    } else if (current && line.trim()) {
      fields[current].push(line.trim());
    }
  }

  const missing = Object.keys(fields).filter((k) => fields[k].length === 0);
  if (missing.length) {
    throw new HandshakeError('Handshake is missing field(s): ' + missing.join(', '), missing);
  }

  return {
    intent: fields.intent.join(' '),
    constraints: splitList(fields.constraint.join('\n')),
    nextAction: fields.nextAction.join(' '),
    raw: {
      intent: fields.intent.join('\n'),
      constraint: fields.constraint.join('\n'),
      nextAction: fields.nextAction.join('\n'),
    },
  };
}

module.exports = { parseHandshake, HandshakeError };
