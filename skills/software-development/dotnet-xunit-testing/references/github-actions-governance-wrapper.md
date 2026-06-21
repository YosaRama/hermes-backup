# GitHub Actions Governance Wrapper Pattern

## Context (Section Secure Org)

Consuming repos call reusable workflows from `wearesection/.github@main` instead of embedding CI/security/quality-gate logic locally.

## Template

```yaml
name: dotnet-governance

on:
  pull_request:
  push:
    branches:
      - develop

permissions:
  contents: read
  actions: read

jobs:
  ci:
    uses: wearesection/.github/.github/workflows/reusable-ci-dotnet.yml@main
    with:
      dotnet_version: '10.0.x'
      working_directory: 'Senoko.Api'
      test_command: 'dotnet test ../Senoko.Tests/Senoko.Tests.csproj'
    secrets: inherit

  security-scan:
    uses: wearesection/.github/.github/workflows/reusable-security-scan.yml@main
    secrets: inherit

  sonarqube-quality-gate:
    needs:
      - ci
    uses: wearesection/.github/.github/workflows/reusable-sonarqube-quality-gate.yml@main
    with:
      sonar_project_key: ${{ vars.SONARQUBE_PROJECT_KEY || '' }}
      sonar_branch: ${{ github.head_ref || github.ref_name }}
    secrets: inherit

  observability-metadata-check:
    uses: wearesection/.github/.github/workflows/reusable-observability-metadata-check.yml@main
    secrets: inherit
```

## Required Repo Files

- `.github/workflows/build.yml` — the governance wrapper
- `.github/observability-metadata.json`:
  ```json
  {
    "service_name": "senoko-backend",
    "team": "catatia",
    "repo_url": "https://github.com/wearesection/senoko-backend"
  }
  ```

## Common Failures

| Symptom | Cause | Fix |
|---------|-------|-----|
| "workflow was not found" | `.github` repo is private and not accessible | Set Actions > Access to "Accessible from repositories in the organization" |
| MSB1003: Specify a project or solution file | `working_directory` doesn't contain .sln/.csproj | Point to subdirectory where solution lives |
| trivy-action version not found | `aquasecurity/trivy-action@0.24.0` is an invalid tag | Check releases page for valid version |
| heredoc delimited by end-of-file | `EOF` delimiter is indented in bash | Unindent to column 0 |
| "internal" visibility requires Enterprise | Org doesn't have Enterprise plan | Use per-repo access setting instead (Settings > Actions > Access) |

## secrets: inherit

All reusable workflow calls should include `secrets: inherit` so org-level secrets (`SONARQUBE_TOKEN`, etc.) flow through without per-repo setup.

## .gitignore additions

```
TestResults/
*.cobertura.xml
*.opencover.xml
.sonarqube/
```
