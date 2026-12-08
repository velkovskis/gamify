# Phone-only storage, no accounts

All data lives in a SQLite database on the user's phone; there are no accounts and no server. The app has one user, must work offline, and a backend (auth, hosting, offline sync, conflict handling) would cost more than the whole core loop while only buying backup, which manual Export/Import of a single file covers, including the planned Android → iOS move.

## Considered Options

- **Hosted backend with accounts (Supabase/Firebase)**: rejected for now; it gives multi-device use and social features, which nobody needs yet.

## Consequences

- Uninstalling, resetting, or losing the phone loses everything since the last Export, so the app nags when the last Export is older than 2 weeks.
- Every record gets a unique ID and a last-changed timestamp from day one, so a sync backend can be added later without restructuring stored data.
