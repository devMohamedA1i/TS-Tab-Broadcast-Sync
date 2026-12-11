# ts-tab-broadcast-sync

Cross-tab state and auth-logout synchroniser using BroadcastChannel with a localStorage fallback.

Built in TypeScript for React and local-first web applications—lightweight, strictly typed, and verified with Vitest.

## Problem

Apps open in multiple tabs drift apart: theme changes in one tab and stale auth in another. This package broadcasts typed state and logout events, ignoring messages from the originating tab.

## Quickstart

1. Install:

```bash
npm install
```

2. Synchronise state:

```ts
import { TabSync } from 'ts-tab-broadcast-sync';

const sync = new TabSync('app');
sync.subscribe((message) => console.log(message));
sync.syncState('theme', 'dark');
```

3. Run checks:

```bash
npm run lint && npm test && npm run build
```

## Architecture

`TabSync` prefers `BroadcastChannel` and falls back to writing JSON messages to storage. Messages carry a `sourceId`; receivers ignore their own ID. State values are also persisted under `tab-state:<key>` in fallback mode.

## Usage

```tsx
const { value, setValue, loggedOut, logout } = useTabSync(sync, 'theme', 'system');
setValue('dark');
logout();
```

Exports are `TabSync`, `defaultSourceId`, and `useTabSync`.

## License

Apache-2.0. See [LICENSE](LICENSE).
