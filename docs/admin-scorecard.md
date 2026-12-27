# Admin portal scorecard

Where each kit's staff `/admin` portal stands against the standard, read from
each repo's `origin/staging`. It records what the code does, not what is planned.

| Kit (sha) | Manifest declared | Required sections (Overview, Vendors, Activity) | Vendor list: search, filter, paging | Vendor detail page | Activity: filters and paging | All writes audited | Risk levels and reasons on writes | Access check on every page and action | Contract test on | Lint rule on |
|---|---|---|---|---|---|---|---|---|---|---|
| qkit (`4be152a4`) | No | Partly: no Activity page, the audit log sits on Overview | Partly: paging only | Yes | No: latest 60 on Overview | Yes | No | Yes | No | No |
| paykit (`cd1a42c`) | Yes | Yes | Yes: search, Status filter and paging | Yes (`vendors/[id]`) | Yes | None yet: no admin writes | None yet | Yes | Yes | Yes |
| printkit (`b36a113`) | Yes | Yes | Yes: search, Status filter and paging | Yes (`vendors/[id]`) | Yes | Yes | Yes: Support reprint and cancel are high, with a required reason and `strictAudit`; the other writes are low or medium | Yes: metadata checks membership only, through `adminMetadata` | Yes | Yes |
| loopkit (`4f987da`) | Yes | Yes | Yes: search and paging; no Status filter, as LoopKit defines no vendor statuses | Yes (`vendors/[id]`) | Yes: filtered and paged in SQL | Yes | Yes: program off is medium, program on is low, card removal is severe with a required reason and a typed phone (the server requires the reason; the typed phrase is checked in the dialog only) | Yes | Yes | Yes |
| stockkit (`6fa5e44`) | Yes | Yes | Yes | Yes (`vendors/[id]`) | Yes | None yet: no admin writes | None yet | Yes | Yes | Yes |
| hub, merqo (`c748cf5`) | No | Yes | Yes: paged in the browser, 20 a page | Yes (`vendors/[email]`) | Partly: 25 a page and a "Hide view events" filter, over the latest 100 | Yes | Partly: some subscription and trial actions take a reason, no risk levels | Partly: `generateMetadata` on the vendor page has none, it only echoes the URL | No | No |

## What the columns mean

- **Manifest declared**: the kit calls `defineAdmin`.
- **Vendor list** and **Activity**: paging in the browser counts. An Activity
  page that reads only a fixed number of recent rows is at most Partly.
- **All writes audited**: every server action under `app/admin` that changes
  data writes an audit row. Sign-out is not counted.
- **Risk levels and reasons**: writes carry a risk level, and high and severe
  ones require a reason.
- **Access check**: every page and staff action checks first. `merqoAdminAccess`
  also reports the sign-out action in the qkit layout,
  which needs no admin rights and is not counted. printkit's `adminMetadata`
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
