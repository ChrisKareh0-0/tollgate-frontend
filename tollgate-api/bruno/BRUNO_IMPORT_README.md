# How to Import the Tollgate API Collection into Bruno

## What is Bruno?

Bruno is a fast, offline-first API client (like Postman or Insomnia) that stores collections as plain `.bru` files on disk instead of in a cloud account. This makes it perfect for version-controlling API collections alongside source code.

Download Bruno at: https://www.usebruno.com

---

## Prerequisites

1. **Install Bruno** — download the desktop app for Mac/Windows/Linux from https://www.usebruno.com
2. **Start the API** — the Tollgate API must be running locally:
   ```bash
   cd /path/to/tollgate-api
   npm install
   npm run dev
   # → Tollgate API on :4000
   ```

---

## Importing the Collection

Bruno's "import" for file-based collections is just pointing it at the folder on disk. There's nothing to export — the collection is already on your filesystem.

### Step 1 — Open Bruno

Launch the Bruno desktop app.

### Step 2 — Open Collection

Click **"Open Collection"** in the top menu or on the home screen.

### Step 3 — Select the Folder

Navigate to and select this folder:

```
tollgate-api/bruno/tollgate-api/
```

That folder contains `bruno.json` which tells Bruno this is a collection root.

### Step 4 — Collection Appears

The collection named **"Tollgate API"** will appear in the left sidebar with all folders and requests organized by domain:

```
Tollgate API/
├── auth/
│   ├── Unauthorized Request (expect 401)
│   └── Auth via Bearer Token
├── clients/
│   ├── List Clients
│   ├── Get Client by ID
│   ├── Get Client Tool Usage
│   ├── Get Client Time Series
│   ├── Get Balance History
│   ├── Create Client
│   ├── Top Up Client Balance
│   ├── Revoke Client
│   └── Restore Client
├── analytics/
│   └── Get Analytics Summary
├── latency/
│   └── Get Latency Summary
├── security/
│   ├── Get Security Events
│   ├── Get Security Events - Blocked Only
│   ├── Export Security Events (CSV)
│   ├── Get Tool Registry
│   ├── Get Tool Registry - DESTRUCTIVE only
│   ├── Get Auth Failures (24h)
│   ├── Get Auth Failures (48h window)
│   └── Get Compliance Status
├── metrics/
│   └── Get Metrics Summary
└── health/
    └── Health Check
```

---

## Setting the Environment

The collection uses variables so you don't have to hardcode the URL and key in every request.

### Step 1 — Select Environment

In the top-right corner of Bruno, click the **environment dropdown** (it may say "No Environment").

Select **"Local"**.

### Step 2 — Verify Variables

The Local environment is pre-configured with:

| Variable | Value |
|---|---|
| `baseUrl` | `http://localhost:4000` |
| `adminKey` | `tollgate-admin-secret` |

To edit, click the **gear icon** next to the environment dropdown, or click **"Environments"** in the sidebar.

### Step 3 — Custom Environment (optional)

If your API runs on a different port or uses a different key, create a new environment:

1. Click **"Environments"** in the top bar
2. Click **"+"** to add a new environment
3. Name it (e.g., "Staging")
4. Add the same variables with your values:
   - `baseUrl`: `https://your-api-host.com`
   - `adminKey`: `your-real-secret-key`

---

## Running Requests

### Single Request

1. Click any request in the sidebar
2. Click the **"Send"** button (or press `Ctrl+Enter` / `Cmd+Enter`)
3. The response appears in the right panel

### Run All Tests

Each request has assertions defined (e.g., `res.status: eq 200`). To run all assertions:

1. Right-click the collection or any folder in the sidebar
2. Select **"Run"**
3. Bruno will run all requests in sequence and show pass/fail for each assertion

---

## Authentication

All `/admin/*` requests use the `x-admin-key` header, set automatically via the `{{adminKey}}` environment variable.

Two auth styles are demonstrated:
- **`clients/` folder** — uses `x-admin-key: {{adminKey}}` header (recommended)
- **`auth/bearer-token-auth`** — uses `Authorization: Bearer {{adminKey}}` header (alternative)

The `auth/unauthorized-request` request sends **no key** to verify the API correctly returns 401.

---

## Request Reference

### Health

| Method | Path | Auth |
|---|---|---|
| GET | `/health` | None |

### Clients

| Method | Path | Body | Notes |
|---|---|---|---|
| GET | `/admin/clients` | — | Returns all 5 seeded clients |
| GET | `/admin/clients/c1` | — | Returns single client. Try c1–c5 |
| GET | `/admin/clients/c1/tools` | — | Tool usage breakdown |
| GET | `/admin/clients/c1/time-series?days=14` | — | Last 14 days. `days` param optional |
| GET | `/admin/clients/c1/balance-history` | — | Top-up history |
| POST | `/admin/clients` | `{ name, initialBalance }` | Creates new client |
| POST | `/admin/clients/c1/topup` | `{ amount }` | Adds to balance |
| POST | `/admin/clients/c3/revoke` | — | Revokes active client |
| POST | `/admin/clients/c5/restore` | — | Restores revoked client |

### Analytics

| Method | Path | Notes |
|---|---|---|
| GET | `/admin/analytics` | Aggregated across all clients |

### Latency

| Method | Path | Notes |
|---|---|---|
| GET | `/admin/latency` | p50/p95/p99 + per-tool latencies |

### Security

| Method | Path | Query Params | Notes |
|---|---|---|---|
| GET | `/admin/security/events` | `type`, `clientId`, `limit`, `offset` | type: blocked\|auth_failure\|arg_scan |
| GET | `/admin/security/events/export` | — | Downloads CSV |
| GET | `/admin/security/tools` | `classification` | READ\|WRITE\|DESTRUCTIVE |
| GET | `/admin/security/auth-failures` | `hours` (default: 24) | Failure rate + brute force detection |
| GET | `/admin/security/compliance` | — | EU AI Act checklist + audit log |

### Metrics

| Method | Path | Notes |
|---|---|---|
| GET | `/admin/metrics/summary` | Prometheus-style counters in JSON |

---

## Troubleshooting

**"Connection refused" error**
The API isn't running. Start it with `npm run dev` in the `tollgate-api` directory.

**401 Unauthorized**
The environment isn't set to "Local" or the `adminKey` variable doesn't match. Verify the environment is selected in the top-right dropdown.

**Collection doesn't appear after opening the folder**
Make sure you selected the `tollgate-api/` subfolder (the one containing `bruno.json`), not the parent `bruno/` folder.

**CSV export shows as text in Bruno**
This is expected — Bruno displays the raw response body. The `Content-Disposition: attachment` header is for browsers. Copy the text and save it as a `.csv` file.
