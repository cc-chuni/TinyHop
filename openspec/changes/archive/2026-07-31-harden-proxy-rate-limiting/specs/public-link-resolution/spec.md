## MODIFIED Requirements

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
