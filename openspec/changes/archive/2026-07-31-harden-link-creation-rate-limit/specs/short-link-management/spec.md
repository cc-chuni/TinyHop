## ADDED Requirements

### Requirement: Link creation is rate limited
The system SHALL rate limit link creation attempts using a stable public request policy keyed by the requester's address.

#### Scenario: Limit is exceeded
- **WHEN** a visitor exceeds the configured creation-attempt threshold within the configured window
- **THEN** the system returns `429 RATE_LIMITED` without creating another link

#### Scenario: Limit is not exceeded
- **WHEN** a visitor creates links at or below the configured threshold within the configured window
- **THEN** each request is processed normally and creates the requested link
