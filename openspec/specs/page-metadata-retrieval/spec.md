# page-metadata-retrieval Specification

## Purpose

TBD - created by archiving change 'core-short-link-management'. Update Purpose after archive.

## Requirements

### Requirement: Owner can retrieve metadata for note assistance
The system SHALL accept a valid absolute HTTP/HTTPS destination and return the remote HTML title and description as temporary note assistance. Metadata retrieval failure MUST NOT prevent manual note entry or later link creation.

#### Scenario: HTML metadata is retrieved
- **WHEN** an owner requests metadata for an allowed HTML page containing a title and description
- **THEN** the API returns `{ "data": { "title": string, "description": string } }` without persisting either value

#### Scenario: Retrieval fails
- **WHEN** the destination times out, returns unsupported content, exceeds the size limit, or fails a safety check
- **THEN** the API returns a stable metadata error and the creation form remains editable


<!-- @trace
source: core-short-link-management
updated: 2026-07-31
code:
  - server/src/db/prisma.js
  - client/src/components/AppLogo.vue
  - vitest.config.js
  - server/src/validators/links.js
  - client/src/router.js
  - client/src/main.js
  - client/src/views/LinksView.vue
  - .spectra.yaml
  - client/src/views/HomeView.vue
  - docs/design/README.md
  - prisma/migrations/20260730115000_init_core_short_links/migration.sql
  - client/src/App.vue
  - client/vite.config.js
  - .env.example
  - server/src/server.js
  - server/src/utils/owner-token.js
  - client/src/lib/navigation.js
  - client/src/style.css
  - docs/design/02-my-links.png
  - prisma/migrations/migration_lock.toml
  - server/src/services/owner-service.js
  - client/src/lib/api.js
  - client/src/components/PublicBrand.vue
  - client/src/components/AppHeader.vue
  - server/src/app.js
  - server/src/middleware/validate.js
  - server/src/routes/links.js
  - server/src/routes/metadata.js
  - client/index.html
  - client/src/views/UnavailableView.vue
  - README.md
  - prisma/schema.prisma
  - server/src/utils/alias.js
  - client/src/components/ManagementLayout.vue
  - client/src/views/CreateLinkView.vue
  - server/src/services/metadata-service.js
  - server/src/middleware/management-security.js
  - package.json
  - server/src/routes/public-links.js
  - server/src/services/link-service.js
  - client/src/views/PublicLinkView.vue
  - server/src/utils/http-error.js
  - server/src/config/env.js
  - client/package.json
tests:
  - client/src/lib/api.test.js
  - server/tests/metadata-route.test.js
  - server/tests/schema.test.js
  - server/tests/link-list.integration.test.js
  - server/tests/link-service.test.js
  - server/tests/link-creation.integration.test.js
  - server/tests/password-unlock.integration.test.js
  - server/tests/app.test.js
  - server/tests/public-resolution.integration.test.js
  - server/tests/metadata-service.test.js
  - server/tests/env.test.js
  - server/tests/owner-authorization.integration.test.js
  - client/src/views/LinksView.test.js
  - server/tests/validators.test.js
  - server/tests/owner-creation.integration.test.js
  - client/src/views/CreateLinkView.test.js
  - client/src/views/PublicLinkView.test.js
  - server/tests/link-mutations.integration.test.js
-->

---
### Requirement: Metadata retrieval prevents SSRF
The metadata service MUST allow only HTTP/HTTPS, MUST resolve and reject loopback, private, link-local, and otherwise non-public targets before connecting, and MUST repeat destination validation after every redirect.

#### Scenario: Private address is requested directly
- **WHEN** metadata retrieval resolves to a private or local address
- **THEN** the system rejects the request without connecting to that target

#### Scenario: Redirect reaches private address
- **WHEN** an allowed public URL redirects to a private or local address
- **THEN** the system rejects the redirected request without connecting to that target


