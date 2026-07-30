## ADDED Requirements

### Requirement: Owner can create a short link
The system SHALL allow an anonymous owner to create a link with an absolute HTTP/HTTPS destination of at most 4096 characters, an optional alias, an optional note of at most 500 characters, an optional password, and an activation state. The stored destination SHALL preserve its complete query string, including UTM parameters.

#### Scenario: Create with custom alias
- **WHEN** an owner submits a valid destination and available custom alias
- **THEN** the system persists the link and returns its management representation in `{ "data": ... }`

#### Scenario: Preserve UTM destination
- **WHEN** the destination is `https://example.com/sale?utm_source=newsletter&utm_medium=email&utm_campaign=summer`
- **THEN** the stored destination contains the complete unchanged query string

#### Scenario: Invalid destination
- **WHEN** a destination is not absolute HTTP/HTTPS or exceeds 4096 characters
- **THEN** the system returns `400 VALIDATION_ERROR` and creates no link

### Requirement: Aliases follow one canonical format
The system SHALL lowercase custom aliases and SHALL accept only 3–40 characters from `a-z`, `0-9`, and `-`. An alias MUST NOT start or end with `-`, contain consecutive `--`, or equal a reserved first-level application route.

#### Scenario: Uppercase input is normalized
- **WHEN** the user enters `Summer-Sale`
- **THEN** the canonical alias preview and submitted alias are `summer-sale`

#### Scenario: Alias boundary validation
- **WHEN** an alias violates the character, length, hyphen, or reserved-route rule
- **THEN** the system returns `400 VALIDATION_ERROR` with alias field detail

##### Example: Alias cases
| Input | Expected output | Notes |
| ----- | --------------- | ----- |
| `abc` | `abc` | minimum valid length |
| `Summer-25` | `summer-25` | normalized |
| `-sale` | validation error | leading hyphen |
| `summer--sale` | validation error | consecutive hyphens |
| `api` | alias unavailable | reserved route |

### Requirement: System can generate an alias
When no custom alias is supplied, the system SHALL generate a seven-character lowercase alphanumeric alias, SHALL retry a collision at most five times, and MUST enforce global uniqueness with the database constraint.

#### Scenario: Generated alias succeeds
- **WHEN** an owner creates a valid link without an alias and a generated candidate is unique
- **THEN** the system persists and returns that seven-character alias

#### Scenario: Collision retries are exhausted
- **WHEN** all five generated candidates collide
- **THEN** the system returns a stable server error and persists no partial owner or link data

### Requirement: Passwords and notes are stored safely
An optional link password SHALL contain 6–64 visible ASCII characters without spaces or control characters, and the system MUST store only its bcrypt hash. The system SHALL store only the user's final editable note and MUST NOT persist fetched title or description separately.

#### Scenario: Valid password is provided
- **WHEN** an owner creates a link with a valid password
- **THEN** the database stores a bcrypt hash and no plaintext password

#### Scenario: Invalid password is provided
- **WHEN** the password violates length or character rules
- **THEN** the system returns `400 VALIDATION_ERROR` with password field detail

### Requirement: Owner can list owned links
The system SHALL return only the current owner's non-deleted links and SHALL support search across alias, destination, and note, active/inactive status filtering, and page-number pagination. Page size SHALL default to 20 and MUST NOT exceed 100.

#### Scenario: Paginated list
- **WHEN** an owner requests page 2 with page size 20
- **THEN** the response contains the second owned page plus `page`, `pageSize`, `totalItems`, and `totalPages`

#### Scenario: Search and status filter
- **WHEN** an owner supplies search text and status `active`
- **THEN** every returned non-deleted link belongs to the owner, matches the text in alias, destination, or note, and is active

#### Scenario: Sensitive fields are omitted
- **WHEN** the link list is returned
- **THEN** no owner token hash or password hash is present

### Requirement: Owner can change activation status
The system SHALL expose a dedicated owner-scoped status mutation that changes only `isActive` for a non-deleted link.

#### Scenario: Disable an active link
- **WHEN** the owner sends a valid status mutation with `isActive` set to false
- **THEN** the link becomes inactive and the response contains its updated safe representation

### Requirement: Owner can retire a link
The system SHALL retire a link by setting `deletedAt` and disabling it. A retired alias MUST remain globally occupied and MUST NOT be restored or reassigned.

#### Scenario: Retire owned link
- **WHEN** the owner confirms deletion of its non-deleted link
- **THEN** the link disappears from management lists and no longer resolves publicly

#### Scenario: Reuse retired alias
- **WHEN** any owner attempts to create a link with a retired alias
- **THEN** the system returns `409 ALIAS_UNAVAILABLE`

### Requirement: API responses use a uniform envelope
Successful JSON responses SHALL use `{ "data": ... }`. JSON failures SHALL use `{ "error": { "code": string, "message": string, "fields"?: object } }`.

#### Scenario: Field validation fails
- **WHEN** a request contains invalid fields
- **THEN** the response is `400 VALIDATION_ERROR` and identifies applicable fields in the error envelope
