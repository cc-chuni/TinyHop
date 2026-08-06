## MODIFIED Requirements

### Requirement: Proxy displays a fallback loading page during cold start
The system SHALL return a self-contained HTML loading page when the Render backend does not respond within the timeout threshold, and this page SHALL automatically retry in the background without a full page reload on every attempt.

#### Scenario: Backend does not respond within timeout
- **WHEN** the Render backend has not returned a response within the configured timeout of the proxy's request
- **THEN** the proxy SHALL return an HTTP 503 response containing the loading page HTML, marked with `<meta name="tinyhop-wake-proxy" content="loading" />`, and the page SHALL poll its own URL via `fetch` every 2 seconds without a full page navigation until that marker is absent from the response, at which point it SHALL perform exactly one full page reload

#### Scenario: Backend request fails with a network error
- **WHEN** the proxy's fetch call to the Render backend throws an exception before any response is received
- **THEN** the proxy SHALL treat this the same as a timeout and return the loading page HTML with an HTTP 503 status, and MUST NOT expose the raw exception to the client

### Requirement: Proxy replaces any non-application HTML response with its own loading page
The system SHALL detect when the Render backend has responded within the timeout threshold with an HTML response that is not TinyHop's own application shell, and SHALL return the proxy's own loading page in that case instead of passing the unrecognized response through.

#### Scenario: Backend responds quickly with a non-application HTML page
- **WHEN** the Render backend returns an HTML response within the configured timeout, and that response body does not contain the marker `<title>TinyHop</title>`
- **THEN** the proxy SHALL return its own loading page HTML with an HTTP 503 status instead of the unrecognized response, MUST NOT forward the unrecognized response body to the client

#### Scenario: Backend responds with the application shell
- **WHEN** the Render backend returns an HTML response within the configured timeout, and that response body contains `<title>TinyHop</title>`
- **THEN** the proxy SHALL forward that response to the client unmodified
