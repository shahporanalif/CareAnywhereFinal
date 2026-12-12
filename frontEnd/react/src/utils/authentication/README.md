# Offline session boundary

The current browser workspace is local-only and has no authenticated identity.
Before public release, use online enrollment and a server-signed, short-lived offline grant. Verify its pinned signing key, issuer, audience, subject, device binding, signature and expiry before unlocking that subject's local records. Define a clock rollback policy and refresh and revocation behavior on reconnect. Keep encrypted medical data partitioned by authenticated user, with locally protected keys and explicit lock, logout and wipe behavior. Never infer identity from browser state or silently grant access to expired sessions.
