import { config } from './config.js';
import { createBot } from './bot.js';
import { commands } from './commands/_registry.js';
import { ensureSchema } from './services/mysql.js';

await ensureSchema();

const client = createBot({ commands });

client.once('ready', () => {
  if (!client.user) return;
  // eslint-disable-next-line no-console
  console.log(`Logged in as ${client.user.tag}`);
});

await client.login(config.token);

