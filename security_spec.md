# MGM 3-9 포스 · 키오스크 Security Specification

## Context
This application is a live school/event booth POS & Kiosk system with no personal user accounts or PII (no email, phone, address, or profile documents). All 3 operational screens (Customer Kiosk, Counter Staff POS, Concession Staff POS) must read menus and synchronize orders in real time without Google Sign-In.

Because there is no account-based auth gate on kiosk/POS collections, security focuses on strict schema validation, boundary enforcement, valid document ID regex guards, immutable field checks, temporal integrity (`request.time`), strict status state transitions, and terminal state locking.

## Data Invariants
1. Every document ID in `menus`, `orders`, `boothStats`, and `ticketLogs` must match `^[a-zA-Z0-9_\-]+$` and be `<= 128` characters.
2. `menus` documents may only contain the exact schema fields, with `zone` in `['counter', 'concession']`, `price` between `0` and `1000000`, `ticketCount` between `0` and `100`, and `createdAt == request.time` on creation.
3. `orders` documents must have `items.size() >= 1 && items.size() <= 20`, valid `source`, valid `status`, non-negative totals, `team` in `['team1', 'team2', 'none']`, and strict state transitions (`waiting_accept -> accepted -> completed`, or `cancelled` from non-terminal states). Once `completed` or `cancelled`, status is locked.
4. `boothStats/summary` only allows doc ID `'summary'`, numeric non-negative `team1Tickets`, `team2Tickets`, `orderSeq`, and `updatedAt == request.time`.
5. `ticketLogs` documents are append-only audit records (no `update` allowed) with `team` in `['team1', 'team2']`, `delta` within `[-100000, 100000]`, and `createdAt == request.time`.
6. No PII fields or undeclared shadow fields are permitted in any collection.

## Dirty Dozen Adversarial Payloads
1. Shadow field injection on `menus` create (`{ ..., isAdmin: true }`) -> DENIED
2. Oversized menu name (`name` length 61+) -> DENIED
3. Negative menu price (`price: -1000`) -> DENIED
4. Invalid menu zone (`zone: "secret"`) -> DENIED
5. Client-forged `createdAt` timestamp on `orders` create -> DENIED
6. Unbounded `items` array (`items.length = 21`) on `orders` create -> DENIED
7. Empty `items` array (`items.length = 0`) on `orders` create -> DENIED
8. State shortcutting (`waiting_accept` -> `completed` bypassing `accepted`) -> DENIED on kiosk orders
9. Terminal state tampering (`completed` -> `waiting_accept`) -> DENIED
10. Invalid document ID poisoning on `menus` (`id = "../../etc/passwd"` or length > 128) -> DENIED
11. Mutating an immutable `ticketLogs` document (`update`) -> DENIED
12. Negative ticket count on `boothStats/summary` (`team1Tickets: -5`) -> DENIED
