# Scope design — reconstructed v0.1

Derived from actual source, pending team design review.

```mermaid
flowchart LR
    Login[Localized login page] --> Auth[Express auth / JWT]
    Auth --> Dash[Role dashboard]
    Dash --> Reservations[Reservation and room selection]
    Reservations --> Verify[Verify guest identity]
    Verify --> Upload[Upload ID via Cloudinary]
    Upload --> CheckIn[POST reservation check-in]
    CheckIn --> DB[(Prisma / PostgreSQL)]
    DB --> Result[Checked-in reservation / occupied room / folio]
```

Shared dependencies: auth guards, RBAC, validation, API client, localization, room availability, guest records, reservation services, upload provider, sockets and notifications. Check-in validates identity fields and reservation state; test expectations are recorded in `tests/check-in-test-cases.md`.
