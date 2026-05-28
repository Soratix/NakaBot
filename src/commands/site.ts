import { SlashCommandBuilder } from 'discord.js';
import type { Command } from '../types.js';
import { SitesService } from '../services/sites-service.js';

const sites = new SitesService();

function formatSite(s: { url: string; title?: string }): string {
  return `${s.title ? `**${s.title}** — ` : ''}${s.url}`;
}

function escapeMarkdown(text: string): string {
  // Minimal escaping so names don't accidentally format as markdown.
  return text.replace(/([\\`*_~|>])/g, '\\$1');
}

async function resolveDisplayNameNoPing(opts: {
  guild: NonNullable<import('discord.js').ChatInputCommandInteraction['guild']>;
  userId: string;
  cache: Map<string, string>;
}): Promise<string> {
  const cached = opts.cache.get(opts.userId);
  if (cached) return cached;

  try {
    const member = await opts.guild.members.fetch(opts.userId);
    const name = escapeMarkdown(member.displayName || member.user.username || opts.userId);
    opts.cache.set(opts.userId, name);
    return name;
  } catch {
    const fallback = `User ${opts.userId}`;
    opts.cache.set(opts.userId, fallback);
    return fallback;
  }
}

function normalizeHttpUrl(raw: string): string | null {
  const input = raw.trim();
  if (input.length === 0) return null;

  try {
    // Accept full URLs like https://example.com
    const u = new URL(input);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u.toString();
  } catch {
    // Accept bare domains like example.com (assume https)
    // Reject strings with spaces or obvious URL parts but no scheme (e.g. "http:/x").
    if (/\s/.test(input)) return null;
    if (input.includes('://')) return null;
    try {
      const u = new URL(`https://${input}`);
      return u.toString();
    } catch {
      return null;
    }
  }
}

export const siteCommand: Command = {
  name: 'site',
  data: new SlashCommandBuilder()
    .setName('site')
    .setDescription('Gérer les sites personnels des membres')
    .addSubcommand((sc) =>
      sc
        .setName('add')
        .setDescription("Ajouter ou mettre à jour un site (plusieurs sites par membre)")
        .addUserOption((o) => o.setName('user').setDescription('Membre').setRequired(true))
        .addStringOption((o) => o.setName('url').setDescription('URL du site').setRequired(true))
        .addStringOption((o) => o.setName('title').setDescription('Titre/label (optionnel)').setRequired(false))
    )
    .addSubcommand((sc) =>
      sc
        .setName('remove')
        .setDescription('Supprimer un site (ou tous les sites)')
        .addUserOption((o) => o.setName('user').setDescription('Membre').setRequired(true))
        .addStringOption((o) =>
          o
            .setName('url')
            .setDescription("Optionnel : supprimer uniquement cette URL (sinon supprime tout pour ce membre)")
            .setRequired(false)
        )
    )
    .addSubcommand((sc) =>
      sc
        .setName('list')
        .setDescription('Lister les sites')
        .addUserOption((o) => o.setName('user').setDescription('Optionnel : uniquement ce membre').setRequired(false))
    ),

  async execute({ interaction }) {
    const sub = interaction.options.getSubcommand();

    if (!interaction.guildId) {
      await interaction.reply({ content: 'Cette commande doit être utilisée dans un serveur.', ephemeral: true });
      return;
    }

    if (sub === 'add') {
      const user = interaction.options.getUser('user', true);
      const urlInput = interaction.options.getString('url', true);
      const url = normalizeHttpUrl(urlInput);
      const title = interaction.options.getString('title')?.trim() || undefined;

      if (!url) {
        await interaction.reply({
          content: 'Merci de fournir un site valide (ex: `https://soratix.fr` ou `soratix.fr`).',
          ephemeral: true
        });
        return;
      }

      const { site, created } = await sites.upsertSite({
        guildId: interaction.guildId,
        userId: user.id,
        url,
        title,
        updatedByUserId: interaction.user.id
      });

      await interaction.reply({
        content: `${created ? 'Ajouté' : 'Mis à jour'} pour ${user.username} : ${formatSite(site)}`
      });
      return;
    }

    if (sub === 'remove') {
      const user = interaction.options.getUser('user', true);
      const urlInput = interaction.options.getString('url')?.trim();
      const url = urlInput ? normalizeHttpUrl(urlInput) : undefined;

      if (urlInput && !url) {
        await interaction.reply({
          content: 'Merci de fournir un site valide à supprimer (ex: `https://soratix.fr` ou `soratix.fr`).',
          ephemeral: true
        });
        return;
      }

      const { removedCount } = await sites.removeSite({
        guildId: interaction.guildId,
        userId: user.id,
        url: url ?? undefined
      });
      await interaction.reply({
        content:
          removedCount > 0
            ? url
              ? `Supprimé pour ${user.username} : ${url}`
              : `Supprimé ${removedCount} site(s) pour ${user.username}.`
            : url
              ? `Aucun site correspondant pour ${user.username} : ${url}`
              : `Aucun site enregistré pour ${user.username}.`,
        ephemeral: removedCount === 0
      });
      return;
    }

    if (sub === 'list') {
      const user = interaction.options.getUser('user');

      if (user) {
        const list = await sites.getSites({ guildId: interaction.guildId, userId: user.id });
        await interaction.reply({
          content:
            list.length > 0
              ? `Sites de ${user.username} :\n${list.map((s) => `- ${formatSite(s)}`).join('\n')}`
              : `Aucun site enregistré pour ${user.username}.`,
          ephemeral: list.length === 0
        });
        return;
      }

      const all = await sites.listAll({ guildId: interaction.guildId });
      if (all.length === 0) {
        await interaction.reply({ content: 'Aucun site enregistré pour le moment.' });
        return;
      }

      if (!interaction.guild) {
        await interaction.reply({
          content: 'Cette commande doit être utilisée dans un serveur pour afficher les noms des membres.',
          ephemeral: true
        });
        return;
      }

      const nameCache = new Map<string, string>();

      const lines = all
        .sort((a, b) => a.userId.localeCompare(b.userId))
        .flatMap(({ userId, sites: list }) => {
          const whoPromise = resolveDisplayNameNoPing({ guild: interaction.guild!, userId, cache: nameCache });
          return list.map((s) => ({ whoPromise, site: s }));
        });

      const rendered = await Promise.all(
        lines.map(async ({ whoPromise, site }) => `- ${await whoPromise}: ${formatSite(site)}`)
      );

      await interaction.reply({ content: `Sites enregistrés :\n${rendered.join('\n')}` });
      return;
    }

    await interaction.reply({ content: 'Sous-commande inconnue.', ephemeral: true });
  }
};

