---
name: dotnet-backend-testing
description: "xUnit unit tests for .NET backends: project setup, Moq/FluentAssertions patterns, coverlet coverage, SonarQube integration, and GitHub Actions CI pipeline."
version: 1.0.0
metadata:
  hermes:
    tags: [dotnet, xunit, testing, sonarqube, github-actions, coverage]
---

# .NET Backend Testing

## Overview

Create comprehensive xUnit unit tests for .NET backend projects (ASP.NET Core Web API + class libraries). Covers test project scaffolding, mocking patterns, coverage configuration, SonarQube quality gate integration, and GitHub Actions CI pipeline setup.

## When to Use

- User asks to add unit tests to a .NET backend project
- User wants SonarQube coverage in a .NET project
- User needs a GitHub Actions pipeline with SonarQube analysis for .NET
- User asks about xUnit, Moq, FluentAssertions, or coverlet setup

## Test Project Scaffolding

### .csproj Template

Create a test project referencing both the API and Core projects. Use `coverlet.msbuild` (not just `coverlet.collector`) to produce coverage files automatically on every `dotnet test` run. Include both `opencover` (for SonarQube) and `cobertura` formats.

```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <IsPackable>false</IsPackable>
    <IsTestProject>true</IsTestProject>
    <CollectCoverage>true</CollectCoverage>
    <CoverletOutputFormat>opencover,cobertura</CoverletOutputFormat>
    <CoverletOutput>./TestResults/coverage</CoverletOutput>
    <ExcludeByAttribute>GeneratedCodeAttribute</ExcludeByAttribute>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="coverlet.collector" Version="6.0.4">
      <PrivateAssets>all</PrivateAssets>
      <IncludeAssets>runtime; build; native; contentfiles; analyzers; buildtransitive</IncludeAssets>
    </PackageReference>
    <PackageReference Include="coverlet.msbuild" Version="6.0.4">
      <PrivateAssets>all</PrivateAssets>
      <IncludeAssets>runtime; build; native; contentfiles; analyzers; buildtransitive</IncludeAssets>
    </PackageReference>
    <PackageReference Include="FluentAssertions" Version="7.2.0" />
    <PackageReference Include="Microsoft.NET.Test.Sdk" Version="17.13.0" />
    <PackageReference Include="Moq" Version="4.20.72" />
    <PackageReference Include="xunit" Version="2.9.3" />
    <PackageReference Include="xunit.runner.visualstudio" Version="3.0.2">
      <PrivateAssets>all</PrivateAssets>
      <IncludeAssets>runtime; build; native; contentfiles; analyzers; buildtransitive</IncludeAssets>
    </PackageReference>
  </ItemGroup>
  <ItemGroup>
    <ProjectReference Include="..\Senoko.Api\Senoko.Api.csproj" />
    <ProjectReference Include="..\Senoko.Core\Senoko.Core.csproj" />
  </ItemGroup>
</Project>
```

### GlobalUsings.cs

```csharp
global using Xunit;
global using Moq;
global using FluentAssertions;
global using Microsoft.Extensions.Configuration;
global using Microsoft.AspNetCore.Mvc;
global using Senoko.Core.Models.ApiResponse;
```

Add project-specific usings as needed.

### Adding to Solution

```bash
cd Project.Api
dotnet sln Project.Api.sln add ../Project.Tests/Project.Tests.csproj
```

## Mocking Patterns

### IConfiguration — Use InMemoryCollection, NOT Moq

The `IConfiguration.GetSection("X").Get<T>()` binder needs real configuration structure. Moq setups with `GetChildren()` are fragile and often fail. Always use the in-memory approach:

```csharp
private static IConfiguration CreateConfiguration()
{
    var settings = new Dictionary<string, string?>
    {
        { "Jwt:Key", "test-secret-key-with-enough-length!" },
        { "Jwt:Issuer", "TestIssuer" },
        { "Jwt:Audience", "TestAudience" },
        { "JwtTokenExpiryInMinutes", "15" }
    };
    return new ConfigurationBuilder()
        .AddInMemoryCollection(settings)
        .Build();
}
```

