# <img src="images/ntpure-logo.png" alt="" width="36" height="36"> NTPure 3.3

**NTPure — Built around the P.A.L.M. philosophy.**

**P**ractical · **A**daptable · **L**ightweight · **M**inimalist

*Designed to fit in the palm of your hand.*

A lightweight, mobile-first New Tab Page that makes everyday browsing simpler. Designed primarily for phones, NTPure also adapts to conventional tablets and larger desktop displays in compatible browsers. Personalise your shortcuts, organise favourite websites and create a clean space that feels like your own.

With the optional **NTPure-Recall**, returning to a page is just as easy as opening a favourite website. Pick up an unfinished article, revisit a product you were comparing or find a page you closed earlier — without searching through a long browser history.

No built-in search bar, unnecessary widgets or mandatory browsing tracking. Just the features you choose to use.

**[Open NTPure](https://slim5hady68.github.io/NTPure/)**

## What's new since 3.2.1

NTPure 3.3 is a substantial refinement of the mobile-first experience, built around the P.A.L.M. philosophy.

- **Grouped shortcuts:** Organise your favourite websites into personalised, labelled sections. The traditional grid remains the default.
- **Enhanced Recall:** Pin important pages indefinitely, remove individual entries or save them directly as shortcuts. Cleaner page titles and more meaningful URL descriptions make related pages easier to identify, while common tracking-only duplicates are consolidated.
- **Flexible Quick Access:** Choose whether the N icon opens the compact menu or Recall directly.
- **Refined interface:** Consistent menus, popups, readable typography, blue selection highlights and independent expansion of Recall groups.
- **Menu appearance:** Choose light or dark menus without changing your home screen.
- **Reduce visual effects:** Opt for more solid backdrops, flatter controls and reduced blur, glare and animation.
- **Improved folder management:** Dissolve a folder in one step; a folder with one remaining shortcut automatically becomes a normal shortcut.
- **Saved themes:** Save and switch between favourite grid, icon and wallpaper appearances independently of other preferences.
- **Improved backup and restore:** Safer validation, storage handling and restoration of larger wallpapers and saved themes.
- **Responsive design:** Built for phones, with adaptive layouts for conventional tablets in portrait and landscape and wider compatible displays.
- **Performance and reliability:** Smoother settings access, more efficient image processing and caching, fewer unnecessary storage writes and improved Recall resource management.
- **Privacy improvements:** Better exclusion of common sensitive destinations, including account and email verification links, from Recall.

## Optional grouped shortcuts

In Settings, choose Shortcuts → Shortcut Grid Layout → Grouped shortcuts. Create, rename or reorder sections and assign your existing shortcuts using Edit shortcuts. All saved top-level shortcuts are visible, with the existing icon styles, labels and columns. Scroll vertically when needed. Removing a group returns its shortcuts to General; switching to Standard grid preserves the saved grid positions. Groups and assignments are included in backups. Older backups remain supported.

## <img src="images/ntpure-recall-logo.png" alt="" width="28" height="28"> NTPure-Recall

**Pick up where you left off**

Recall is an optional feature of the NTPure extension designed to make returning to recently visited pages quicker and more organised.

- **Rediscover pages:** Automatically remember up to 200 recently visited non-home pages for 14 days, plus pinned pages retained until unpinned, removed, excluded for privacy or Recall data is cleared, with the most recently visited sites shown first. There is no need to bookmark every page you may want to revisit.
- **Keep related pages together:** Multiple pages from the same website are grouped into expandable cards. Ideal for comparing products, following discussions or researching a topic across several pages.
- **Find the right page:** Compact page titles and available product colour or size labels help distinguish similar pages. Common tracking-only URL variations are consolidated while meaningful page variants are retained.
- **Resume without unnecessary tabs:** Return to an existing matching tab when available, or reopen the saved page if it has been closed.
- **Remember reading position:** An additional opt-in setting remembers scroll positions and attempts to restore them when you return. A dedicated icon identifies pages with a saved position. Supported product pages can also supply selected colour and size labels.
- **Quick and uncluttered:** All remembered website groups appear automatically, most recent first, in a scrollable, responsive layout with two columns on phones and more on wider screens.

Whether you are reading an article, comparing products or switching between tasks, Recall helps you find your way back without manually maintaining a reading list.

Reading-position memory requires optional website access. Restoration and product details depend on browser and website support; dynamic pages may not return to exactly the same position, and product selections can only be restored when represented in the saved URL. Recall still works without this additional permission.


## One access point. Your choice of features.

Install the NTPure extension and open **NTPure Settings → General → Optional features** to enable Recall. Reading-position memory can be enabled separately when Recall is active.

When Recall is enabled, choose **General → Quick Access** to open the compact menu or go directly to Recall. The Recall panel also provides access to NTPure Settings. If Recall is disabled, the N opens General settings directly.

Recall is off by default on a fresh installation. It operates locally and excludes incognito browsing. Turning off Recall clears saved pages and reading positions.

## Screenshots

Some screenshots illustrate earlier interface styling; the current controls and Recall highlights may differ slightly.

<p align="center">
  <a href="images/readme-recall-group.webp"><img src="images/readme-recall-group.webp" alt="Recall with expanded website group and saved reading positions" width="48%"></a>
  <a href="images/readme-general-settings.webp"><img src="images/readme-general-settings.webp" alt="General settings with optional Recall features" width="48%"></a>
</p>
<p align="center"><sub>NTPure-Recall · General settings</sub></p>

<p align="center">
  <a href="images/readme-shortcuts-settings.webp"><img src="images/readme-shortcuts-settings.webp" alt="Shortcut grid layout settings" width="48%"></a>
  <a href="images/readme-shortcut-editor.webp"><img src="images/readme-shortcut-editor.webp" alt="Themed shortcut editor" width="48%"></a>
</p>
<p align="center"><sub>Shortcut settings · Shortcut editor</sub></p>

<p align="center">
  <a href="images/readme-icon-styles.webp"><img src="images/readme-icon-styles.webp" alt="Three icon styles" width="48%"></a>
  <a href="images/readme-wallpaper-adjustment.webp"><img src="images/readme-wallpaper-adjustment.webp" alt="Live wallpaper adjustment" width="48%"></a>
</p>
<p align="center"><sub>Three icon styles · Live wallpaper adjustment</sub></p>

## Lightweight by design

NTPure uses event-driven processing with no continuous background polling. On a Google Pixel 7 Pro running BareBrowser, earlier-version testing observed a memory footprint of approximately **45 MB when the extension’s service worker was active**. This is a historical observation, not a new measurement of version 3.3. The worker can suspend when idle. Actual memory usage varies with browsing activity, browser and device.

## Tested and refined

Version 3.3 underwent an independent code audit, targeted corrections and extensive regression testing. Automated Chromium functional checks passed for the final application code, including settings, backup and restoration, Recall groups and actions, pinned pages, and responsive phone and tablet-sized layouts in dark and light appearance modes. See the [browser test results](https://github.com/Slim5hady68/NTPure/actions/runs/49031694422).

Recall's simulated touch input required a trusted mouse-click fallback in this automated environment. Real-world phone testing in BareBrowser is separate; physical tablet touch testing and current-release memory profiling have not been independently completed.

## Features

- **Flexible layout:** 4–6 columns, 1–3 rows, up to five swipeable shortcut pages, adjustable spacing and vertical position.
- **Shortcut folders:** Organise related websites into folders containing up to 24 shortcuts each.
- **Personalised icons:** Three icon styles, website favicons or uploaded images, adjustable icon size (30–90 px, subject to grid width) and optional labels.
- **Drag and drop:** Rearrange shortcuts and folders within the grid.
- **Clock and date:** Optional display with adjustable clock size and colour.
- **Custom backgrounds:** Choose a solid colour or upload a wallpaper with adjustable darkness, zoom and positioning.
- **Minimal settings:** A discreet, size- and colour-customisable N icon opens settings, the Quick Access menu or Recall directly when the extension is installed. The standalone website retains its settings control.
- **Optional Recall:** Recently visited pages and reading-position memory, available through the extension.
- **Backup and restore:** Save shortcuts, folders, pages, images and preferences to a JSON file.
- **Local storage and caching:** Your configuration stays in your browser, with persistent favicon caching where browser storage permits and versioned application resources.

## Getting started

Open [NTPure](https://slim5hady68.github.io/NTPure/) in your browser.

### Using your browser's custom URL setting

If your browser supports a custom new tab URL, set it to:

`https://slim5hady68.github.io/NTPure/`

Save and open a new tab. A custom homepage setting alone does not replace the new tab page.

### NTPure extension

If your browser does not support a custom new tab URL, if NTPure does not work correctly using that setting, or if you want to use Recall, install the dedicated NTPure extension.


1. [Download NTPure 3.3 (CRX)](https://github.com/Slim5hady68/NTPure/raw/refs/heads/main/extension/NTPure-3.3.crx).
2. Install it using your browser's extension installation feature (direct CRX installation must be supported).
3. Open a new tab. NTPure loads automatically, with no URL or additional configuration required.

The extension is distributed through GitHub and is designed for compatible browsers such as BareBrowser on Android. Standard Chrome may restrict direct CRX installation. Disable any other new tab override before installing. Most website updates do not require an extension update.

**Updating:** Install the new version over your existing NTPure extension without uninstalling. Downgrading may require uninstalling, which can erase Recall data.

[Extension source ZIP](https://github.com/Slim5hady68/NTPure/raw/refs/heads/main/extension/NTPure-3.3-source.zip).

## Shortcuts and folders

- **Add:** Tap an empty **+** slot, choose Shortcut, enter a name and URL, then save.
- **Edit or remove:** Open Settings → **Edit shortcuts**, then tap a shortcut. Tap **Done** when finished.
- **Rearrange (Standard grid):** Press and hold a shortcut or folder, drag it to another position and release. In Grouped layout, use the shortcut editor to change its group.
- **Create a folder:** Tap an empty slot, choose Folder and enter a name. Open the folder and use its management controls to add or move shortcuts into it. Choose **Manage folder → Dissolve folder** to return all items to available grid slots; if there is not enough space, nothing is changed. Moving or removing an item automatically converts a one-item folder back into a shortcut. Alternatively, long-press and drag a shortcut onto a folder or another shortcut, wait for the highlight, then release. Drag within an open folder to reorder, or outside it onto an empty visible grid slot to move out.
- **Switch pages:** Swipe horizontally or tap the page indicator dots. The dots are hidden when fewer than two pages contain shortcuts or folders; empty pages remain accessible by swiping.

## Personalise your layout

Tap the N icon (or the cog on the standalone website) and choose NTPure Settings if the Quick Access menu appears. Choose an icon style:

| Style | Appearance |
| --- | --- |
| Floating | Clean, borderless icons |
| Smoke & Glass | Circular smoked glass icons with polished edges, adjustable smoke intensity and custom shine colour |
| Full Tiles | Full-tile backgrounds, contrast-aware artwork and optional custom tile colours |

When Smoke & Glass is selected, adjust smoke intensity and choose the edge shine colour using the colour picker or manual HEX entry.

Use the icon size slider and label visibility setting to customise shortcuts. Individual icons can use Automatic, Kiwi, Google, the website’s /favicon.ico, or uploaded PNG, JPG or WebP images. The editor previews the selected source before saving.

Expand **Shortcut Grid Layout** to adjust columns, rows, pages, horizontal and vertical spacing, and vertical position. Rows stack upwards from the bottom by default. Reducing the number of rows or pages hides extra shortcuts rather than deleting them.

## Background and wallpaper

Open **Settings → General → Background** to select a solid background colour or upload a JPG, PNG or WebP wallpaper. True black is available for AMOLED displays.

Uploading a wallpaper opens the adjustment screen automatically. To reposition an existing wallpaper, select **Adjust wallpaper**.

- Pinch to zoom and drag to reposition the photograph.
- Use **Fit** to display the entire image, or use the zoom slider for finer control.
- **Reset** restores centred, full-screen coverage and the default dimming level.
- **Wallpaper dimming** adjusts darkness from 0–90% with a live preview.
- **Save** commits the wallpaper and all adjustments; **Cancel** restores the previous wallpaper or solid background, even when uploading a new image.

Available browser storage determines how much image data can be saved. The original photo is kept when storage permits; otherwise NTPure tries a smaller image. The safety limits are approximately 24 MiB per uploaded photo and 100 megapixels.

## Backup and privacy

Use **Export backup** in Settings → Shortcuts to save a JSON file containing your shortcuts, folders, pages, uploaded images and preferences. Select **Restore backup** to import it. Restoring replaces your current configuration, so export a backup first if needed. Backups include the active menu appearance and Reduce visual effects preference. Restore validates saved images before changing your configuration; backups up to 256 MiB are supported. Saved themes are independent of clock, menu and accessibility preferences. If a storage write fails, NTPure attempts to restore the previous configuration and reports whether rollback succeeded.

NTPure stores your configuration locally using browser storage. Your personal shortcut configuration is not uploaded to GitHub. Website favicons may be fetched from Kiwi Browser's logo service or Google's fallback favicon service, or directly from the shortcut website. Clearing site data can remove your configuration; keep a backup before changing browsers or clearing data. Saved themes, including their wallpapers, are included in new JSON backups. Restoring a new backup replaces the saved theme collection; older backups leave existing themes intact. Recall pages and reading positions are separate from website backups. The extension stores these locally and does not upload them. Pinned pages are not subject to timed expiry. They remain until unpinned, removed, excluded by the sensitive-URL filter or Recall data is cleared; finite browser storage may require you to remove saved pages. NTPure never evicts pins to free space. Recall may retain private information contained in page titles or URLs; common sensitive destinations, including account and email verification links, are excluded, but not every sensitive page can be identified. Recall display labels are cleaned locally without additional network requests. Disable Recall to clear its saved data. See the [privacy policy](PRIVACY.md) for details.

## Looking ahead

NTPure has secured its own domain, **NTPure.app**, with plans to provide a dedicated home for the project.

A Chrome Web Store release of the NTPure extension is also planned, to make installation and future updates more accessible. GitHub remains the primary home for downloads and development while these plans are being prepared.

## Licence

NTPure and NTPure-Recall source code are licensed under the [GNU General Public License v3.0](LICENSE).

See [Branding Guidelines](BRANDING.md) for use of the NTPure name, logos and visual identity. Third-party website logos and favicons remain subject to their respective owners' rights.

## Credits

- **d3ward** – Kiwi icon retrieval inspiration.
- **DrumDestroyer** – Icon concept inspiration.

*Minimalist by design. Personalised by you.*

<p align="center">
  <img src="images/jt26ai-logo.png" alt="JT26~ai" width="80">
</p>
