# Changelog

All notable changes to this plugin are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions use
[SemVer](https://semver.org/).

## [Unreleased]

## [0.2.0] - 2026-12-29

### Added

- Animated SVG preview (`assets/preview.svg`) showing the strip: meters filling, the 80%
  yellow and 100% red thresholds, and a window reset.

### Changed

- Migrated to the OpenCode Desktop Psychoscript GUI plugin format: `gui/plugin.toml`
  manifest (contract 1.23, entry `gui/init.ts`, `server-rpc` capability) and
  `@opencode/plugin` 2.7.0.
- Removed the Vite/SolidJS build and the committed `dist/gui-experimental.cjs` artifact;
  OpenCode Desktop loads the TypeScript sources directly.
- UI copy and accessibility label moved to GUI locale catalogs (`gui/locales/en.json`,
  `gui/locales/ru.json`).

### Fixed

- Refresh command availability now reflects the RPC state as soon as it becomes available.
- Refreshing while a request is in flight queues one more refresh instead of dropping the click.
- Startup retries are bounded (12 attempts, 5 seconds apart) instead of polling forever when
  no OpenCode Go key is connected.
- Localized accessibility label for the strip.
- Error fallback no longer renders a placeholder "—" em dash.

## [0.1.0] - 2026-11-21

### Added

- Bottom window strip (`window.bottom`) with the OpenCode Go allowance:
  5-hour, weekly and monthly meters as circular rings, percentages and reset countdowns.
- Colors: muted below 80%, yellow from 80%, red at the limit or when the API reports a
  non-`ok` status.
- Server part reads the `opencode-go` key from OpenCode's `auth.json` and polls
  `https://opencode.ai/inference/go/v1/usage` with a 60-second cache.
- No key → the server part registers nothing and the GUI renders no strip or command.
- Command **Refresh OpenCode Go limits** in the command palette.
- English and Russian copy.
