import { SlashCommandBuilder } from 'discord.js';
import type { Command } from '../types.js';
import { commands } from './_registry.js';

type CmdJson = {
  name: string;
  description?: string;
  options?: Array<{
    type: number;
    name: string;
    description?: string;
    options?: Array<{
      type: number;
      name: string;
      description?: string;
    }>;
  }>;
};

function toCmdJson(c: Command): CmdJson {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const d: any = c.data;
  return typeof d?.toJSON === 'function' ? (d.toJSON() as CmdJson) : (d as CmdJson);
}

function renderHelp(): string {
  const parts: string[] = [];
  parts.push('**Commandes disponibles**');

  const list = [...commands]
    .map((c) => toCmdJson(c))
    .sort((a, b) => a.name.localeCompare(b.name));

  for (const cmd of list) {
    const desc = cmd.description ? ` — ${cmd.description}` : '';
    parts.push(`\n### \`/${cmd.name}\`${desc}`);

    const subcommands = (cmd.options ?? []).filter((o) => o.type === 1); // 1 = SUB_COMMAND
    if (subcommands.length > 0) {
      for (const sc of subcommands) {
        const scDesc = sc.description ? ` — ${sc.description}` : '';
        parts.push(`- \`/${cmd.name} ${sc.name}\`${scDesc}`);
      }
      continue;
    }

    // No subcommands: show a single line
    parts.push(`- \`/${cmd.name}\`${desc}`);
  }

  return parts.join('\n');
}

export const helpCommand: Command = {
  name: 'help',
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription("Afficher l'aide et la liste des commandes"),

  async execute({ interaction }) {
    const text = renderHelp();

    // Avoid exceeding Discord 2000 char limit
    const chunks: string[] = [];
    let current = '';
    for (const line of text.split('\n')) {
      const next = current.length === 0 ? line : `${current}\n${line}`;
      if (next.length > 1900) {
        chunks.push(current);
        current = line;
      } else {
        current = next;
      }
    }
    if (current.length > 0) chunks.push(current);

    await interaction.reply({ content: chunks[0] ?? 'Aucune commande disponible.', ephemeral: true });
    for (const chunk of chunks.slice(1)) {
      await interaction.followUp({ content: chunk, ephemeral: true });
    }
  }
};

