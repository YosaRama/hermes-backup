# DESIGN.md Token Spec Format

> Reference: Google's DESIGN.md spec for describing visual identity to coding agents.

DESIGN.md is an open spec (Apache-2.0, `google-labs-code/design.md`) that combines YAML front matter (machine-readable design tokens) with Markdown body (human-readable rationale).

## Quick Example

```md
---
version: alpha
name: Heritage
description: Architectural minimalism meets journalistic gravitas.
colors:
  primary: "#1A1C1E"
  secondary: "#6C7278"
  tertiary: "#B8422E"
  neutral: "#F7F5F2"
typography:
  h1:
    fontFamily: Public Sans
    fontSize: 3rem
    fontWeight: 700
rounded:
  sm: 4px
  md: 8px
components:
  button-primary:
    backgroundColor: "{colors.tertiary}"
    textColor: "#FFFFFF"
    rounded: "{rounded.sm}"
---

## Colors
- **Primary (#1A1C1E):** Deep ink for headlines.
- **Tertiary (#B8422E):** "Boston Clay" — sole driver for interaction.
```

## CLI Commands

```bash
npx -y @google/design.md lint DESIGN.md
npx -y @google/design.md diff DESIGN.md DESIGN-v2.md
npx -y @google/design.md export --format tailwind DESIGN.md > tailwind.theme.json
npx -y @google/design.md export --format dtcg DESIGN.md > tokens.json
```

## Key Rules

- **Component variants are siblings, not nested:** `button-primary-hover`, not `button-primary.hover`
- **Hex colors must be quoted strings** (`"#1A1C1E"`)
- **Token references use dotted paths:** `{colors.primary}`, not `{primary}`
- **Canonical section order:** Overview → Colors → Typography → Layout → Elevation → Shapes → Components → Do's and Don'ts
- **Section order is enforced** by the linter

## When to Use

Use DESIGN.md when the user wants a formal, machine-readable design token spec file that can be version-controlled and consumed by coding agents. For visual inspiration or layout examples, prefer the main `claude-design` skill. For matching known brand looks, use `popular-web-designs`.

Repo: https://github.com/google-labs-code/design.md (Apache-2.0)
