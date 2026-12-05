'use strict';

const { parseHandshake, HandshakeError } = require('./parseHandshake');
const { buildTask, toSteps, slugify, SCHEMA } = require('./buildTask');

/** Parse handshake text and return a Grok Build task object. */
function handshakeToTask(text, opts) {
  return buildTask(parseHandshake(text), opts);
}

module.exports = { handshakeToTask, parseHandshake, buildTask, toSteps, slugify, HandshakeError, SCHEMA };
