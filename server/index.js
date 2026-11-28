import { createApp } from './app.js';
import { loadEnvironment } from './config/env.js';
import { loadCafeSettings } from './config/settings.js';
import { connectDatabase, disconnectDatabase } from './db.js';

async function start() {
  let config;
  let settings;
  try {
    config = loadEnvironment();
    settings = loadCafeSettings();
    const database = await connectDatabase(config);
    const app = createApp({ config, settings });
    const server = app.listen(config.PORT, () => {
      console.log(`Café API listening on port ${config.PORT}.`);
      console.log(
        `Database: ${database.type}${database.connected ? ' (connected)' : ' (development JSON)'}`,
      );
    });
    server.once('error', async (error) => {
      console.error(`HTTP server failed to listen: ${error.code || error.name}.`);
      process.exitCode = 1;
      try {
        await disconnectDatabase();
      } catch (disconnectError) {
        console.error(
          `Could not close the database connection after the HTTP server failed (${disconnectError.name || 'Error'}).`,
        );
      }
    });

    let shuttingDown = false;
    const shutdown = (signal) => {
      if (shuttingDown) return;
      shuttingDown = true;
      console.log(`${signal} received; closing the server.`);

      const forceCloseTimer = setTimeout(() => {
        console.error('Graceful shutdown timed out; closing active HTTP connections.');
        server.closeAllConnections();
      }, 10000);
      forceCloseTimer.unref();

      server.close(async (error) => {
        clearTimeout(forceCloseTimer);
        if (error) {
          console.error('HTTP server shutdown failed.');
          process.exitCode = 1;
        }
        try {
          await disconnectDatabase();
        } catch (disconnectError) {
          console.error('MongoDB shutdown failed:', disconnectError.message);
          process.exitCode = 1;
        }
      });
    };

    process.once('SIGINT', () => shutdown('SIGINT'));
    process.once('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('Server startup failed. Verify the server environment and MongoDB availability.');
    if (
      /^(Invalid (server environment|café settings)|MongoDB connection failed)/.test(error.message)
    ) {
      console.error(error.message);
    } else {
      console.error(`Startup error: ${error.name || 'Error'}.`);
    }
    await disconnectDatabase().catch(() => {
      console.error('Could not close the database connection after startup failure.');
    });
    process.exitCode = 1;
  }
}

await start();
