## ADDED Requirements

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
