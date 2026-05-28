import type {
  ChatInputCommandInteraction,
  RESTPostAPIChatInputApplicationCommandsJSONBody,
  SlashCommandBuilder,
  SlashCommandSubcommandsOnlyBuilder
} from 'discord.js';

export type SlashCommandData =
  | SlashCommandBuilder
  | SlashCommandSubcommandsOnlyBuilder
  | RESTPostAPIChatInputApplicationCommandsJSONBody;

export type CommandContext = {
  interaction: ChatInputCommandInteraction;
};

export type Command = {
  name: string;
  data: SlashCommandData;
  execute(ctx: CommandContext): Promise<void>;
};

