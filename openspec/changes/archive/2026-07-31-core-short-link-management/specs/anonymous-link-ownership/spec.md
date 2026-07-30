## ADDED Requirements

### Requirement: Anonymous owner is created transactionally
The system SHALL create an `AnonymousOwner` only when a browser successfully creates its first short link, and SHALL create the owner and link in one database transaction.

#### Scenario: First successful link creation
- **WHEN** a browser without a valid owner Cookie submits a valid new link
- **THEN** the system creates one owner and one owned link atomically and returns an owner Cookie

#### Scenario: Empty list visit
- **WHEN** a browser without a valid owner Cookie requests its link list
- **THEN** the system returns an empty list without creating an owner

#### Scenario: First creation fails
- **WHEN** a browser without a valid owner Cookie submits an invalid or unavailable alias
- **THEN** the system creates neither an owner nor a link

### Requirement: Owner credentials are protected
The system MUST issue a high-entropy owner token in an HttpOnly Cookie and MUST persist only a cryptographic hash of that token. The Cookie MUST use SameSite=Lax and MUST use Secure in production.

#### Scenario: Owner token is issued
- **WHEN** the first owned link transaction succeeds
- **THEN** the response sets the protected Cookie and the database contains no plaintext token

### Requirement: Management authorization is owner-scoped
The system SHALL authorize every management read and mutation using the valid anonymous owner and SHALL constrain link access by both internal link id and owner id.

#### Scenario: Owner manages own link
- **WHEN** a valid owner requests a management operation for its own link id
- **THEN** the operation proceeds according to the link rules

#### Scenario: Owner requests another owner's link
- **WHEN** a valid owner requests a management operation for a link id owned by another owner
- **THEN** the system returns `404 LINK_NOT_FOUND` and does not reveal ownership

#### Scenario: Missing or invalid credential
- **WHEN** a protected management mutation has no valid owner credential
- **THEN** the system returns `401 OWNER_AUTH_REQUIRED`

### Requirement: Ownership uses sliding expiry
The owner Cookie and owner `expiresAt` SHALL expire 365 days after the latest successful owner-authenticated management read or mutation. Public link visits MUST NOT renew ownership.

#### Scenario: Management access renews ownership
- **WHEN** a valid owner successfully loads its list or performs an authorized link mutation
- **THEN** the Cookie and owner expiry advance to 365 days from that operation

#### Scenario: Public visit does not renew ownership
- **WHEN** any visitor resolves or unlocks a public link
- **THEN** the owner's expiry remains unchanged

#### Scenario: Ownership expires
- **WHEN** a browser presents a token for an owner whose expiry is in the past
- **THEN** management access is denied while existing links and aliases remain stored

### Requirement: Management mutations resist cross-site requests
The system MUST reject management mutations from untrusted origins, MUST require JSON request bodies for JSON mutation endpoints, and MUST NOT enable permissive credentialed CORS.

#### Scenario: Untrusted mutation origin
- **WHEN** a management mutation carries an Origin that is not configured as trusted
- **THEN** the system rejects the request without modifying data
