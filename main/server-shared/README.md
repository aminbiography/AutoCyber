# Shared server Components

Reusable server-side modules used across AutoCyber domains.

- `authentication/` — identity and authorization adapters
- `logging/` — structured logging and audit events
- `validation/` — shared request and input validation
- `utilities/` — non-domain-specific helpers

Keep domain-specific business logic inside the owning domain's `server/services/`.

- `contact/` — shared public contact-form endpoint and its mail configuration.
