# PW TypeScript source index

| Entry | Responsibility |
| --- | --- |
| [Vite](vite.config.ts) · [TypeScript](tsconfig.json) · [Commands](package.json) | Proxy, role validation, mock exclusion, strict application and template checks |
| [Main](src/main.ts) · [Application](src/App.vue) · [Theme](src/styles/theme.css) | Vue, Pinia, Ant Design Vue, icons and shared appearance |
| [Types](src/types/) · [HTTP](src/utils/request.ts) · [Auth](src/api/auth.ts) | Shared types, response handling and session operations |
| [Login](src/pages/login/index.vue) · [Layout](src/layouts/MainLayout.vue) · [Components](src/components/) | Login, authenticated shell and shared controls |
| [Router](src/router/index.ts) · [Registry](src/app/moduleRegistry.ts) · [Contract](src/app/moduleManifest.ts) | Routes, navigation, grants and locale discovery |
| [Configuration](src/config/) · [Stores](src/store/) · [Locales](src/locales/) | Project settings, application state and global messages |
| [Module handbook](src/app/README.md) · [Modules](src/app/) | Business APIs, views, types, manifests and local messages |
| [Scripts](scripts/) · [Tests](tests/) | Registry and page configuration validation, authentication, business regression tests and [compile-time contract checks](tests/type-contract.test.mjs) |
