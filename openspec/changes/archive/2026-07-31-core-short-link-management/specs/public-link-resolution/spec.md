## ADDED Requirements

### Requirement: Active unprotected links redirect
The system SHALL redirect a public request for an active, non-deleted, unprotected alias to its complete stored destination URL.

#### Scenario: Resolve active link
- **WHEN** a visitor requests an active unprotected alias
- **THEN** the server returns an HTTP redirect to the stored destination including its complete query string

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

### Requirement: Password attempts are rate limited
The system MUST rate limit password verification attempts using a stable public request policy.

#### Scenario: Limit is exceeded
- **WHEN** a visitor exceeds the configured password-attempt threshold
- **THEN** the system returns `429 RATE_LIMITED` without verifying another password

### Requirement: Unavailable states are indistinguishable
Unknown, inactive, and retired aliases SHALL return the same `404 LINK_UNAVAILABLE` public contract and SHALL render the same unavailable experience without disclosing the internal state.

#### Scenario: Public alias is unavailable
- **WHEN** a visitor requests an unknown, inactive, or retired alias
- **THEN** the response and visible unavailable page are indistinguishable across all three states

### Requirement: Public access does not expose management data
Public resolution and unlock responses MUST NOT expose internal ids, owner data, password hashes, deletion timestamps, or inactive-state details.

#### Scenario: Public response is inspected
- **WHEN** a visitor receives a public resolution, unlock, or unavailable response
- **THEN** it contains only data required for the public flow
