# OpenCode Go Limits for OpenCode Desktop

A bottom-strip plugin for OpenCode 2 Desktop that shows your OpenCode Go allowance at a glance:
the 5-hour, weekly and monthly meters as small circular rings, with percentages and reset
countdowns.

<p align="center">
  <img src="assets/preview.svg" alt="Animated preview: the OpenCode Go limits strip in the OpenCode Desktop window bottom, meters growing, turning yellow at 80% and red at 100%, then resetting" width="1120">
</p>

Русская версия: [README.ru.md](README.ru.md).

## Requirements

- OpenCode Desktop with GUI plugin contract 1.23 (bundled `@opencode/plugin` 2.7.x).
  The GUI plugin API is experimental and may change between releases.
- An OpenCode Go subscription with its API key connected to OpenCode (`/connect` → OpenCode Go).
- Node.js 20+ only for development (typechecking). The plugin loads its TypeScript sources
  directly: there is no build step and no compiled artifact.

## Install from git (recommended)

```bash
git clone https://github.com/edwardgra4ev/opencode-go-limits-gui-plugin \
  ~/.config/opencode/plugins/go-limits
```

Add the plugin to `~/.config/opencode/opencode.json`:

```jsonc
{
  "plugins": ["./plugins/go-limits"],
}
```

Restart OpenCode Desktop once. The strip appears in the bottom-right corner of the window.

## Install from a release archive

1. Download `opencode-go-limits-gui-plugin-vX.Y.Z.zip` from
   [Releases](https://github.com/edwardgra4ev/opencode-go-limits-gui-plugin/releases).
2. Unzip it into `~/.config/opencode/plugins/go-limits`.
3. Add `"./plugins/go-limits"` to `plugins` in `~/.config/opencode/opencode.json`.
4. Restart Desktop.

The archive contains sources only; there is nothing to build or compile.

## Install elsewhere

The plugin loads from any directory; point `plugins` at it directly, absolute or relative to the
config directory:

```jsonc
{
  "plugins": ["/mnt/hdd/Dev/opencode-go-limt"],
}
```

## What it shows

| Meter | Window |
| --- | --- |
| 5h | 20% of the monthly allowance, starts with first use, lasts five hours |
| Week | 50% of the monthly allowance, resets Monday 00:00 UTC |
| Month | the monthly allowance, resets with the paid period |

Ring colors:

| Usage | Color |
| --- | --- |
| `< 80%` | muted theme color (`text-weak`) |
| `80–99%` | yellow (`status-warning`) |
| `≥ 100%` or a non-`ok` API status | red (`status-danger`) |

The command palette has **Refresh OpenCode Go limits**; otherwise the strip polls every
60 seconds and the server caches responses for 60 seconds. If the RPC is not available at
startup (for example the server part has not registered yet), the strip retries every
5 seconds, at most 12 times (about a minute). If a request fails, the strip shows an error
line (`Go limits: <reason>`) instead of the meters.

## No key, no widget

The server part reads the `opencode-go` key from `auth.json` where OpenCode keeps it
(`$XDG_DATA_HOME/opencode/auth.json`, `~/.local/share/opencode/auth.json`,
`~/Library/Application Support/opencode/auth.json` or `%APPDATA%\opencode\auth.json`). Set
`OPENCODE_AUTH` to use an explicit `auth.json` path.

Without a key the plugin registers no RPC, and the window renders neither the strip nor the
refresh command; startup retries give up after about a minute. If the key is added later,
reload plugins (or restart Desktop): the check runs only when the plugin loads.

Requests go only to `https://opencode.ai/inference/go/v1/usage`; the key never leaves your
machine for any other host.

## Development

```bash
npm install
npm run typecheck   # checks src/ and gui/
```

No build step: edit `gui/init.ts`, `gui/locales/*.json` or `src/*.ts` and reload plugins in
OpenCode Desktop (restart Desktop after installing the plugin for the first time). Release
archives ship the same sources; there is no `dist/` artifact to commit.

## Releases

CI (`.github/workflows/ci.yml`) runs `npm ci` and `npm run typecheck` on pushes to `main`
and pull requests. Release (`.github/workflows/release.yml`) runs on a `v*` tag: typecheck,
checks that the tag equals both `package.json` and `gui/plugin.toml` versions, packs
`opencode-go-limits-gui-plugin-<tag>.zip` with the sources and docs, and publishes a GitHub
Release with generated notes:

```bash
npm version minor --no-git-tag-version   # 0.2.0 → 0.3.0 (or: npm version patch)
# set version = "0.3.0" in gui/plugin.toml
git commit -am "Release v0.3.0"
git tag v0.3.0
git push origin main --tags
```
