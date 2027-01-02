# Overview selected-day content
- [x] Use the selected day for appointments, working hours, breaks and cancellations.
- [x] Distinguish today from other days in day-off and unset-schedule messages; hide today-only indicators elsewhere.
- [x] Test selected-date filtering and verify the day picker in the signed-in browser.

# Dashboard week picker
- [x] Replace the dashboard heading with a seven-day picker centered on today.
- [x] Open new appointments for the selected day with a full-width phone button.
- [x] Test the rolling date range and verify phone/desktop behavior without changing the daily schedule below.
- [x] Match day status colors and today's outline with the month Calendar.
- [x] Show the add action only for today or future working days using the shared calendar rule.
- [x] Verify all status variants and the conditional add action in the signed-in browser.

# Schedule day settings refinement
- [x] Polish work hours and compact chronological break list with add/edit dialogs and deletion.
- [x] Validate break intervals against work hours, other breaks and appointments; test rules.
- [ ] Verify saved break flow in the signed-in preview — sign-in session expired before the check.

# Services catalog update
- [x] Complete category colors, unique names, and safe empty-category deletion.
- [x] Match service containers to client cards without replacement controls or detail views.
- [x] Test catalog rules and verify database color consistency and constraints.
- [ ] Verify signed-in category/service workflows and layouts — blocked: test-user sign-in was declined.

# Client workspace update
- [x] Preserve existing client fields and editing; normalize contact links with focused tests.
- [x] Link the countdown name to its client and update its punctuation without changing timing.
- [x] Reorganize the client header with independent contact details and quick actions.
- [x] Verify signed-in countdown navigation, contact actions, retained information and phone/desktop layouts.

# Cancellation journal update
- [x] Preserve legacy data and add cancellation statuses and atomic rescheduling history.
- [x] Replace Archive with cancellation cards, filters, deletion and rescheduling.
- [x] Apply shared status rules across the app and test calendar counts.
- [x] Verify database-backed flows and persistence.

# Calendar update
- [x] Distinguish working and nonworking dates using the saved schedule.
- [x] Add day, week and month views.
- [x] Show appointment counts in month cells and selected-day details below.
- [x] Test date/count logic and verify the signed-in calendar.

# Monthly schedule
- [x] Replace the weekly schedule view with the existing monthly calendar layout and independent day toggles.
- [x] Preserve work hours, breaks and nonworking blocks using existing schedule storage.
- [x] Test day transitions, month/year navigation and signed-in persistence across reloads and Calendar.

# Schedule page overhaul
- [x] Polish calendar cells: light rounded cards, compact toggles, subtle today highlight.
- [x] Optimistic day-status toggles without spinners, with rollback and toast on save errors.
- [x] Inline day panel: work hours with auto-save and unlimited per-day breaks (add/edit/delete).
- [x] Validate work-hour and break intervals (order, within hours, no overlaps).
- [x] Verify signed-in persistence across reloads and that Calendar/Dashboard still read the schedule.

# Calendar page visual overhaul
- [x] Study Dashboard timeline rendering of appointments and breaks.
- [x] Reuse the Dashboard appointment/break presentation in Calendar day and week views on a positioned time scale.
- [x] Polish calendar cells, controls and states to a consistent minimal style.
- [x] Verify modes, navigation, appointment actions and persistence stay intact.

# Calendar refinement
- [x] Remove the header "Запись" button; style in-calendar add buttons in brand green.
- [x] Month view: selecting a day opens the full day timeline below the grid.
- [x] Week timeline: per-day gray non-working ranges, off days without add buttons or duplicate labels.
- [x] Appointment counters: day timeline badge and per-column week badges, hidden when zero.
- [x] Fix week timeline scrolling (internal scroll container with sticky header).
- [x] Verify all modes and flows in the signed-in browser preview.

# Timeline/Feed display modes
- [x] Shared view-mode menu (three-dot) with Timeline/Feed, persisted across pages and sessions.
- [x] Feed mode: chronological appointment and break cards on Dashboard and Calendar day/month views.
- [x] Week feed: per-day blocks for the whole week, off days with message, per-day counters.
- [x] Week timeline header: counter with icon inline with work hours; add buttons in brand primary color.
- [x] Remove the "Сегодня" button from the Schedule page.
- [x] Verify both modes and all calendar views in the signed-in browser preview.

# Calendar presentation refinements
- [x] Center smartphone dates, neutralize counters and remove Calendar/Schedule legends.
- [x] Add schedule separators and shared status dots; match week off-day colors to month cells.
- [x] Verify signed-in day/week/month timeline and feed views across phone and desktop sizes.

# Calendar presentation follow-up
- [x] Use brand-primary text/icons for counters without colored backgrounds.
- [x] Use hollow unset-day indicators and neutral Week Feed hours/off-day labels.
- [x] Verify all requested presentation rules in signed-in phone, tablet and desktop views without changing data.

# Contact button clarity
- [x] Show the saved phone number inside the call button and the saved @nickname inside each social button, icon left, value on the same line.
- [x] Stack both buttons full container width on phones; keep them compact and inline on desktop.
- [x] Keep dotted Telegram handles reachable and covered by a test.
- [x] Verify signed-in phone and desktop rendering, link targets and no horizontal overflow.

# Mobile client card header
- [x] Hide the phone number and nickname text in the card header on phones; keep them on desktop.
- [x] Vertically center the client name and the edit/delete buttons on the avatar.
- [x] Center icon and contact text inside the contact buttons.
- [x] Verify signed-in phone and desktop rendering with no truncation or horizontal overflow.

# Client detail desktop/tablet refinement
- [x] Match the reference header on desktop/tablet while preserving the phone layout.
- [x] Use the call button's brand styling for all contact actions and lighten back navigation.
- [x] Check official Telegram deep-link limitations; remove its unsupported UI and retain saved legacy values.
- [x] Verify authenticated layouts, contact destinations, save/readback and return navigation across screen sizes.
# Client duplicate validation and deletion dialog
- [x] Reject duplicate full names and phones when creating clients, with Russian duplicate-phone errors.
- [x] Keep client deletion confirmation buttons side by side on smartphones.
- [x] Verify duplicate validation and the deletion dialog in the signed-in browser.

# Client appointment history
- [x] Count all client appointments, sum only completed spending, and show the latest appointment date.
- [x] Rename the visits tab to appointment history and include the latest 10 planned and other appointments.
- [ ] Verify the updated statistics and history in the signed-in client profile.
