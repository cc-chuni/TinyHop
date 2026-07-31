# public-link-resolution Specification

## Purpose

TBD - created by archiving change 'core-short-link-management'. Update Purpose after archive.

## Requirements

### Requirement: Active unprotected links redirect
The system SHALL redirect a public request for an active, non-deleted, unprotected alias to its complete stored destination URL.

#### Scenario: Resolve active link
- **WHEN** a visitor requests an active unprotected alias
- **THEN** the server returns an HTTP redirect to the stored destination including its complete query string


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
### Requirement: Protected links require password verification
The system SHALL keep the browser at the original `/:alias` URL while rendering the password view for an active protected link. Successful verification SHALL return the destination URL and the client SHALL navigate with `location.assign`.

#### Scenario: Protected alias is opened
- **WHEN** a visitor requests an active protected alias
- **THEN** the visitor sees the approved password interface without management navigation and the address bar retains `/:alias`

#### Scenario: Correct password
- **WHEN** the visitor submits the correct password
- **THEN** the API returns the destination URL and the browser navigates to it

#### Scenario: Wrong password
- **WHEN** the visitor submits an incorrect password
- **THEN** the system returns `401 INVALID_LINK_PASSWORD` and does not reveal the destination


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
### Requirement: Password attempts are rate limited
The system MUST rate limit password verification attempts using a stable public request policy. When deployed behind a configured trusted reverse proxy, the limiter MUST derive independent buckets from each visitor's forwarded client address without trusting unconfigured proxy hops.

#### Scenario: Limit is exceeded
- **WHEN** a visitor exceeds the configured password-attempt threshold
- **THEN** the system returns `429 RATE_LIMITED` without verifying another password

#### Scenario: Visitors share a trusted reverse proxy
- **WHEN** two visitors with different forwarded client addresses submit password attempts through the configured trusted proxy
- **THEN** each visitor consumes a separate password-attempt bucket

#### Scenario: Forwarded address arrives without trusted proxy configuration
- **WHEN** a request supplies a forwarded client address through an unconfigured proxy hop
- **THEN** the system does not use that untrusted address as the visitor identity


<!-- @trace
source: harden-proxy-rate-limiting
updated: 2026-07-31
code:
  - server/src/services/metadata-service.js
  - README.md
  - server/src/services/safe-fetch.js
tests:
  - server/tests/safe-fetch.test.js
  - server/tests/metadata-service.test.js
-->

---
### Requirement: Unavailable states are indistinguishable
Unknown, inactive, and retired aliases SHALL return the same `404 LINK_UNAVAILABLE` public contract and SHALL render the same unavailable experience without disclosing the internal state.

#### Scenario: Public alias is unavailable
- **WHEN** a visitor requests an unknown, inactive, or retired alias
- **THEN** the response and visible unavailable page are indistinguishable across all three states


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
### Requirement: Public access does not expose management data
Public resolution and unlock responses MUST NOT expose internal ids, owner data, password hashes, deletion timestamps, or inactive-state details.

#### Scenario: Public response is inspected
- **WHEN** a visitor receives a public resolution, unlock, or unavailable response
- **THEN** it contains only data required for the public flow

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
### Requirement: Successful resolution increments click count
The system SHALL atomically increment a link's click count each time a visitor successfully reaches the destination through that link, and SHALL NOT increment the click count when only checking whether a link requires a password.

#### Scenario: Unprotected link redirect increments click count
- **WHEN** a visitor requests an active unprotected alias and the system redirects to the destination
- **THEN** the link's click count increases by exactly 1

#### Scenario: Successful password verification increments click count
- **WHEN** a visitor submits the correct password for a protected alias
- **THEN** the link's click count increases by exactly 1

#### Scenario: Password check does not increment click count
- **WHEN** a visitor requests the public resolution endpoint to check whether an alias requires a password
- **THEN** the link's click count does not change

#### Scenario: Wrong password does not increment click count
- **WHEN** a visitor submits an incorrect password for a protected alias
- **THEN** the link's click count does not change

##### Example: concurrent redirects

- **GIVEN** a link with click count 5
- **WHEN** 3 visitors successfully redirect through the link at the same time
- **THEN** the link's click count becomes exactly 8

<!-- @trace
source: add-link-click-count
updated: 2026-07-31
code:
  - server/src/routes/public-links.js
  - .spectra.yaml
  - prisma/migrations/20260731123008_add_click_count/migration.sql
  - prisma/migrations/migration_lock.toml
  - prisma/schema.prisma
  - CLAUDE.md
  - client/src/views/LinksView.vue
  - server/src/services/link-service.js
tests:
  - server/tests/password-unlock.integration.test.js
  - client/src/views/LinksView.test.js
  - server/tests/link-list.integration.test.js
  - server/tests/link-creation.integration.test.js
  - server/tests/public-resolution.integration.test.js
-->