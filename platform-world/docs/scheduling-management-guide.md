# Scheduling operations guide

[简体中文](scheduling-management-guide.zh-CN.md) · [PW documentation](README.md)

Scheduling stores shifts and team assignments by Shanghai business date. Administrators set up the configuration, operators assign teams for a date, and readers retrieve schedules from the calendar, the records page, or the API.

| Page | Path | Use |
| --- | --- | --- |
| Schedule calendar | `/scheduling/calendar` | Browse by month, open the list for a date, and add records with write access |
| Records | `/scheduling/records` | Filter by date range and source, browse pages, open details, and edit fields |
| Configuration | `/scheduling/config` | Maintain teams, revisions, shifts, and custom fields |

```mermaid
erDiagram
    scheduling_versions ||--o{ scheduling_shifts : configures
    scheduling_versions |o--o{ scheduling_main : applies_to
    scheduling_main ||--|{ scheduling_assignments : contains
    scheduling_shifts |o--o{ scheduling_assignments : snapshots
    scheduling_teams |o--o{ scheduling_assignments : snapshots
    scheduling_fields }o..o{ scheduling_main : defines_record_items
    scheduling_fields }o..o{ scheduling_assignments : defines_shift_items
```

Field definitions determine how users enter and view the two levels of `items`. The lines from field definitions show how they describe field values. Both `items` columns store JSON without foreign keys to the field definition table.

Use synthetic data only in an authorized isolated environment. Shift dates and filters together in Asia/Shanghai. Use past sample times with `+08:00`. Check keys first and replace occupied ones throughout. Records may persist. Submit each event once to one backend. Reconcile uncertain results before further action. Never retry automatically or write via the other backend. Sign in again after switching.

## If the menu is absent

1. Ask operations to check [deployment](../deployment/README.md) for adoption. Both TS and JS builds hide the new entry by default with `VITE_SCHEDULING_ADOPTED` off. Backend adoption is separately opt-in. Check Python `SCHEDULING_ADOPTED` and effective C# `Modules:Scheduling:Adopted` (mapped from the same flag for local business input). Look for `scheduling.not_adopted` and code 503 when off. Private C# responses may carry HTTP 200. These are deployment settings.
2. Activation needs at least one enabled shift. Enable both for this example. If the date has no shifts check the effective date, disabled state and superseding versions, then refresh. Scheduling uses its own teams and shifts. Order and task fields are text and create no plan. Substitute `GUIDE-A-001` throughout the Web exercise and keep the separate second coil number for integration.

## 1. Set up Scheduling

Use a platform administrator account or an account with access to the Configuration page and both `scheduling.config` and `scheduling.read`. Loading the Teams and Custom fields lists requires `scheduling.read`. The walkthrough uses synthetic data for `2027-01-20`. In an authorized environment, choose an available Shanghai business date. A new revision can take effect today or on a future date. If you change the date, adjust the subsequent record dates, overnight queries, and example order and task numbers together.

1. Under **Configuration → Teams → Add**, create **Demo Team A** and **Demo Team B**. Enter **Lead A** and **Lead B** as the respective leads, set **Members** to `8` for each team and **Status** to **Enabled**, and leave the phone blank. Both teams should appear as enabled after saving.
2. Under **Configuration → Revisions → Add**, enter `GUIDE-V1` as the **Version code** and **Demo two shifts** as the **Revision name**. Save and check that the revision is a **Draft**.
3. Click **Configure** on that revision and add the two shifts below. After saving, check that the revision lists `2 / 2` enabled shifts. Each shift code must be unique within the revision.
4. Under **Configuration → Custom fields**, check **Work content** and add the sample fields below. If a key already exists, confirm its type and scope. After saving, verify the Enabled, Required, and Show in list settings.
5. Return to **Configuration → Revisions** and click **Enable** on `GUIDE-V1`. Set the **Effective date** to `2027-01-20` and confirm. A future revision shows **Scheduled**. On the applicable business date it shows **Active**. Select the example date when adding a schedule to see the revision and both enabled shifts.

