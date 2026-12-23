# src/testing

Test helpers the kits import in their own suites (`@merqo/ui/testing`).

- `admin-contract.ts`: `checkAdminContract`, which holds a kit's `app/admin` folder and manifest to the portal standard. It returns problem strings and imports no test framework.
- `render-smoke.ts`: `renderSmoke`, a page-error and console check over a list of routes.
- `totp.ts`: `totpCode`, for MFA flows in end-to-end tests.
- `global-setup.ts`: `createAuthenticatedGlobalSetup`, a Playwright global setup that stores signed-in state.

Rule: test-only. Never import this folder from application code, and use test accounts only.
