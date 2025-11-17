const { parentPort } = require('worker_threads');
const VMModule = require('@scriptdb/vm');
const VM = VMModule && VMModule.VM ? VMModule.VM : VMModule;

let vmInstance = null;

parentPort.on('message', async (msg) => {
  const { id, action, options, payload } = msg;
  try {
    if (action === 'init') {
      vmInstance = new VM(options || {});
      parentPort.postMessage({ id, ok: true });
      return;
    }
    if (action === 'run') {
      if (!vmInstance) throw new Error('vm not initialized');
      const res = await vmInstance.run(payload);
      parentPort.postMessage({ id, res });
      return;
    }
    parentPort.postMessage({ id, error: 'unknown action' });
  } catch (e) {
    parentPort.postMessage({ id, error: (e && e.message) || String(e) });
  }
});
