# Development Guide

## Prerequisites

- Node.js and npm
- Android Studio and an Android emulator, or an attached Android device
- Expo Go or a compatible development build
- Expo CLI through `npx --yes @expo/agent-cli@latest`

## Installation

```bash
npm install
```

Install Expo-compatible dependencies through the Agent CLI:

```bash
npx --yes @expo/agent-cli@latest install <package>
```

Do not add dependencies solely for convenience. Existing SDK-compatible dependencies should be reused where possible.

## Run

```bash
npx --yes @expo/agent-cli@latest dev --android
npx --yes @expo/agent-cli@latest dev --ios
npx --yes @expo/agent-cli@latest dev --web
```

Metro is already configured for NativeWind through [metro.config.js](../../metro.config.js).

## Project layout

```text
src/
  app/          Expo Router layouts and routes
  components/   Reusable and screen-level components
assets/         Images and icons
docs/           Product, architecture, and maintenance documentation
```

Route files belong in `src/app/`. Components, hooks, utilities, domain logic, persistence, and API clients should remain outside route directories.

## File conventions

- Use TypeScript for application code.
- Use functional components and hooks.
- Use kebab-case for route and source file names.
- Configure path aliases when import depth becomes difficult to maintain.
- Keep business logic separate from UI components.
- Keep cognitive complexity low.
- Add accessibility labels to custom interactive controls.
- Preserve drafts and disable duplicate submissions during mutations.

## Validation

Run the smallest relevant checks while developing:

```bash
npx --yes @expo/agent-cli@latest typecheck
npx --yes @expo/agent-cli@latest lint
npx --yes @expo/agent-cli@latest smoke --android
npx --yes @expo/agent-cli@latest runtime:errors --fail-on-error
```

Do not report the application as healthy unless runtime validation has reached the real route without failures.

## Native configuration

No `ios/` or `android/` directory should be created or edited by hand at this stage. Configure native behavior in [app.json](../../app.json), use config plugins, and regenerate native projects through Expo tooling.

Before linking native features or adding packages:

1. Check SDK compatibility.
2. Run `npx --yes @expo/agent-cli@latest status`.
3. Confirm whether Expo Go still supports the package.
4. Use a development build only if native capabilities require it.