| Shift name | Shift code | Start | End | Ends next day | Sort order | Enabled |
| --- | --- | --- | --- | --- | --- | --- |
| Day shift | `day` | 08:00 | 20:00 | No | 1 | Yes |
| Night shift | `night` | 20:00 | 08:00 | Yes | 2 | Yes |

| Field key | Chinese / English label | Type | Scope | Required | Show in list | Origin |
| --- | --- | --- | --- | --- | --- | --- |
| `workContent` | 工作内容 / Work content | Multiline | Per shift | No | Yes | Initial default |
| `orderNo` | 关联订单 / Order No. | Short text | Daily record | No | Yes | Example |
| `taskNo` | 任务号 / Task No. | Short text | Daily record | Yes | Yes | Example |
| `productionTarget` | 生产目标 / Production target | Number | Per shift | Yes | Yes | Example |

Enable all four fields for the example. You can use sort orders `0`, `10`, `20`, and `30`. Enabled fields appear in forms, required fields are checked on creation, and **Show in list** adds a column. Enter daily record fields once per record and per-shift fields separately for each scheduled shift. Use a single line for short text, line breaks in multiline text, and numeric values for number fields. Disabling a field preserves saved values.

## 2. Create, review, and correct a schedule

Use a platform administrator account or an account with access to the relevant pages. Viewing Records and Schedule calendar requires `scheduling.read`. Adding schedules or editing fields in Records also requires `scheduling.write`.

1. Under **Records → Add**, select `2027-01-20` and confirm that `GUIDE-V1` is effective. In the daily record section enter order `MO-20270120-001` and task `COIL-20270120-001`. Select both shifts and enter the teams and fields below.
2. Click **Save**. If any required fields are missing, fill them in using the inline messages or click **Go to next issue**. After saving, check for the new record ID in the daily list.
3. Go to **Schedule calendar** and select January 2027. Check that January 20 shows the team summary and hover over the date to see the schedule summary. Select January 20 to open the **Daily schedule**.
4. Check the date range and source filters. A manually created record shows **Manual entry**. Click **Search** after editing the filters, use the pagination controls below the list, or click **Reset** to clear the filters. Click **Details** on the record to confirm the order, task, and times for both shifts.
5. To correct a target, click **Edit fields** on the record. For example, change the night target from `100` to `105`, save, and reopen the details. This operation merges editable daily record and per-shift values while keeping the recorded date, revision, teams, and times. Fields made required after a record was created may be left untouched during an edit. Any changed value must pass that field's validation.

| Shift | Team | Work content | Production target |
| --- | --- | --- | --- |
| Day | Demo Team A | First article inspection | 120 |
| Night | Demo Team B | Production and handover | 100 |

## 3. Switch and disable revisions, then query overnight shifts

A published revision's shifts are frozen. To make a change, use **Configuration → Revisions → Copy to draft**, choose a new code, adjust the shifts, and publish the copy. Scheduling looks up the latest publication date on or before the selected schedule date. A new publication takes over from its effective date. Existing schedules retain their shift snapshots.

| Action | What to check in this example |
| --- | --- |
| Cancel a scheduled revision before it takes effect | Copy `GUIDE-V1` to `GUIDE-V2` and publish it for `2027-01-22`. Before January 22, use **Disable** on that row and enter a date from the current business date through January 22, inclusive. Cancellation removes that revision from date selection. If `GUIDE-V1` is still in effect, it continues to apply on January 22. |
| Disable a currently effective revision | On January 20 after `GUIDE-V1` is active and the schedule has been saved, set its disable date to `2027-01-21`. Without a successor, January 21 shows `version: null` and `shifts: []` in effective configuration. New schedules are blocked and earlier revisions do not resume automatically. |
| Read history and overnight assignments | The January 20 record still appears in that day's list and details. Its night shift ends at 08:00 on January 21. A query at 02:00 on January 21 can still match the saved night shift even if there is no effective revision for January 21. |

Time queries take an RFC 3339 timestamp with an explicit offset and match saved assignments using `start <= at < end`. In the example, 20:00 on January 20 belongs to the night assignment. At 08:00 on January 21 that assignment has ended. An overnight shift belongs to its start date. The API returns every match if assignments overlap. Migrated rows with missing shift start or end times are excluded from time queries.

