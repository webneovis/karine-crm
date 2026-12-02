<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep calendar date ranges, appointment grouping and schedule classification in the browser-safe `src/lib/calendar.ts` module so all calendar views share the same behavior and focused tests.
- Persist schedule toggles as single-day writes through the existing work-days mutation, preserving saved hours and breaks; missing rows remain unset so Calendar and Schedule use one source of truth.
- Schedule page mutations (work day, time blocks) are optimistic via React Query cache updates with per-row rollback on error — never add spinners or full refetches to day toggles.
- Per-day breaks are `time_blocks` rows keyed by date (title = reason), managed in the Schedule day panel; `work_days.break_start/break_end` is a legacy single break that conflict checks still read, so preserve it on every work-day write.
- Edit per-day breaks in the shared BreakDialog and validate occupied intervals via calendar helpers and owner-locked database triggers, so compact schedule rows cannot save conflicting times.
- Appointment and break rendering on a time scale is shared in `src/components/DayTimeline.tsx` (Timeline, WeekTimeline, dayBreaks); Dashboard and Calendar day/week views must use it instead of local copies so both pages stay visually identical.
- Keep appointment status normalization and cancellation predicates in browser-safe `src/lib/appointment-status.ts` so every screen uses the same status rules.
- Reschedule appointments through the owner-scoped atomic database RPC, with a unique source link and user-scoped transaction lock, to preserve history and prevent duplicate or conflicting bookings.
- Preserve the published /archive URL for the cancellation journal; archived-service restoration lives on Services so replacing the old page does not remove unrelated functionality.
- The Drizzle migration set was intentionally reset to empty after this project was remixed, while the database already holds the full schema, so new migrations must be additive and must never recreate existing tables, columns, enums, or functions.
- Use the shared DayStatusIndicator component for schedule day-title dots so Calendar, Schedule and both display modes share the same status presentation.
- Normalize phone and social profile destinations in browser-safe `src/lib/client-contacts.ts` so contact displays and quick actions share tested, safe links without changing saved values.
- Preserve legacy client contact columns when editing remaining fields so removing an unsupported contact UI never erases stored data.
- Keep catalog validation and filtering in browser-safe `src/lib/service-catalog.ts` for shared forms and focused rule tests.
- Category color is authoritative: service queries derive it from the category; database triggers maintain the legacy service-color projection solely for existing appointment snapshot consumers.
- Enforce owner-scoped normalized catalog-name uniqueness and nonempty-category deletion protection in the database to cover concurrent writes.
