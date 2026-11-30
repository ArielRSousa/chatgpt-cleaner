# Changelog

All notable changes to **ChatGPT Cleaner** will be documented in this file.

The project follows [Semantic Versioning](https://semver.org/).

## 1.4.2 — 2026-11-30

- Keep the project filter menu open when its own list is scrolled.
- Look up project details to replace abbreviated fallback IDs with project names.
- Update an open project menu after names resolve while preserving its scroll position.

## 1.4.1 — 2026-11-30

- Remove the extra Projects tab and use the existing project dropdown for scoped deletion.
- Request the sidebar project catalog with `owned_only=false`, as used by ChatGPT's web client.
- Populate fallback project entries from conversation IDs when the sidebar catalog is empty.
- Clear the prior selection when changing scope or project; limit deletion to the chosen project's chats and show its name in confirmation.

## 1.4.0 — 2026-11-30

- Added a separate Projects tab for scoped deletion. Replaced by the simpler filter flow in 1.4.1.


## 1.3.0 — 2026-11-30

- Remove the redundant image section heading, API explanation and Space navigation link.
- Add lazy image thumbnails with a maximum of three concurrent thumbnail lookups.
- Add a larger preview dialog, opened separately from the selection checkbox.
- Restrict image sources to ChatGPT/OpenAI image hosts and preserve selection when previewing.

## 1.2.2 — 2026-11-30

- Follow Space's metadata lookup fallback: when `GET /files/{id}` returns 404, validate the same image using `GET /files/{id}/node`.
- Accept node metadata's `name` and `parent_directory_id` for the native soft-delete query.
- Identify whether an HTTP error occurred during listing, metadata lookup, or deletion. Never retry a failed DELETE through the metadata fallback.
- Add regression coverage for missing metadata routes and ownership checks on fallback responses.

## 1.2.1 — 2026-11-30

- Keep deletion controls and status in a sticky dock, visible while the image list scrolls.
- Show confirmed count, percentage, progress bar and current filename during deletion.
- Keep the final or interrupted progress visible; never count unconfirmed requests as completed.

## 1.2.0 — 2026-11-30

- Replace image DOM automation with cursor-based library API scanning from any ChatGPT page.
- Add filename preview, selection by quantity, individual selection and clear selection.
- Follow Space's soft-delete operation; never delete chats or empty Trash.
- Revalidate ownership/category and session/workspace before deleting; stop on ambiguous results.
- Add request timeouts, read-only rate-limit retries and explicit partial-scan errors.
- Replace DOM automation tests with API workflow tests.

## 1.1.0 — 2026-11-30

- Add an Images tab using the existing Cleaner panel styles.
- Integrate total quantity, batches of up to 25 images, automatic scrolling, progress, and Stop.
- Restrict image deletion to Space Images and guard against changed or unrelated selections.
- Keep chat and image operations mutually exclusive and avoid loading chat history on the Images page.
- Fix invalid assignments to `getAttribute()` in the locale UI updater.
- Point userscript installation/update metadata to this fork.
- Add automated DOM tests for the image workflow.


## [1.0.0] - 2026-10-04

### Added

- Initial public release.
- Compact native-style conversation manager for ChatGPT.
- Active, archived and selected conversation views.
- Search across conversation titles and projects.
- Scope filters for all chats, project chats and chats outside projects.
- Searchable project selector.
- Sorting by newest, oldest, title and project.
- Bulk selection workflow with selected-items review.
- Bulk archive, restore and delete actions.
- Direct conversation opening from the manager.
- Automatic ChatGPT/browser language detection.
- 15 interface languages.
- Automatic dark/light theme adaptation.
- Progressive rendering and limited project-request concurrency.
- Retry handling for temporary request failures / rate limits.
- No third-party libraries, analytics or tracking.
