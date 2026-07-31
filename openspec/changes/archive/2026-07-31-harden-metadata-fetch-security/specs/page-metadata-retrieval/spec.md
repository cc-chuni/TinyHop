## MODIFIED Requirements

### Requirement: Metadata retrieval prevents SSRF
The metadata service MUST allow only HTTP/HTTPS, MUST resolve and reject loopback, private, link-local, and otherwise non-public targets before connecting, MUST connect only to an address from that completed validation, and MUST repeat destination validation and connection pinning after every redirect.

#### Scenario: Private address is requested directly
- **WHEN** metadata retrieval resolves to a private or local address
- **THEN** the system rejects the request without connecting to that target

#### Scenario: Redirect reaches private address
- **WHEN** an allowed public URL redirects to a private or local address
- **THEN** the system rejects the redirected request without connecting to that target

#### Scenario: DNS answer changes after validation
- **WHEN** a hostname has passed validation with a public address and a later DNS answer would return a private address
- **THEN** the metadata connection uses only the validated public address and performs no unbound second lookup
