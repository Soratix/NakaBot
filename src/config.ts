import 'dotenv/config';

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required env var: ${name}`);
  return v;
}

function optional(name: string): string | undefined {
  const v = process.env[name];
  return v && v.length > 0 ? v : undefined;
}

function requireSnowflake(name: string, value: string): string {
  const v = value.trim();
  // Discord IDs are numeric snowflakes; commonly 17-19 digits.
  if (!/^\d{17,20}$/.test(v)) {
    throw new Error(`Invalid ${name}: expected a numeric Discord ID (snowflake).`);
  }
  return v;
}

export const config = {
  token: required('DISCORD_TOKEN'),
  clientId: requireSnowflake(
    'DISCORD_CLIENT_ID',
    optional('DISCORD_CLIENT_ID') ?? optional('DISCORD_APPLICATION_ID') ?? required('DISCORD_CLIENT_ID')
  ),
  guildId: requireSnowflake('DISCORD_GUILD_ID', required('DISCORD_GUILD_ID'))
};