# dsh-ocg-quota

[中文](README.md)

A [DeepSeek Harness](https://github.com/deepseek-ai/DeepSeek-Harness) plugin: a draggable floating window in the Web UI that shows the remaining quota of Opencode Go (or another compatible provider) for the rolling / weekly / monthly windows.

## Features

- One row per window: rolling (5 hours), weekly (7 days), monthly.
- The monthly row adds three derived numbers:
  - **Avg** — used percent ÷ time elapsed this month;
  - **X% by reset at current rate** — the used percentage linearly extrapolated to the reset time, i.e. how much of the quota you are on track to consume. **It is deliberately not capped at 100%**, so overshooting is visible at a glance;
  - **Depletes** — projected depletion date; labelled "after reset" when it falls past the reset time.
- A dropdown at the top switches providers; it only appears when there is more than one choice.
- **Manual refresh only**: one fetch on mount, then only on a Refresh click or provider change. No polling.
- Draggable, collapsible into a pill; the provider choice persists in `localStorage`.
- Chinese and English UI (`locale/`), following DSH's active locale.

## Installation

Option A — local directory: in the DSH Web GUI open **Plugins** → **Add plugin** and select this repository directory.

Option B — profile dependency: add this package to the profile's dependencies (for example `pnpm add dsh-ocg-quota`) and enable the `ocg-quota` row in the Plugins page.

The package is a DSH bundle: `cordis.patch.yml` inserts one plugin row named `ocg-quota`; the Host half is `lib/host.js` (the `"."` export) and the Web half is `lib/client.js` (the `"./client"` export). There is no build step.

## Requirements

- The DSH Web client (the floating window is a client plugin).
- An API key configured under **Settings → Models**. The built-in presets use the credential ref `OPENCODE_API_KEY`; the usage endpoint is `<baseURL>/v1/usage`.
- A custom provider is only recognized as having a usage API when its declared `baseURL` matches `opencode.ai/zen/go`.

## Privacy and security

- The API key is resolved Host-side through the DSH credentials service and used only in the outgoing `Authorization` header. No response body contains the key or any credential material.
- `/api/ocg-quota/providers` returns only provider ids, the credential ref (an environment-variable name, not a secret), the usage URL and configuration state.
- The browser receives only the usage JSON (`percent`, `resetsAt`, ...).

## Host routes

| Route | Purpose |
| --- | --- |
| `GET /api/ocg-quota/health` | Liveness probe |
| `GET /api/ocg-quota/providers` | Pickable providers and their configuration state |
| `GET /api/ocg-quota/usage?provider=<id>` | Proxy one provider's usage endpoint; auto-picks when omitted |

## Notes and limitations

- Both projections assume the current burn rate holds; they are estimates, not guarantees.
- Window starts are inferred from `resetsAt`: 5 hours for rolling, 7 days for weekly, one calendar month back for monthly.
- The window docks at the top-left of the conversation message area (below the header) and re-tracks layout changes; a manual drag fixes its position until the page is reloaded.

## Development

The sources are hand-authored; there is no compilation step. `lib/client.js` is loaded verbatim through `window.__ModuleLoader__.load` and uses `createElement` rather than JSX.

```
node --check lib/client.js
node --check lib/host.js
```

## License

[MIT](LICENSE)
