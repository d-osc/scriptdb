const { parentPort } = require('worker_threads');

// Lightweight validation + sanitization worker
// Expects messages: { id, action: 'validate', payload, options }

function shallowValidate(payload, schema, maxDepth = 4, maxNodes = 1000) {
  const out = {};
  let nodes = 0;
  const checkDepth = (obj, depth) => {
    if (depth > maxDepth) return false;
    if (nodes++ > maxNodes) return false;
    if (obj && typeof obj === 'object') {
      for (const k of Object.keys(obj)) {
        const expected = (schema || {})[k];
        if (!expected) continue;
        const val = obj[k];
        if (expected === 'string' && typeof val === 'string') out[k] = val;
        else if (expected === 'number' && typeof val === 'number') out[k] = val;
        else if (expected === 'object' && val && typeof val === 'object') {
          if (depth + 1 <= maxDepth) {
            out[k] = {};
            for (const nk of Object.keys(val)) {
              if ((schema || {})[nk]) out[k][nk] = val[nk];
            }
          }
        }
      }
      return true;
    }
    return false;
  };
  if (!checkDepth(payload, 0)) return {};
  return out;
}

function sanitizeResult(res, opts) {
  const allowedKeys = opts && opts.allowedKeys ? opts.allowedKeys : ['result', 'value', 'items', 'length', 'status', 'message'];
  const maxNodes = opts && opts.maxNodes || 2000;
  const maxDepth = opts && opts.maxDepth || 6;
  const maxString = opts && opts.maxString || 1000;
  let nodes = 0;
  const rec = (input, depth = 0) => {
    if (nodes++ > maxNodes) return '[REDACTED_NODES]';
    if (depth > maxDepth) return '[REDACTED_DEPTH]';
    if (input === null || input === undefined) return input;
    if (typeof input === 'string') {
      if (input.length > maxString) return input.slice(0, maxString) + '...[TRUNC]';
      return input;
    }
    if (typeof input === 'number' || typeof input === 'boolean') return input;
    if (Array.isArray(input)) return input.map((v) => rec(v, depth + 1));
    if (typeof input === 'object') {
      const out = {};
      for (const k of Object.keys(input)) {
        if (allowedKeys.includes(k)) out[k] = rec(input[k], depth + 1);
        else out[k] = '[REDACTED]';
      }
      return out;
    }
    return '[REDACTED]';
  };
  return rec(res, 0);
}

parentPort.on('message', async (m) => {
  if (!m || !m.id) return;
  try {
    if (m.action === 'validate') {
      const allowed = shallowValidate(m.payload, m.options.schema, m.options.maxDepth, m.options.maxNodes);
      parentPort.postMessage({ id: m.id, res: allowed });
      return;
    }
    if (m.action === 'sanitize') {
      const out = sanitizeResult(m.payload, m.options || {});
      parentPort.postMessage({ id: m.id, res: out });
      return;
    }
    parentPort.postMessage({ id: m.id, error: 'unknown action' });
  } catch (e) {
    parentPort.postMessage({ id: m.id, error: (e && e.message) || String(e) });
  }
});
