# NakaBot

Bot Discord modulaire (TypeScript + discord.js) conçu pour être facile à maintenir et à étendre (ajout de nouvelles commandes).

## Setup

1) Installer Node.js (LTS recommandé).

2) Installer les dépendances :

```bash
npm install
```

3) Créer `.env` depuis l'exemple :

```bash
copy .env.example .env
```

Renseigner :
- `DISCORD_TOKEN`
- `DISCORD_CLIENT_ID`
- `DISCORD_GUILD_ID` (recommandé pour des mises à jour rapides des commandes en dev)

4) Déployer les slash commands (serveur de dev) :

```bash
npm run deploy
```

5) Lancer le bot :

```bash
npm run dev
```

## Première fonctionnalité : sites personnels

Commandes :
- `/site add user url [title]`
- `/site remove user`
- `/site list [user]`

Données stockées localement dans `data/sites.json`.

