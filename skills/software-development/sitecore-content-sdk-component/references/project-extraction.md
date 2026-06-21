# Extracting a Starter from the Sitecore Monorepo

When the user wants to take one starter (e.g., `basic-nextjs`) and make it the root project, removing all other examples.

## Pattern

1. **Map both sides**: List root-level files and starter-level files separately
2. **Identify conflicts**: Files that exist in both places (`.gitignore`, `.sitecore/`, `.vscode/`, `.cursor/`, `README.md`, etc.)
3. **Classify each conflict**: Keep root version, keep starter version, or merge

## Execution Steps

```python
# 1. Move starter files to root (skip: node_modules, .next)
# 2. For .gitignore: merge both (set union of entries)
# 3. For .sitecore/: merge (root has schemas/, starter has generated files)
# 4. For .vscode/: merge (keep both settings.json from root + extensions/launch from starter)
# 5. For .cursor/: keep root (has repo-level project-context rules)
# 6. For README.md, eslint, copilot-instructions: starter overwrites root
# 7. Delete examples/ directory entirely
# 8. Remove stray files not belonging to the starter
```

## Files to Preserve at Root

Root-specific files that should NOT be overwritten by starter versions:
- `authoring/` — Sitecore serialization items (shared across starters)
- `local-containers/` — Docker setup
- `sitecore.json` — serialization config
- `xmcloud.build.json` — build config
- `nuget.config`
- `.dockerignore`
- `.github/` — CI/CD
- `.config/`
- `Agents.md`, `CLAUDE.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `SUPPORT.md`, `LICENSE.MD`

## Post-Extraction

- Run `yarn install` at root (node_modules was left behind)
- Verify `yarn dev` works from root
- All scripts in `package.json` should work — they reference relative paths that are now at root