## 4. API integration

### Public API

In current Swagger, use Scheduling - Configuration - Integration (GET /effective-config), Scheduling - Records - Integration (POST /records, GET /records, GET /records/{id}), Scheduling - Shifts - Integration (GET /current-shift) and Scheduling - Teams - Integration (GET /teams). The prefix is `/api/v1/integration/scheduling`. After `SCHEDULING_ADOPTED` is enabled, clients that can reach the API can read and create schedules without credentials. Deployment network controls determine reachability. Confirm that the caller is on an authorized network before integrating. The public team response omits phone numbers.

| Method and relative path | Use |
| --- | --- |
| `GET /effective-config?date=2027-01-20` | Read the effective revision, enabled shifts, and enabled fields for a business date |
| `GET /teams` | Find enabled teams and their IDs |
| `POST /records` | Create an idempotent schedule with source `integration` |
| `GET /records` | List records using `startDate`, `endDate`, `source`, `page`, and `pageSize` |
| `GET /records/{id}` | Read a record and its shift snapshots by record ID |
| `GET /current-shift?at=…` | Find every matching shift at a time with an explicit UTC offset |

The list includes both dates, matches source exactly, accepts 1 to 100 rows per page, and sorts by business date and record ID in descending order. Successful responses include `code`, `message`, `data`, and `timestamp`, with `code` set to `200`.

Run the terminal example before the disabling steps. Set `BASE` to the authorized backend address and replace the sample IDs with the IDs from the lookups. The push creates a separate schedule, so the sample reuses the order number with another coil, `COIL-20270120-002`. Preserve the case of shift codes and `items` keys. The optional `versionId` rejects a submission based on a stale revision.

```sh
BASE='https://pw.example.invalid/api/v1/integration/scheduling'
curl --fail-with-body "$BASE/effective-config?date=2027-01-20"
curl --fail-with-body "$BASE/teams"

# Replace these example IDs with the IDs returned by the two queries above.
VERSION_ID=11
DAY_TEAM_ID=21
NIGHT_TEAM_ID=22

push_schedule() {
  curl --fail-with-body --json @- "$BASE/records" <<JSON
{
  "externalRef": "EXAMPLE-SCHEDULE-20270120-01",
  "date": "2027-01-20",
  "versionId": $VERSION_ID,
  "items": {"orderNo": "MO-20270120-001", "taskNo": "COIL-20270120-002"},
  "shifts": [
    {"shiftCode": "day", "teamId": $DAY_TEAM_ID, "items": {"workContent": "First article inspection", "productionTarget": 120}},
    {"shiftCode": "night", "teamId": $NIGHT_TEAM_ID, "items": {"workContent": "Production and handover", "productionTarget": 100}}
  ]
}
JSON
}

push_schedule
```

The first success should return `data.created: true`. Run `push_schedule` again and expect the same `data.id` with `data.created: false`. Keep `externalRef` and change the night target from `100` to `101` before retrying to verify HTTP 409 with `scheduling.replay_conflict`. Reordering object keys or the shifts array leaves the original request fingerprint unchanged. All public callers share the `externalRef` namespace. Replay is checked before dynamic configuration, so an equivalent retry of a saved request can still return that record.

```sh
RECORD_ID=123  # Replace with the POST response data.id.
curl --fail-with-body "$BASE/records/$RECORD_ID"
curl --fail-with-body "$BASE/records?startDate=2027-01-20&endDate=2027-01-20&source=integration&page=1&pageSize=20"
curl --fail-with-body --get --data-urlencode 'at=2027-01-21T02:00:00+08:00' "$BASE/current-shift"
```

The detail response has the order and task in `data.items` and per-shift values in `data.shifts[].items`. The 02:00 query returns `data.matches` with `recordId` and `scheduleDate` on each match. Use the ID from the push to identify its January 20 night shift. If the manual example was also saved, both night shifts match. See the [API v1 contract](../../contracts/published/http-api/scheduling-v1/README.md) and [OpenAPI](../../contracts/published/http-api/scheduling-v1/openapi.json).

### Private API

