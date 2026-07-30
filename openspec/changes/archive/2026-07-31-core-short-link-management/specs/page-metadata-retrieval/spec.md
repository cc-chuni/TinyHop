## ADDED Requirements

### Requirement: Owner can retrieve metadata for note assistance
The system SHALL accept a valid absolute HTTP/HTTPS destination and return the remote HTML title and description as temporary note assistance. Metadata retrieval failure MUST NOT prevent manual note entry or later link creation.

#### Scenario: HTML metadata is retrieved
- **WHEN** an owner requests metadata for an allowed HTML page containing a title and description
- **THEN** the API returns `{ "data": { "title": string, "description": string } }` without persisting either value

#### Scenario: Retrieval fails
- **WHEN** the destination times out, returns unsupported content, exceeds the size limit, or fails a safety check
- **THEN** the API returns a stable metadata error and the creation form remains editable

### Requirement: Metadata retrieval prevents SSRF
The metadata service MUST allow only HTTP/HTTPS, MUST resolve and reject loopback, private, link-local, and otherwise non-public targets before connecting, and MUST repeat destination validation after every redirect.

#### Scenario: Private address is requested directly
- **WHEN** metadata retrieval resolves to a private or local address
- **THEN** the system rejects the request without connecting to that target

#### Scenario: Redirect reaches private address
- **WHEN** an allowed public URL redirects to a private or local address
- **THEN** the system rejects the redirected request without connecting to that target

### Requirement: Metadata resource usage is bounded
The metadata service MUST enforce configured redirect, timeout, response-size, HTML content-type, and request-rate limits, and MUST NOT execute remote JavaScript.

#### Scenario: Response exceeds a safety bound
- **WHEN** a metadata request exceeds any configured redirect, time, size, content-type, or rate limit
- **THEN** the system terminates processing and returns the corresponding stable error

#### Scenario: Page requires JavaScript
- **WHEN** metadata exists only after client-side JavaScript execution
- **THEN** the service returns only metadata present in the fetched HTML and executes no script