**Pitfall:** Moq-based `IConfiguration` mocking fails silently — the binder creates objects with null/default properties. Always use `ConfigurationBuilder().AddInMemoryCollection()` for configuration-driven services.

### HttpClient — Use Custom HttpMessageHandler

Mock `HttpMessageHandler` via `Protected().Setup<Task<HttpResponseMessage>>("SendAsync", ...)` and inject into `HttpClient`. This avoids real network calls while testing the full HTTP pipeline.

### IDatabase (StackExchange.Redis) — Mock with Callback

StackExchange.Redis methods have multiple overloads. Use `It.IsAny<>()` for parameter types you don't care about. For round-trip tests, use `.Callback()` + `.Returns()` to simulate in-memory storage.

### Controller Tests

Controllers use primary constructor injection. Instantiate directly with mocked dependencies:

```csharp
var controller = new AuthController(mockTokenService.Object);
```

Test return types (`OkObjectResult`, `ContentResult`, `UnauthorizedObjectResult`) and verify service method calls with `mock.Verify(s => s.Method(...), Times.Once)`.

## Test Method Rules

- Use `async Task` for async controller actions — NEVER use `.Result` or `.Wait()`. These cause deadlocks in ASP.NET context and trigger SonarQube rule S4462.
- Name tests: `MethodName_Scenario_ExpectedResult`
- Follow AAA: Arrange (mock setup + controller creation), Act (call), Assert (FluentAssertions)

## Running Tests

```bash
# All tests with coverage
dotnet test Project.Tests/Project.Tests.csproj

# Specific test class
dotnet test Project.Tests/Project.Tests.csproj --filter "FullyQualifiedName~BillServiceTests"

# Verbose output
dotnet test Project.Tests/Project.Tests.csproj --verbosity normal
```

Coverage XML files are generated at `Project.Tests/TestResults/coverage.opencover.xml` and `coverage.cobertura.xml`.

## SonarQube Integration

### Local Scan

```bash
# Install scanner (one-time)
dotnet tool install --global dotnet-sonarscanner

# Run scan
dotnet sonarscanner begin \
  /k:"project-key" \
  /d:sonar.host.url="https://sonarqube-server" \
  /d:sonar.token="$TOKEN" \
  /d:sonar.cs.opencover.reportsPaths="Project.Tests/TestResults/coverage.opencover.xml"

dotnet build
dotnet test Project.Tests/Project.Tests.csproj
dotnet sonarscanner end /d:sonar.token="$TOKEN"
```

### Quality Gate Pitfalls

| Issue | Cause | Fix |
|-------|-------|-----|
| 0% Coverage on New Code | Coverage XML not found by scanner | Use explicit relative path (not glob) in `reportsPaths`. On Windows runners, use backslashes: `Project.Tests\TestResults\coverage.opencover.xml` |
| Duplication > threshold | Test files flagged as duplicate code | Add `/d:sonar.cpd.exclusions="Project.Tests\**"` to `begin` step. Test files naturally have repetitive AAA patterns — this is a false positive |
| `SonarQubeAnalysisConfig.xml not found` | `begin` and `end` in different jobs or `begin` failed silently | All SonarQube steps MUST be in the same CI job. Separate `begin → build → test → end` into named steps for debuggability |

## GitHub Actions Pipeline

Reference: `references/github-actions-sonarqube.yml` for the complete workflow template.

Key requirements:
1. `actions/setup-dotnet@v4` with the correct SDK version (e.g., `10.0.x` for .NET 10)
2. `actions/setup-java@v4` with JDK 17 (SonarQube requirement)
3. Cache the SonarQube scanner tool path
4. Four sequential steps in the SAME job: begin → build → test → end
5. Coverage path uses Windows-style backslashes on `windows-latest`
6. CPD exclusions for test projects

**Pitfall:** Do NOT use `--no-build` with `dotnet test` in CI. The test step should handle its own build to ensure coverlet instrumentation is properly applied. The separate `dotnet build` step is needed for SonarQube's MSBuild analysis hooks, but tests need their own build pass.
