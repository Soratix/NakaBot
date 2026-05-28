import type { Command } from '../types.js';

import { siteCommand } from './site.js';
import { helpCommand } from './help.js';

export const commands: Command[] = [helpCommand, siteCommand];

export const commandsByName = new Map(commands.map((c) => [c.name, c]));

