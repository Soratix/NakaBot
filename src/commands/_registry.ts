import type { Command } from '../types.js';

import { siteCommand } from './site.js';

export const commands: Command[] = [siteCommand];

export const commandsByName = new Map(commands.map((c) => [c.name, c]));

