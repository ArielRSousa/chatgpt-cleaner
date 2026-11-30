<div align="center">

# ChatGPT Cleaner

**A lightweight, privacy-friendly userscript for managing ChatGPT conversations and Space images in bulk.**

Search, filter by project, archive, restore and clean up large ChatGPT histories from a compact UI designed to feel at home inside ChatGPT.

[![Version](https://img.shields.io/badge/version-1.4.2-10a37f?style=flat-square)](CHANGELOG.md)
[![Userscript](https://img.shields.io/badge/userscript-Violentmonkey%20%7C%20Tampermonkey-111111?style=flat-square)](#installation)
[![License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)
[![ChatGPT](https://img.shields.io/badge/ChatGPT-web-10a37f?style=flat-square)](https://chatgpt.com/)

[Install userscript](https://raw.githubusercontent.com/ArielRSousa/chatgpt-cleaner/main/chatgpt-cleaner.user.js) · [Report a bug](https://github.com/ArielRSousa/chatgpt-cleaner/issues/new?template=bug_report.yml) · [Request a feature](https://github.com/ArielRSousa/chatgpt-cleaner/issues/new?template=feature_request.yml)

**English** · [Français](README.fr.md) · [Português (Brasil)](README.pt-BR.md)

</div>

---

## Why ChatGPT Cleaner?

ChatGPT is great at creating conversations. Cleaning up hundreds of them is less fun.

ChatGPT Cleaner adds a compact conversation manager directly to the ChatGPT web app so you can review large histories, isolate project chats, find archived conversations and apply bulk actions without repeatedly opening the sidebar menu.

## Chat management

Search and filter conversations, review the selected chats, then archive, restore or delete them in bulk. The delete action opens a confirmation dialog before sending requests. The illustrations below use fictional chat titles.

| Filter and select chats | Review bulk actions | Confirm deletion |
| --- | --- | --- |
| ![Chat list filtered to conversations outside projects, with two chats selected](docs/screenshots/en/chats-filter-selection.svg) | ![Two selected chats with archive and delete actions](docs/screenshots/en/chats-bulk-actions.svg) | ![Confirmation dialog before deleting selected chats](docs/screenshots/en/chats-delete-confirmation.svg) |

To delete chats from one project, choose **In projects / Em projetos** in the first filter, choose the project in the second filter, then select the visible chats and click **Delete / Eliminar**. The confirmation names the project. Switching projects clears the previous selection, and deletion with a project filter only targets chats from that project. The project itself is not deleted. Use **Active / Ativos** and **Archives / Arquivados** to review each set separately.

![Illustrative project filter showing named projects and chats from one selected project](docs/screenshots/en/chats-project-filter.svg)

The project dropdown loads names from ChatGPT's project sidebar API. If that list is empty, the script discovers project IDs from conversations and requests each project's details to show its name. An abbreviated ID remains visible only if the detail request cannot resolve the name. Scrolling inside the dropdown keeps it open.

## Images module (this fork)

The **Images / Imagens** tab provides API-based image management.

The pictures below are **illustrative examples with fictional filenames and artwork**; they do not show a real account.

| Select images | Preview an image | Follow deletion progress |
| --- | --- | --- |
| ![Image list with thumbnails and selection controls](docs/screenshots/en/images-selection.svg) | ![Larger image preview in a separate dialog](docs/screenshots/en/images-preview.svg) | ![Deletion count and progress bar](docs/screenshots/en/images-progress.svg) |

1. Open the Cleaner panel from any signed-in ChatGPT page and select **Images**. It loads the image list automatically; **Load images** refreshes it.
2. Review the thumbnails. Click a thumbnail to open a larger preview; it does not select the image. Previews use the available thumbnail and may be low resolution.
3. Enter a positive quantity and choose **Select quantity**, or check individual rows in the list. Opening a preview never changes the selection.
4. Review the selected files and press **Delete selected**. Confirm the count.
5. The queue rechecks each file's metadata and moves it to Space Trash with `soft_delete=true`. It does not delete chats or empty Trash.
6. **Stop** ends remaining work. A deletion already sent may still complete. Refresh the list after interruption or a network error before trying again.

The Space page does not need to be open and no DOM selection or scrolling is used. Keep the current signed-in ChatGPT tab open; other tabs can be used while the queue runs. Closing the tab ends the script and loses the queue. Browsers may slow background tabs, so this is not a persistent background service.

Only native library files explicitly classified as owned images are eligible. Shared files, external provider files, trashed files, saved entities, pages and other artifact types are excluded. Results are deduplicated and deletion stays disabled until all pagination completes. Account/workspace changes and metadata mismatches stop deletion. Failed or ambiguous DELETE requests are not automatically retried.

### API compatibility and validation

The endpoint shapes were inspected in ChatGPT's public client code on 2026-11-30. Listing uses `POST /backend-api/files/library` with an image category and cursor; deletion uses `DELETE /backend-api/files/library/files/{id}` with `soft_delete=true`, following Space's ordinary delete operation. These internal APIs can change. A changed response schema fails closed.

API behavior is covered by mocked DOM/network tests, and the panel was checked in a local browser fixture. A user screenshot confirmed one successful soft deletion on a real account; broad live deletion was not independently tested. Tokens are kept in memory and sent only to the current ChatGPT origin; no credentials are stored or exported.

Disable the old standalone image-deletion userscript to avoid duplicate controls.

### Development checks

```sh
npm ci
npm run check
npm test
```

## Features

- **Native-style interface** designed to blend into the ChatGPT web UI.
- **Active, archived and selected views** for fast review.
- **Project-aware filtering**: all chats, project chats, chats outside projects, or one specific project.
- **Project dropdown with search** for accounts with many projects.
- **Fast conversation search** by title and project.
- **Sorting** by newest, oldest, A → Z or project.
- **Bulk selection** with a dedicated selected-items view before taking action.
- **Bulk archive** active conversations.
- **Bulk restore** archived conversations.
- **Bulk delete** selected conversations with an in-panel confirmation step.
- **Direct open action** for jumping back to a conversation before deciding what to do with it.
- **Automatic language detection** based on ChatGPT / browser language.
- **15 interface languages** included: English, French, Spanish, German, Italian, Portuguese, Dutch, Polish, Turkish, Russian, Japanese, Korean, Simplified Chinese, Traditional Chinese and Arabic.
- **Dark/light adaptation** to the current ChatGPT theme.
- **Progressive rendering, limited project concurrency and retries** to remain responsive on large histories.
- **No external dependencies, analytics or tracking.**
- **Space images**: scan without opening Space, inspect thumbnails, select by quantity or individually, preview separately, and follow confirmed deletion progress.

## Installation

### Violentmonkey or Tampermonkey

1. Install **Violentmonkey** or **Tampermonkey** in your browser.
2. Open the [raw userscript](https://raw.githubusercontent.com/ArielRSousa/chatgpt-cleaner/main/chatgpt-cleaner.user.js).
3. Confirm the installation in your userscript manager.
4. Reload [chatgpt.com](https://chatgpt.com/).
5. Open **ChatGPT Cleaner** from its floating launcher.

### Manual installation

1. Open Violentmonkey or Tampermonkey.
2. Create a new userscript.
3. Replace the default content with [`chatgpt-cleaner.user.js`](chatgpt-cleaner.user.js).
4. Save the script and reload ChatGPT.

## Usage

1. Open **ChatGPT Cleaner**.
2. Choose **Active**, **Archives** or **Selected**.
3. Optionally filter by scope or project and choose a sort order.
4. Search for specific conversations if needed.
5. Select the conversations you want to manage.
6. Use **Archive**, **Restore** or **Delete**.

The **Selected** view is useful as a final review step before running a bulk chat action. For images, use the **Images** tab and review the checked rows before confirming deletion.

## Privacy

ChatGPT Cleaner runs entirely inside your browser on ChatGPT pages.

- It does **not** send conversation data to third-party servers.
- It does **not** include analytics or tracking.
- It does **not** use external libraries or remote code.
- It uses your existing authenticated ChatGPT session to call the same internal web endpoints needed for conversation management.
- Conversation/project lists and selections are held in memory for the current page session; they are not written to local storage by the script.

## Compatibility

ChatGPT Cleaner targets:

- `https://chatgpt.com/*`
- `https://chat.openai.com/*`

A userscript manager such as Violentmonkey or Tampermonkey is required.

The script is intended for the **ChatGPT web app**. It is not a native iOS, Android or desktop-app extension.

## Important notice

> ChatGPT Cleaner is an **unofficial community project** and is not affiliated with, endorsed by or maintained by OpenAI.

The script relies on **undocumented internal ChatGPT web APIs**. OpenAI may change those endpoints or their behavior at any time, which can temporarily break some features.

Always review your selection before using bulk actions. Deletion behavior follows the ChatGPT web endpoint behavior available at the time of release.

## Updating

When installed through the raw `.user.js` URL, your userscript manager can use the `@updateURL` metadata to detect newer versions.

Every public release increments the userscript `@version`, for example:

```text
1.4.0 → 1.4.1 → 1.4.2
```

This project follows [Semantic Versioning](https://semver.org/).

## Repository structure

```text
chatgpt-cleaner/
├── chatgpt-cleaner.user.js
├── README.md
├── README.fr.md
├── README.pt-BR.md
├── CHANGELOG.md
├── package.json
├── test/
├── CONTRIBUTING.md
├── SECURITY.md
├── LICENSE
├── .editorconfig
├── .gitignore
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.yml
│   │   └── feature_request.yml
│   └── pull_request_template.md
└── docs/
    └── screenshots/
```

## Changelog

### v1.4.2

- Keep the project dropdown open while its list scrolls.
- Resolve missing project names from project detail requests.

See [`CHANGELOG.md`](CHANGELOG.md) for the full history.

## Contributing

Bug reports and focused improvements are welcome. Please read [`CONTRIBUTING.md`](CONTRIBUTING.md) before opening a pull request.

For bugs, include your browser, userscript manager version, ChatGPT language/theme, console errors if relevant, and clear reproduction steps. **Never include access tokens, cookies or private conversation content.**

## Credits

Original project: **dotKz**. Fork contributor and maintainer: **[@ArielRSousa](https://github.com/ArielRSousa)**, who added the Space image tools and project-filter improvements.

- Original author's Discord: **kz.kz**
- Fork maintenance and issues: [ArielRSousa/chatgpt-cleaner](https://github.com/ArielRSousa/chatgpt-cleaner/issues)

## License

Released under the [MIT License](LICENSE).
