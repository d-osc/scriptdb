import server from "../../../packages/server/src/index";

// Suppress unhandled rejection warnings for expected auth failures
process.on('unhandledRejection', (reason: any, promise: Promise<any>) => {
  // Only suppress authentication-related errors
  if (reason && typeof reason === 'object' && reason.message) {
    const msg = reason.message;
    if (msg.includes('Authentication failed') || 
        msg.includes('credentials may be required') ||
        msg.includes('no retries configured')) {
      // Silently ignore these expected errors
      return;
    }
  }
  // Log other unhandled rejections normally
  console.error('Unhandled Rejection:', reason);
});

// Start the ScriptDB server
server();
