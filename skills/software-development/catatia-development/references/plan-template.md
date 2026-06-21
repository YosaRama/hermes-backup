# <Feature Name> — Implementation Plan

**Date:** YYYY-MM-DD
**Project:** Storr Website
**Status:** Greenfield / Existing partial — describe what's already built

---

## What Currently Exists

| Layer | Status |
|-------|--------|
| (list what's already in place) | |

**What's MISSING:**
- (bulleted gaps)

---

## Phase 1 — Database

### 1.1 New/Modified Models

```prisma
model Example {
  // schema changes
}
```

### 1.2 New Enums

```
enum ExampleEnum { ... }
```

---

## Phase 2 — Backend

### 2.1 Provider Layer

```
FUNCTION_NAME(params) → what it does
```

### 2.2 API Routes

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/v1/... | Creator | ... |

---

## Phase 3 — Frontend

### 3.1 Pages

| Route | Content File | Description |
|-------|-------------|-------------|
| /creator/... | contents/... | ... |

---

## Implementation Order

| Step | Files | Description |
|------|-------|-------------|
| 1 | `prisma/schema.prisma` | ... |
| 2 | — | Run migration |
| 3 | ... | ... |
| N | Verify | `yarn tsc --noEmit` + `yarn lint` |
