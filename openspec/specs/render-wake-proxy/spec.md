# render-wake-proxy Specification

## Purpose

TBD - created by archiving change 'add-render-wake-proxy'. Update Purpose after archive.

## Requirements

### Requirement: Proxy forwards warm backend responses unchanged
The system SHALL forward the complete response from the Render backend to the client — including status code, headers (including Set-Cookie), and body — when the backend responds within the timeout threshold.

#### Scenario: Backend responds before timeout
- **WHEN** the Render backend returns a response within the configured timeout of the proxy's request
- **THEN** the proxy SHALL return that response to the client unmodified, including the original status code, headers, and body


<!-- @trace
source: add-render-wake-proxy
updated: 2026-08-06
code:
  - cloudflare-proxy/worker.js
  - client/src/components/LoadingScreen.vue
  - cloudflare-proxy/wrangler.toml
-->

---
### Requirement: Proxy displays a fallback loading page during cold start
The system SHALL return a self-contained HTML loading page when the Render backend does not respond within the timeout threshold, and this page SHALL automatically retry in the background without a full page reload on every attempt.

#### Scenario: Backend does not respond within timeout
- **WHEN** the Render backend has not returned a response within the configured timeout of the proxy's request
- **THEN** the proxy SHALL return an HTTP 503 response containing the loading page HTML, marked with `<meta name="tinyhop-wake-proxy" content="loading" />`, and the page SHALL poll its own URL via `fetch` every 2 seconds without a full page navigation until that marker is absent from the response, at which point it SHALL perform exactly one full page reload

#### Scenario: Backend request fails with a network error
- **WHEN** the proxy's fetch call to the Render backend throws an exception before any response is received
- **THEN** the proxy SHALL treat this the same as a timeout and return the loading page HTML with an HTTP 503 status, and MUST NOT expose the raw exception to the client


<!-- @trace
source: fix-worker-loading-status-code
updated: 2026-08-06
code:
  - cloudflare-proxy/worker.js
  - package.json
tests:
  - cloudflare-proxy/worker.test.js
-->

---
### Requirement: Proxy replaces any non-application HTML response with its own loading page
The system SHALL detect when the Render backend has responded within the timeout threshold with an HTML response that is not TinyHop's own application shell, and SHALL return the proxy's own loading page in that case instead of passing the unrecognized response through.

#### Scenario: Backend responds quickly with a non-application HTML page
- **WHEN** the Render backend returns an HTML response within the configured timeout, and that response body does not contain the marker `<title>TinyHop</title>`
- **THEN** the proxy SHALL return its own loading page HTML with an HTTP 503 status instead of the unrecognized response, MUST NOT forward the unrecognized response body to the client

#### Scenario: Backend responds with the application shell
- **WHEN** the Render backend returns an HTML response within the configured timeout, and that response body contains `<title>TinyHop</title>`
- **THEN** the proxy SHALL forward that response to the client unmodified


<!-- @trace
source: fix-worker-loading-status-code
updated: 2026-08-06
code:
  - cloudflare-proxy/worker.js
  - package.json
tests:
  - cloudflare-proxy/worker.test.js
-->

---
### Requirement: Proxy forwards the complete request to the backend
The system SHALL forward the original request's method, headers (including Cookie), and body to the Render backend so that mutation endpoints and cookie-based ownership continue to function through the proxy.

#### Scenario: Mutation request with cookie is forwarded intact
- **WHEN** a client sends a POST, PATCH, or DELETE request with a Cookie header and a JSON body through the proxy
- **THEN** the proxy SHALL forward the same method, the Cookie header, and the body to the Render backend without alteration


<!-- @trace
source: add-render-wake-proxy
updated: 2026-08-06
code:
  - cloudflare-proxy/worker.js
  - client/src/components/LoadingScreen.vue
  - cloudflare-proxy/wrangler.toml
-->

---
### Requirement: Proxy preserves the real client IP for backend rate limiting
The system SHALL append the value of the incoming request's `CF-Connecting-IP` header to the `X-Forwarded-For` header sent to the Render backend, so that IP-based rate limiting on the backend reflects the real client rather than the proxy's own address.

#### Scenario: Forwarded request carries the real client IP

##### Example: single client IP forwarded
- **GIVEN** a client request arrives at the proxy with header `CF-Connecting-IP: 203.0.113.5`
- **WHEN** the proxy forwards the request to the Render backend
- **THEN** the outgoing request's `X-Forwarded-For` header SHALL include `203.0.113.5`

<!-- @trace
source: add-render-wake-proxy
updated: 2026-08-06
code:
  - cloudflare-proxy/worker.js
  - client/src/components/LoadingScreen.vue
  - cloudflare-proxy/wrangler.toml
-->