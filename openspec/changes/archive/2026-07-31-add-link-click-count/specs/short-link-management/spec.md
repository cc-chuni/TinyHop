## ADDED Requirements

### Requirement: List responses include click count
The system SHALL include each link's cumulative click count in owner-facing list and creation responses, and SHALL NOT include click count in public resolution responses.

#### Scenario: List includes click count
- **WHEN** an owner requests their link list
- **THEN** each returned link includes its current click count

#### Scenario: Newly created link starts at zero
- **WHEN** an owner creates a new link
- **THEN** the created link's click count is 0

#### Scenario: Public resolution omits click count
- **WHEN** a visitor receives a public resolution or unlock response
- **THEN** the response does not contain a click count field
