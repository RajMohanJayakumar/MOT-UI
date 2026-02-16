# MOT Monorepo

Make On Time - Turborepo Monorepo with 4 apps and 6 shared packages.

## 🏗️ Structure

```
mot/
├── apps/
│   ├── web/              # Marketing site (SSR) - Port 3000
│   ├── customer/         # Customer app (Hybrid SSR/CSR) - Port 3001
│   ├── business/         # Business dashboard (CSR) - Port 3002
│   └── admin/            # Admin panel (CSR) - Port 3003
│
├── packages/
│   ├── ui/               # Shared UI components
│   ├── api-client/       # API services & React Query hooks
│   ├── auth/             # Authentication (Zustand store, guards)
│   ├── types/            # TypeScript types
│   ├── config/           # Shared configs (ESLint, TS, Tailwind)
│   └── utils/            # Utility functions
```

## 🚀 Quick Start

```bash
# Install dependencies
pnpm install

# Run all apps in development
pnpm dev

# Run specific app
pnpm dev:customer
pnpm dev:business
pnpm dev:admin
pnpm dev:web

# Build all apps
pnpm build

# Build specific app
pnpm build:customer

# Lint all packages
pnpm lint

# Type check all packages
pnpm type-check

# Clean all build artifacts
pnpm clean
```

> **Note:** All automated testing (E2E, UI, API, integration tests) has been moved to the separate [MOT-Automation](../MOT-Automation) project for better separation of concerns and independent test execution.

## 📦 Packages

### Apps
- **@mot/web** - Marketing website (100% SSR)
- **@mot/customer** - Customer app (Hybrid SSR/CSR)
- **@mot/business** - Business dashboard (95% CSR)
- **@mot/admin** - Admin panel (95% CSR)

### Shared Packages
- **@mot/ui** - Design system & UI components
- **@mot/api-client** - API services, HTTP client, React Query hooks
- **@mot/auth** - Authentication store, hooks, guards
- **@mot/types** - TypeScript types & interfaces
- **@mot/config** - Shared ESLint, TypeScript, Tailwind configs
- **@mot/utils** - Utility functions

## 🌐 Ports

- Web: http://localhost:3000
- Customer: http://localhost:3001
- Business: http://localhost:3002
- Admin: http://localhost:3003

## 🛠️ Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript 5.3
- **Styling**: Tailwind CSS
- **State**: Zustand
- **Data Fetching**: React Query
- **Monorepo**: Turborepo
- **Package Manager**: pnpm
- **Testing**: Playwright (E2E)

## 📝 Development

See individual app READMEs for app-specific documentation:
- [Web App](./apps/web/README.md)
- [Customer App](./apps/customer/README.md)
- [Business App](./apps/business/README.md)
- [Admin App](./apps/admin/README.md)

## 🔗 Links

- [Turborepo Docs](https://turbo.build/repo/docs)
- [Next.js Docs](https://nextjs.org/docs)
- [pnpm Docs](https://pnpm.io)