Use `/api/v1/scheduling` with a platform session. Platform administrators can use these operations. Other accounts need the corresponding permission through the platform role policy. The frontend also checks page access.

| Permission | Operations |
| --- | --- |
| `scheduling.read` | `GET /calendar`, `/records`, `/records/{id}`, `/effective-config`, `/teams`, `/teams/{id}`, `/fields` |
| `scheduling.write` | `POST /records` and `PATCH /records/{id}/fields` |
| `scheduling.config` | Read revisions and their shifts, create, edit, or copy drafts, enable or disable revisions, and update shift, team, and custom field configuration |

### Troubleshooting

Private business failures can use HTTP 200 with an error envelope. Read `code` and `errorCode` in the response body. Public business failures return the corresponding HTTP status with `code`, `message`, `errorCode`, and `data: null`. An HTTP 422 from request validation instead contains a `detail` array with field locations.

| Status or business code | What to check |
| --- | --- |
| 401 | The private session is missing or invalid. Sign in again. |
| 403 | Verify the private API permission and the account's role. If a menu is missing, also verify page access. |
| 404 | For `scheduling.not_found`, check the record ID. The retired scheduling APIs return HTTP 404. |
| 409 | For `scheduling.no_version`, check the effective revision for the date. For `scheduling.stale_version`, reload that day's configuration. For `scheduling.replay_conflict`, check the original request with that reference. For `scheduling.frozen_version`, copy the published revision to a draft. For `scheduling.conflict`, check duplicate configuration or concurrent writes. |
| 422 | Use the field locations in `detail` to correct query parameters or the request body. For `scheduling.invalid`, verify the date range, enabled shift and team, required values, field types, and scopes. |
| 503 | For `scheduling.not_adopted`, check the backend adoption setting and target environment. Frontend navigation also depends on `VITE_SCHEDULING_ADOPTED` and page access. |

The old `/auxiliary/shift` bookmark first applies the existing page guard. It opens the new schedule calendar when Scheduling is enabled and the user has calendar access. The maintenance bookmark is independent. See [Scheduling backend operations](../backend-python/app/scheduling/README.md).

## 5. The six data tables and business identifiers

| Table | Role and keys |
| --- | --- |
| `scheduling_main` | Stores a record's business date, source, remark, and daily record `items`. Primary key `id`. Nullable `version_id` references the revision. The `(source, external_ref)` pair is unique for push replay. Nullable `legacy_shift_id` is a unique historical reference without a foreign key to a retired table. |
| `scheduling_assignments` | Stores the shifts on a schedule. Primary key `id`. `scheduling_main_id` references the record. Nullable `shift_id` and `team_id` reference the shift and team. The `(scheduling_main_id, shift_code)` pair is unique. Stores the shift name, team name, lead, start and end timestamps, and per-shift `items`. |
| `scheduling_versions` | Stores revisions and their effective and disable dates. Primary key `id` and unique `version_code`. The generated `publication_day` is unique. Drafts and pre-effective cancellations have no publication day used for selection. |
| `scheduling_shifts` | Stores shift names, times, next-day flag, enablement, and sort order within a revision. Primary key `id`. `version_id` references the revision, and `(version_id, shift_code)` is unique. |
| `scheduling_teams` | Stores team information and status. Primary key `id` and unique `team_name`. |
| `scheduling_fields` | Stores field labels, types, scopes, enablement, required flags, and list settings. Primary key `id` and unique `field_key`. |

`taskNo` is the shared business identifier across the site. Modules can each store the same value. Operating rules govern task number assignment and business uniqueness. Cross-module matching requires no new foreign keys, uniqueness constraints, or cascading deletes. The table above describes existing constraints within Scheduling.

| Identifier | Meaning |
| --- | --- |
| `orderNo` | Business order number. One order can have several task numbers. The example stores it in a custom field. |
| `taskNo` | Task number, represented by the coil number in the example. Scheduling stores it in the `scheduling_main.items.taskNo` custom field. Required status comes from field configuration. |
| `externalRef` | Idempotency reference assigned by the public caller. Reuse it for equivalent retries. |
| Record ID | Platform-assigned primary key for detail reads and field edits on one schedule. |
