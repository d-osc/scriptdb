const { parentPort } = require('worker_threads');
const bcrypt = require('bcryptjs');

parentPort.on('message', async (msg) => {
  const { id, password, hash } = msg;
  try {
    const ok = await bcrypt.compare(password, hash);
    parentPort.postMessage({ id, ok });
  } catch (e) {
    parentPort.postMessage({ id, error: (e && e.message) || String(e) });
  }
});
