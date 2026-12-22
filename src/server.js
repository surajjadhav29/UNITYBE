const app = require('./app');
const { connectDB } = require('./config/db');
const { port } = require('./config/env');

async function start() {
  try {
    await connectDB();
    app.listen(port, () => {
      console.log(`[server] Listening on port ${port}`);
    });
  } catch (error) {
    console.error('[server] Failed to start');
    console.error(error);
    process.exit(1);
  }
}

start();