# Admin portal scorecard

Where each kit's staff `/admin` portal stands against the standard, read from
each repo's `origin/staging`. It records what the code does, not what is planned.

| Kit (sha) | Manifest declared | Required sections (Overview, Vendors, Activity) | Vendor list: search, filter, paging | Vendor detail page | Activity: filters and paging | All writes audited | Risk levels and reasons on writes | Access check on every page and action | Contract test on | Lint rule on |
|---|---|---|---|---|---|---|---|---|---|---|
| qkit (`0b1a5c12`) | Yes | Yes | Yes: search, Status filter and paging | Yes (`vendors/[id]`) | Yes: filtered and paged in SQL | Yes | Yes: resolving a help request is low, the banner and the landing page listing are medium; no write is high or severe | Yes | Yes | Yes |
| paykit (`cd1a42c`) | Yes | Yes | Yes: search, Status filter and paging | Yes (`vendors/[id]`) | Yes | None yet: no admin writes | None yet | Yes | Yes | Yes |
| printkit (`b36a113`) | Yes | Yes | Yes: search, Status filter and paging | Yes (`vendors/[id]`) | Yes | Yes | Yes: Support reprint and cancel are high, with a required reason and `strictAudit`; the other writes are low or medium | Yes: metadata checks membership only, through `adminMetadata` | Yes | Yes |
| loopkit (`4f987da`) | Yes | Yes | Yes: search and paging; no Status filter, as LoopKit defines no vendor statuses | Yes (`vendors/[id]`) | Yes: filtered and paged in SQL | Yes | Yes: program off is medium, program on is low, card removal is severe with a required reason and a typed phone (the server requires the reason; the typed phrase is checked in the dialog only) | Yes | Yes | Yes |
| stockkit (`6fa5e44`) | Yes | Yes | Yes | Yes (`vendors/[id]`) | Yes | None yet: no admin writes | None yet | Yes | Yes | Yes |
| hub, merqo (`2e31e10`) | Yes | Yes | Yes: search, Status and Kit filters and paging | Yes (`vendors/[id]`) | Yes: filtered and paged in SQL, view events hidden by default | Yes | Yes: high and severe writes require a reason, and payment delete is severe (the typed phrase is checked in the dialog only). A grant that replaces a plan is medium, so the old plan's cancel row has no reason | Yes | Yes | Yes |

## What the columns mean

- **Manifest declared**: the kit calls `defineAdmin`.
- **Vendor list** and **Activity**: paging in the browser counts. An Activity
  page that reads only a fixed number of recent rows is at most Partly.
- **All writes audited**: every server action under `app/admin` that changes
  data writes an audit row. Sign-out is not counted.
- **Risk levels and reasons**: writes carry a risk level, and high and severe
  ones require a reason.
- **Access check**: every page and staff action checks first. qkit turns
  `merqoAdminAccess` off for the sign-out action in its layout, which needs no
  admin rights and is not counted. printkit's `adminMetadata`
  checks membership but not the second factor, so printkit leaves it out of
  `runners` and turns the rule off on each `generateMetadata` with that reason.
- **Contract test on** and **Lint rule on**: the kit runs `checkAdminContract`
  and `merqoAdminAccess` itself. See
  [Enforcing the admin standard](../README.md#enforcing-the-admin-standard).

## How to update this

1. `git fetch origin staging` in each kit and note
   `git log -1 --format=%h origin/staging`.
2. Read `src/app/admin` at that commit (`git show origin/staging:<path>`), not
   the local checkout.
3. For the access column, run `merqoAdminAccess` over that folder (the hub's
   check is `requireMerqoTeam`). Once a kit has the rule and the contract test
   on, its own CI answers those columns.
4. Change the row and its sha together.
