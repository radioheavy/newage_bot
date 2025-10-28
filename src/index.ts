import { server } from './server.js';

server.start().catch((error) => {
  console.error('Failed to start application:', error);
  process.exit(1);
});
