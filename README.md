# Hermes Agent Backup

Portable assets for migrating Hermes Agent between machines.

## What's included

- `skills/` — reusable skill documents (28 skills)
- `memories/` — persistent memory (MEMORY.md + USER.md)
- `config.yaml` — agent configuration
- `SOUL.md` — agent personality
- `cron/` — scheduled cron job definitions

## What's NOT included

- `state.db` — session history (too large for git, copy separately if needed)
- `.env` — API keys and secrets (never commit these)
- `auth.json` — OAuth tokens (device-specific)

## Restore on new machine

```bash
# Clone this repo
git clone git@github.com:YosaRama/hermes-backup.git

# Symlink or copy into ~/.hermes/
ln -s $(pwd)/hermes-backup/skills ~/.hermes/skills
ln -s $(pwd)/hermes-backup/memories ~/.hermes/memories
ln -s $(pwd)/hermes-backup/config.yaml ~/.hermes/config.yaml
ln -s $(pwd)/hermes-backup/SOUL.md ~/.hermes/SOUL.md
ln -s $(pwd)/hermes-backup/cron ~/.hermes/cron
```

Or copy them directly if you prefer not to use symlinks.

## Updating

After learning new skills or updating memories on either machine:

```bash
cd ~/hermes-backup
git add -A
git commit -m "update skills and memories"
git push
```
