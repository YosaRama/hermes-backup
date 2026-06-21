# GitHub Actions + SonarQube Workflow Template

Complete workflow for .NET backend with build, test, coverage, and SonarQube analysis.

```yaml
name: Build

on:
  push:
    branches:
      - develop
  pull_request:
    types: [opened, synchronize, reopened]

jobs:
  build:
    name: Build and analyze
    runs-on: windows-latest

    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - name: Setup .NET SDK
        uses: actions/setup-dotnet@v4
        with:
          dotnet-version: '10.0.x'

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          java-version: 17
          distribution: "zulu"

      - name: Cache SonarQube packages
        uses: actions/cache@v4
        with:
          path: ${{ runner.temp }}\cache
          key: ${{ runner.os }}-sonar
          restore-keys: ${{ runner.os }}-sonar

      - name: Cache SonarQube scanner
        id: cache-sonar-scanner
        uses: actions/cache@v4
        with:
          path: ${{ runner.temp }}\scanner
          key: ${{ runner.os }}-sonar-scanner
          restore-keys: ${{ runner.os }}-sonar-scanner

      - name: Install SonarQube scanner
        if: steps.cache-sonar-scanner.outputs.cache-hit != 'true'
        shell: powershell
        run: |
          New-Item -Path ${{ runner.temp }}\scanner -ItemType Directory
          dotnet tool update dotnet-sonarscanner --tool-path ${{ runner.temp }}\scanner

      - name: SonarQube Begin
        shell: powershell
        env:
          SONAR_TOKEN: ${{ secrets.SONAR_TOKEN }}
          SONAR_HOST_URL: ${{ secrets.SONAR_HOST_URL }}
          SONAR_PROJECT_KEY: ${{ secrets.SONAR_PROJECT_KEY }}
        run: |
          ${{ runner.temp }}\scanner\dotnet-sonarscanner begin `
            /k:"$env:SONAR_PROJECT_KEY" `
            /d:sonar.token="$env:SONAR_TOKEN" `
            /d:sonar.host.url="$env:SONAR_HOST_URL" `
            /d:sonar.cs.opencover.reportsPaths="Project.Tests\TestResults\coverage.opencover.xml" `
            /d:sonar.cpd.exclusions="Project.Tests\**"

      - name: Build
        shell: powershell
        run: dotnet build Project.Api/Project.Api.sln

      - name: Test
        shell: powershell
        run: dotnet test Project.Tests/Project.Tests.csproj

      - name: SonarQube End
        shell: powershell
        env:
          SONAR_TOKEN: ${{ secrets.SONAR_TOKEN }}
        run: |
          ${{ runner.temp }}\scanner\dotnet-sonarscanner end /d:sonar.token="$env:SONAR_TOKEN"
```

## Key Points

- **Windows runner** (`windows-latest`) — SonarQube scanner tool is cached per-OS. If switching to `ubuntu-latest`, update cache keys and use forward-slashed paths.
- **Coverage path uses backslashes** — `Project.Tests\TestResults\coverage.opencover.xml`. On Linux runners, change to forward slashes: `Project.Tests/TestResults/coverage.opencover.xml`.
- **CPD exclusion** — `sonar.cpd.exclusions` excludes test files from copy-paste detection. Adjust the glob to match your test project path.
- **fetch-depth: 0** — Required for SonarQube to compute blame and new-code metrics accurately.
- **Secrets needed:** `SONAR_TOKEN`, `SONAR_HOST_URL`, `SONAR_PROJECT_KEY` — set these in GitHub repo Settings → Secrets and variables → Actions.

## Common Errors

| Error | Cause | Fix |
|-------|-------|-----|
| `SonarQubeAnalysisConfig.xml could not be found` | `begin`/`end` in separate jobs, or `begin` failed silently | All 4 steps must be in same job. Check `begin` step for errors. |
| `0.0% Coverage on New Code` | Coverage XML path doesn't match generated file | Use explicit relative path, not glob. Verify file exists after `dotnet test`. |
| `Duplication > 3%` | Test files flagged as duplicates | Add `sonar.cpd.exclusions` for test project. |
| Build fails with `NETSDK1045` | Wrong .NET SDK version on runner | Add `setup-dotnet` step with correct version. |
