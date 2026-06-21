# Senoko Backend Test Coverage — Session Reference

## Project Context

- Solution: `Senoko.Api/Senoko.Api.sln`
- Projects: `Senoko.Api` (ASP.NET Core), `Senoko.Core` (class library), `Senoko.Infrastructure` (EF Core data layer)
- Test project: `Senoko.Tests/Senoko.Tests.csproj`
- Target: `net10.0`
- SDK: 10.0.301 (installed via dotnet-install.sh --channel 10.0)

## Current Branch

`feature/customer-and-premise-extra-data` — includes new entities (CustomerExtraDetails, PremiseExtraDetails), new repositories, CustomerController (renamed from CustomersController), PremiseController, CustomerService, JsonHelpers.

## File Manifest (updated)

```
Senoko.Tests/
├── Senoko.Tests.csproj
├── GlobalUsings.cs
├── Helpers/
│   ├── DateTimeHelperTests.cs
│   ├── EncryptionHelperTests.cs
│   └── JsonHelpersTests.cs              (NEW — 18 tests, all type branches)
├── Enums/
│   ├── EnumsTests.cs
│   └── PaymentModeExtensionsTests.cs
├── Models/
│   ├── ApiResponseTests.cs
│   └── RefreshTokenAndTokenResponseTests.cs
├── Services/
│   ├── AccountApiServiceTests.cs
│   ├── BaseApiClientTests.cs
│   ├── BillServiceTests.cs
│   ├── CacheServiceTests.cs
│   ├── CustomerServiceTests.cs          (NEW — 7 tests, SetDefaultPremise/Lock/Unlock)
│   ├── PaymentServiceTests.cs
│   ├── PremiseServiceTests.cs
│   └── TokenServiceTests.cs
├── Repositories/                        (NEW directory)
│   ├── BaseRepositoryTests.cs           (NEW — 10 tests, InMemory EF Core)
│   ├── CustomerExtraDetailsRepositoryTests.cs (NEW — 6 tests, InMemory EF Core)
│   └── PremiseExtraDetailsRepositoryTests.cs  (NEW — 5 tests, InMemory EF Core)
├── Controllers/
│   ├── AccountControllerTests.cs
│   ├── AuthControllerTests.cs
│   ├── CommonControllerTests.cs
│   ├── CustomerControllerTests.cs       (was CustomersController — class renamed, ICustomerService added)
│   ├── DashboardControllerTests.cs
│   └── PremiseControllerTests.cs        (NEW — 4 tests)
└── Middleware/
    └── GlobalExceptionHandlerTests.cs
```

## Coverage Results (updated)

232 tests, 0 failures.

### Project-Specific Patterns

#### ApiResponse<T> is a record

```csharp
ApiResponse<T>.SuccessResponse(data, "message")
ApiResponse<T>.FailureResponse("error message", errors: ["e1", "e2"])
```

#### Repository Testing with EF Core InMemory

The `AppDbContext` is in `Senoko.Infrastructure.Data` namespace (NOT `Senoko.Core.Data` — that one was moved/deleted). The Infrastructure project must be referenced in tests.

```csharp
using Senoko.Infrastructure.Data;
using Senoko.Infrastructure.Data.Repositories;
```

Test csproj needs:
```xml
<PackageReference Include="Microsoft.EntityFrameworkCore.InMemory" Version="10.0.9" />
<ProjectReference Include="..\Senoko.Infrastructure\Senoko.Infrastructure.csproj" />
```

#### Upsert Repository Pattern

`CustomerExtraDetailsRepository` and `PremiseExtraDetailsRepository` use an upsert pattern:
1. Look up entity by ID
2. If found → update existing
3. If not found → create new
4. Call SaveChangesAsync()

Test both branches for each method.

#### PatchAsync / JsonElement

When testing `PatchAsync` with `Dictionary<string, object?>`, pass `JsonElement` values (simulates ASP.NET Core JSON binding). Raw C# types fail `Convert.ChangeType` for nullable target types.

```csharp
using var doc = JsonDocument.Parse("true");
var updates = new Dictionary<string, object?> { { "IsLock", doc.RootElement } };
```

#### SonarQube Exclusions

The CI `begin` step excludes:
- `Senoko.Tests\**` from coverage (tests don't cover themselves)
- `Senoko.Tests\**` from CPD (test patterns are repetitive)
- `Senoko.Infrastructure\Data\Repositories\**` from CPD (CRUD repositories share structural patterns)

Coverage files (`TestResults/`, `*.opencover.xml`, `*.cobertura.xml`) and `.sonarqube/` are in `.gitignore`.

#### Controller Renames

`CustomersController` was renamed to `CustomerController` and gained an `ICustomerService` dependency (for `SetDefaultPremise`, `Lock`, `Unlock`). Update test file class name and constructor call accordingly.

#### Key Model Classes

- `CustomerExtraDetails`: CustomerId (required string), IsLock (bool?), DefaultPremiseId (int?)
- `PremiseExtraDetails`: PremiseId (required int), NickName (string?)
- `SetDefaultPremiseRequest`: PremiseId (int)
- `SetPremiseNickNameRequest`: NickName (string?)