<!-- @trace
source: core-short-link-management
updated: 2026-07-31
code:
  - server/src/db/prisma.js
  - client/src/components/AppLogo.vue
  - vitest.config.js
  - server/src/validators/links.js
  - client/src/router.js
  - client/src/main.js
  - client/src/views/LinksView.vue
  - .spectra.yaml
  - client/src/views/HomeView.vue
  - docs/design/README.md
  - prisma/migrations/20260730115000_init_core_short_links/migration.sql
  - client/src/App.vue
  - client/vite.config.js
  - .env.example
  - server/src/server.js
  - server/src/utils/owner-token.js
  - client/src/lib/navigation.js
  - client/src/style.css
  - docs/design/02-my-links.png
  - prisma/migrations/migration_lock.toml
  - server/src/services/owner-service.js
  - client/src/lib/api.js
  - client/src/components/PublicBrand.vue
  - client/src/components/AppHeader.vue
  - server/src/app.js
  - server/src/middleware/validate.js
  - server/src/routes/links.js
  - server/src/routes/metadata.js
  - client/index.html
  - client/src/views/UnavailableView.vue
  - README.md
  - prisma/schema.prisma
  - server/src/utils/alias.js
  - client/src/components/ManagementLayout.vue
  - client/src/views/CreateLinkView.vue
  - server/src/services/metadata-service.js
  - server/src/middleware/management-security.js
  - package.json
  - server/src/routes/public-links.js
  - server/src/services/link-service.js
  - client/src/views/PublicLinkView.vue
  - server/src/utils/http-error.js
  - server/src/config/env.js
  - client/package.json
tests:
  - client/src/lib/api.test.js
  - server/tests/metadata-route.test.js
  - server/tests/schema.test.js
  - server/tests/link-list.integration.test.js
  - server/tests/link-service.test.js
  - server/tests/link-creation.integration.test.js
  - server/tests/password-unlock.integration.test.js
  - server/tests/app.test.js
  - server/tests/public-resolution.integration.test.js
  - server/tests/metadata-service.test.js
  - server/tests/env.test.js
  - server/tests/owner-authorization.integration.test.js
  - client/src/views/LinksView.test.js
  - server/tests/validators.test.js
  - server/tests/owner-creation.integration.test.js
  - client/src/views/CreateLinkView.test.js
  - client/src/views/PublicLinkView.test.js
  - server/tests/link-mutations.integration.test.js
-->

---
### Requirement: Metadata resource usage is bounded
The metadata service MUST enforce configured redirect, timeout, response-size, HTML content-type, and request-rate limits, and MUST NOT execute remote JavaScript.

#### Scenario: Response exceeds a safety bound
- **WHEN** a metadata request exceeds any configured redirect, time, size, content-type, or rate limit
- **THEN** the system terminates processing and returns the corresponding stable error

#### Scenario: Page requires JavaScript
- **WHEN** metadata exists only after client-side JavaScript execution
- **THEN** the service returns only metadata present in the fetched HTML and executes no script

<!-- @trace
source: core-short-link-management
updated: 2026-07-31
code:
  - server/src/db/prisma.js
  - client/src/components/AppLogo.vue
  - vitest.config.js
  - server/src/validators/links.js
  - client/src/router.js
  - client/src/main.js
  - client/src/views/LinksView.vue
  - .spectra.yaml
  - client/src/views/HomeView.vue
  - docs/design/README.md
  - prisma/migrations/20260730115000_init_core_short_links/migration.sql
  - client/src/App.vue
  - client/vite.config.js
  - .env.example
  - server/src/server.js
  - server/src/utils/owner-token.js
  - client/src/lib/navigation.js
  - client/src/style.css
  - docs/design/02-my-links.png
  - prisma/migrations/migration_lock.toml
  - server/src/services/owner-service.js
  - client/src/lib/api.js
  - client/src/components/PublicBrand.vue
  - client/src/components/AppHeader.vue
  - server/src/app.js
  - server/src/middleware/validate.js
  - server/src/routes/links.js
  - server/src/routes/metadata.js
  - client/index.html
  - client/src/views/UnavailableView.vue
  - README.md
  - prisma/schema.prisma
  - server/src/utils/alias.js
  - client/src/components/ManagementLayout.vue
  - client/src/views/CreateLinkView.vue
  - server/src/services/metadata-service.js
  - server/src/middleware/management-security.js
  - package.json
  - server/src/routes/public-links.js
  - server/src/services/link-service.js
  - client/src/views/PublicLinkView.vue
  - server/src/utils/http-error.js
  - server/src/config/env.js
  - client/package.json
tests:
  - client/src/lib/api.test.js
  - server/tests/metadata-route.test.js
  - server/tests/schema.test.js
  - server/tests/link-list.integration.test.js
  - server/tests/link-service.test.js
  - server/tests/link-creation.integration.test.js
  - server/tests/password-unlock.integration.test.js
  - server/tests/app.test.js
  - server/tests/public-resolution.integration.test.js
  - server/tests/metadata-service.test.js
  - server/tests/env.test.js
  - server/tests/owner-authorization.integration.test.js
  - client/src/views/LinksView.test.js
  - server/tests/validators.test.js
  - server/tests/owner-creation.integration.test.js
  - client/src/views/CreateLinkView.test.js
  - client/src/views/PublicLinkView.test.js
  - server/tests/link-mutations.integration.test.js
-->