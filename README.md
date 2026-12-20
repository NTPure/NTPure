# <img src="images/ntpure-logo.png" alt="" width="36" height="36"> NTPure

**P.A.L.M. — Practical · Adaptable · Lightweight · Minimalist**

*Designed to fit in the palm of your hand.*

NTPure is a customisable new tab page for people who prefer a clean, uncomplicated browsing experience. Designed for phones first, it also adapts to tablets and larger screens.

Keep your favourite websites within reach, make the page your own and, with the optional NTPure-Recall, find your way back to pages you've recently visited.

No extra search bar or unnecessary widgets. Just your shortcuts and the features you choose.

**[NTPure.app](https://ntpure.app/)** — the official home of NTPure.

Current version: **3.5.2**

> [!WARNING]
> **Using the old Slim5hady68 address? Back up before updating.**
>
> Since version 3.5.1, the former built-in address automatically migrates to NTPure.app. Shortcuts, wallpapers, themes and preferences remain associated with the original website address and must be transferred using a backup.
>
> Existing valid custom URLs are preserved.
>
> If the old page is still open, keep that tab open and don't refresh it. Export your backup from **Settings → Shortcuts → Backup & restore** before updating.

## What's new in 3.5.2

- Improved custom image sizing in Full Tiles and Smoked Crystal.
- Delayed loading splash screen to reduce unnecessary flashes.
- Improved light and dark menu consistency, including Incognito mode.
- Clearer settings confirmations without unnecessary menu movement.
- Removed redundant menu navigation dots.
- Compact, themed confirmation when deleting saved themes.
- Refined long-press shortcut editing to prevent unintended keyboard activation.
- Improved Recall integration and cached website handling.
- Improved phone and tablet compatibility.

## Make it yours

- **Shortcuts:** Choose a grid with 4–6 columns, 1–3 rows and up to five swipeable pages, or organise your websites into labelled groups. Adjust spacing and vertical position, create folders and rearrange shortcuts.
- **Icons:** Choose Floating Icons, Smoked Crystal or Full Tiles. Adjust icon sizes, hide labels, choose a favicon source or upload custom artwork. Smoked Crystal features a custom rim colour and adjustable smoke intensity.
- **Appearance:** Set a background colour or wallpaper with zoom, positioning and dimming. Add an optional clock and date, customise the settings icon and save your favourite appearances as themes.
- **Menus:** Choose light or dark independently of the home screen, with an option to reduce visual effects.

## Screenshots

These screenshots show an earlier version.

<p align="center">
  <a href="images/readme-331-recall.webp"><img src="images/readme-331-recall.webp" alt="Recall with the page actions menu open" width="48%"></a>
  <a href="images/readme-331-general.webp"><img src="images/readme-331-general.webp" alt="General settings in light mode" width="48%"></a>
</p>
<p align="center"><sub>NTPure-Recall · General settings (light)</sub></p>

<p align="center">
  <a href="images/readme-331-standard-grid.webp"><img src="images/readme-331-standard-grid.webp" alt="Standard grid settings in dark mode" width="48%"></a>
  <a href="images/readme-331-grouped-grid.webp"><img src="images/readme-331-grouped-grid.webp" alt="Grouped shortcut settings in light mode" width="48%"></a>
</p>
<p align="center"><sub>Standard grid (dark) · Grouped shortcuts (light)</sub></p>

<p align="center">
  <a href="images/readme-331-editor.webp"><img src="images/readme-331-editor.webp" alt="Shortcut editor" width="48%"></a>
  <a href="images/readme-icon-styles.webp"><img src="images/readme-icon-styles.webp" alt="NTPure's three icon styles" width="48%"></a>
</p>
<p align="center"><sub>Shortcut editor · Three icon styles</sub></p>

## <img src="images/ntpure-recall-logo.png" alt="" width="28" height="28"> NTPure-Recall

**Pick up where you left off.**

Recall is an optional extension feature for finding an article you were reading, a product you were comparing or a page you closed earlier.

- Remembers up to 200 recently visited pages for 14 days.
- Groups related pages by website.
- Pins important pages indefinitely, subject to privacy exclusions and data removal.
- Saves pages as shortcuts.
- Removes individual entries or groups of unpinned pages without affecting browser history.
- Consolidates common tracking-only URL duplicates.
- Returns to an existing matching tab or reopens a closed page.
- Optional reading-position memory and product colour and size recognition on supported websites.

Enable Recall in **Settings → General → Optional features**.

Quick Access lets you choose whether the NTPure N opens a compact menu or Recall directly. With Recall disabled, it opens Settings.

Reading-position memory requires additional website access. Restoration depends on browser and website support. Product selections can only be restored when represented in the URL. Basic Recall works without additional permission.

## Getting started

### Using a custom new tab URL

If your browser supports custom new tab addresses, enter:

`https://ntpure.app/`

Save your selection and open a new tab.

### Using the NTPure extension

- **[Chrome Web Store](https://chromewebstore.google.com/detail/ntpure/kalebconapppcieophekdlabfacbjfid)** — official installation.
- **[Download CRX](https://ntpure.app/download)** — for compatible browsers such as BareBrowser.
- **[GitHub releases](https://github.com/NTPure/NTPure/releases)** — source code, release notes and release packages.

Disable any conflicting new tab extension. From the NTPure extension menu, select **NTPure.app** or **Custom URL**.

Standard Chrome may restrict direct CRX installation.

### Updating and extension compatibility

The official Chrome Web Store extension and the Google-signed CRX distributed through GitHub now share the same extension identity.

The earlier independently signed GitHub extension has a different identity.

Install updates over your existing installation using the same extension identity wherever possible. Uninstalling or switching between different identities may result in the loss of Recall data.

Website backups can transfer shortcuts, folders, wallpapers, themes and preferences between installations. Recall data remains associated with its original extension identity in version 3.5.2.

If the original website is unavailable, use an existing backup where possible. Otherwise, retain its browser storage in case access is restored.

## Editing and organising shortcuts

- Tap **+** to add a shortcut or folder.
- Tap an existing shortcut to open its website.
- Press and hold a shortcut to open its editor.

### Organise Shortcuts

1. Open **Settings → Shortcuts → Organise Shortcuts**.
2. **Hold & drag to rearrange.**
3. Drag shortcuts to rearrange them or create folders.
4. Tap **Done** to return to normal operation.

Organise mode is retained when returning from a website or refreshing the page. Fresh tabs open in normal mode.

Switching between Standard and Grouped layouts preserves your original grid positions. Reducing rows or pages hides additional shortcuts rather than deleting them.

## Backup and privacy

Export a JSON backup from **Settings → Shortcuts → Backup & restore** to keep your shortcuts, folders, layouts, wallpapers, icons, preferences and saved themes safe.

Restoring a backup replaces your current website configuration.

- Backups are limited to 64 MiB.
- Wallpaper images are limited to 50 megapixels and shortcut uploads to 16 megapixels before resizing.
- Settings and Recall data are stored locally.
- Recall is disabled by default.
- Recall is unavailable in Incognito tabs.
- Pages visited in Incognito are never recorded or saved to Recall.
- Common sensitive URLs, including login, payment and account verification pages, are excluded from Recall. No filter can identify every sensitive page.
- Turning off Recall clears its saved data.
- Recall history and reading positions are not included in website backups.

Favicons may be requested from Kiwi, Google or the shortcut website.

See the [privacy policy](PRIVACY.md) for further details.

## Lightweight by design

NTPure is event-driven, with no continuous background polling. Settings load on demand, and Recall avoids redundant updates from unrelated tab closures.

Reading positions and product details are stored separately for each page, reducing unnecessary storage writes.

**Average observed memory footprint: approximately 35 MB.**

Version 3.5.2 · Google Pixel 7 Pro · BareBrowser

Actual memory usage varies by browser, device and configuration.

## Project and distribution

- [Official website](https://ntpure.app/)
- [Chrome Web Store](https://chromewebstore.google.com/detail/ntpure/kalebconapppcieophekdlabfacbjfid)
- [Extension source code](https://github.com/NTPure/NTPure)
- [Web source code](https://github.com/NTPure/NTPure-Web)

## Licence

NTPure and NTPure-Recall source code are licensed under the [GNU General Public License v3.0](LICENSE).

See [Branding Guidelines](BRANDING.md) for use of the NTPure name, logos and visual identity. Third-party website logos and favicons remain subject to their respective owners' rights.

## Credits

- **d3ward** — Kiwi icon retrieval inspiration.
- **Astra** — AI-assisted development & testing.
- **Hooolm & DrumDestroyer** — Smoked Crystal icon concept inspiration.

---

*Minimalist by design. Personalised by you.*

Developed by **JT26~**

<p align="center">
  <img src="images/jt26ai-logo.png" alt="JT26~" width="80">
</p>
