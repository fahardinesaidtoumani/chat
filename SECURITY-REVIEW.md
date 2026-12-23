# Security review

This focused review examined unauthenticated push-notification test endpoints.

| # | Severity | File | Lines | Finding | Confidence |
|---|----------|------|-------|---------|------------|
| 1 | 🟡 MEDIUM | `src/app/api/notifications/test/route.ts` | 12–19, 80–83 | The endpoint accepted a caller-selected user ID and sent a push notification to that user's subscriptions without authentication. | 9/10 |
| 2 | 🟡 MEDIUM | `src/app/api/notifications/test-message/route.ts` | 8–18, 28–35 | The endpoint accepted caller-controlled conversation and sender data, allowing unsolicited or spoofed notifications to conversation participants. | 9/10 |

Both findings are mitigated by blocking notification test and diagnostic routes in production. Keep development servers private; these routes remain available in development for local testing.
