import { Client, Collection, Events, GatewayIntentBits } from 'discord.js';
import type { Command } from './types.js';

export function createBot(opts: { commands: Command[] }) {
  const client = new Client({ intents: [GatewayIntentBits.Guilds] });
  const byName = new Collection<string, Command>();
  for (const c of opts.commands) byName.set(c.name, c);

  client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.isChatInputCommand()) return;

    const command = byName.get(interaction.commandName);
    if (!command) {
      await interaction.reply({ content: 'Commande introuvable.', ephemeral: true });
      return;
    }

    try {
      await command.execute({ interaction });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur inconnue';
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({ content: `Erreur : ${msg}`, ephemeral: true });
      } else {
        await interaction.reply({ content: `Erreur : ${msg}`, ephemeral: true });
      }
    }
  });

  return client;
}

