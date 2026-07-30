# anonymous-link-ownership Specification

## Purpose

TBD - created by archiving change 'core-short-link-management'. Update Purpose after archive.

## Requirements

### Requirement: Anonymous owner is created transactionally
The system SHALL create an `AnonymousOwner` only when a browser successfully creates its first short link, and SHALL create the owner and link in one database transaction.

#### Scenario: First successful link creation
- **WHEN** a browser without a valid owner Cookie submits a valid new link
- **THEN** the system creates one owner and one owned link atomically and returns an owner Cookie

#### Scenario: Empty list visit
- **WHEN** a browser without a valid owner Cookie requests its link list
- **THEN** the system returns an empty list without creating an owner

#### Scenario: First creation fails
- **WHEN** a browser without a valid owner Cookie submits an invalid or unavailable alias
- **THEN** the system creates neither an owner nor a link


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
### Requirement: Owner credentials are protected
The system MUST issue a high-entropy owner token in an HttpOnly Cookie and MUST persist only a cryptographic hash of that token. The Cookie MUST use SameSite=Lax and MUST use Secure in production.

#### Scenario: Owner token is issued
- **WHEN** the first owned link transaction succeeds
- **THEN** the response sets the protected Cookie and the database contains no plaintext token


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
### Requirement: Management authorization is owner-scoped
The system SHALL authorize every management read and mutation using the valid anonymous owner and SHALL constrain link access by both internal link id and owner id.

#### Scenario: Owner manages own link
- **WHEN** a valid owner requests a management operation for its own link id
- **THEN** the operation proceeds according to the link rules

#### Scenario: Owner requests another owner's link
- **WHEN** a valid owner requests a management operation for a link id owned by another owner
- **THEN** the system returns `404 LINK_NOT_FOUND` and does not reveal ownership

#### Scenario: Missing or invalid credential
- **WHEN** a protected management mutation has no valid owner credential
- **THEN** the system returns `401 OWNER_AUTH_REQUIRED`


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
### Requirement: Ownership uses sliding expiry
The owner Cookie and owner `expiresAt` SHALL expire 365 days after the latest successful owner-authenticated management read or mutation. Public link visits MUST NOT renew ownership.

#### Scenario: Management access renews ownership
- **WHEN** a valid owner successfully loads its list or performs an authorized link mutation
- **THEN** the Cookie and owner expiry advance to 365 days from that operation

#### Scenario: Public visit does not renew ownership
- **WHEN** any visitor resolves or unlocks a public link
- **THEN** the owner's expiry remains unchanged

#### Scenario: Ownership expires
- **WHEN** a browser presents a token for an owner whose expiry is in the past
- **THEN** management access is denied while existing links and aliases remain stored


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
### Requirement: Management mutations resist cross-site requests
The system MUST reject management mutations from untrusted origins, MUST require JSON request bodies for JSON mutation endpoints, and MUST NOT enable permissive credentialed CORS.

#### Scenario: Untrusted mutation origin
- **WHEN** a management mutation carries an Origin that is not configured as trusted
- **THEN** the system rejects the request without modifying data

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