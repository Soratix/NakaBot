import { REST, Routes } from 'discord.js';
import { config } from './config.js';
import { commands } from './commands/_registry.js';

const rest = new REST({ version: '10' }).setToken(config.token);

const body = commands.map((c) => {
  // SlashCommandBuilder has toJSON; plain objects are already JSON.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return typeof (c.data as any).toJSON === 'function' ? (c.data as any).toJSON() : c.data;
});

await rest.put(Routes.applicationGuildCommands(config.clientId, config.guildId), { body });
// eslint-disable-next-line no-console
console.log(`${body.length} commande(s) déployée(s) sur le serveur.`);

