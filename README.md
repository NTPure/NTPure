# <img src="https://raw.githubusercontent.com/NTPure/NTPure/main/images/ntpure-logo.png" alt="" width="36" height="36"> NTPure

**P.A.L.M. — Practical · Adaptable · Lightweight · Minimalist**

*Designed to fit in the palm of your hand.*

NTPure is a customisable new tab page for people who prefer a clean, uncomplicated browsing experience. Designed for phones first, it also adapts to tablets and larger screens.

Keep your favourite websites within reach, make the page your own and, with the optional NTPure-Recall, find your way back to pages you've recently visited.

No extra search bar or unnecessary widgets. Just your shortcuts and the features you choose.

**[NTPure.app](https://ntpure.app/)** — the official home of NTPure.

Current version: **3.5.4**

> [!IMPORTANT]
> [BareBrowser 2.3.0](https://github.com/BareBrowser/bare-browser/releases/tag/v2.3.0) introduced an adaptive toolbar. NTPure 3.5.4 has not yet been tested with this toolbar.

## What's new in 3.5.4

- **Incognito support** — mirror your normal new tab preferences in private browsing, without enabling management menus or Recall.
- **Import browser bookmarks** — select favourites and import them directly into Standard shortcuts or a named group.
- **Menu optimisation** — reorganised General and Shortcuts settings, collapsible sections, consistent menu heights, stationary headers and footers, scrolling when needed and swipe navigation between General, Shortcuts and Recall.
- **Appearance** — System, Dark and Light menu modes, plus reduced visual effects for solid backdrops, flat controls and reduced motion.
- **Shortcut editing** — duplicate an existing shortcut using the overlapping-squares button, edit the independent copy and save it. Share shortcut URLs directly from the editor.
- **Folder management** — select multiple shortcuts to move out or remove, or dissolve a folder while retaining its shortcuts.
- **Recall** — share individual pages and confirm removal without deleting browser history.

### Using NTPure in incognito (BareBrowser)

1. Set your browser homepage to `https://ntpure.app/`.
2. Enable incognito access for the NTPure extension in your browser's extension settings.
3. Keep a normal NTPure tab open.
4. Switch to incognito mode and tap the browser's **+** button.
5. Tap the browser's **Homepage** (house) button to load NTPure.

NTPure mirrors your normal new tab preferences, including shortcuts, folders, themes, wallpaper and appearance settings. All NTPure menus are disabled in incognito mode, with Settings and Recall available exclusively in normal browsing mode. Preference mirroring requires incognito extension access and an open normal NTPure tab. Private browsing activity is never recorded by NTPure.

If preferences are unavailable, check that the extension has incognito access and that a normal NTPure tab remains open, then refresh the private page. If normal browsing cannot be verified, management menus remain unavailable.

### Importing browser bookmarks

1. In a normal NTPure tab, open **Shortcuts → Import bookmarks**.
2. Tap **Read browser bookmarks** and grant bookmark access if prompted.
3. Expand folders or search by title, URL or folder. Tick individual bookmarks or folders, or use **Select all**.
4. In Standard layout, bookmarks go directly onto your new tab pages. In Grouped view, choose **Import to group** and select General, an existing group or **Create new group** and enter its name.
5. Review the capacity preview and tap **Import selected**. Duplicates are skipped, and the latest import can be undone while its configuration remains unchanged. Your original browser bookmarks are never modified or deleted.

Bookmark importing makes setting up NTPure quick and easy. Select your favourite browser bookmarks and import them directly into your Standard shortcut grid or a named group in Grouped view.

When using Grouped view, you can select an existing group or create a new named group directly during importing.

NTPure is designed for fast, efficient everyday browsing, not as a replacement for your browser's bookmark manager.

## Make it yours

- **Shortcuts:** Choose a grid with 4–6 columns, 1–3 rows and up to five swipeable pages, or organise your websites into labelled groups. Adjust spacing and vertical position, create folders and rearrange shortcuts.
- **Icons:** Choose Floating Icons, Smoked Crystal or Full Tiles. Adjust icon sizes, hide labels, choose a favicon source or upload custom artwork. Smoked Crystal features a custom rim colour and adjustable smoke intensity.
- **Appearance:** Set a background colour or wallpaper with zoom, positioning and dimming. Add an optional clock and date, customise the settings icon and save your favourite appearances as themes.
- **Menus:** Choose System, Dark or Light independently of the home screen, with an option to reduce visual effects.

## Screenshots

New screenshots show NTPure 3.5.4 in BareBrowser.

<p align="center">
  <a href="images/readme-354-general.webp"><img src="images/readme-354-general.webp" alt="General settings (light)" width="48%"></a>
  <a href="images/readme-354-shortcuts.webp"><img src="images/readme-354-shortcuts.webp" alt="Shortcuts settings (dark)" width="48%"></a>
</p>
<p align="center"><sub>General settings (light) · Shortcuts settings (dark)</sub></p>

<p align="center">
  <a href="images/readme-354-group-import.webp"><img src="images/readme-354-group-import.webp" alt="Import bookmarks into a new group (light)" width="48%"></a>
  <a href="images/readme-354-recall.webp"><img src="images/readme-354-recall.webp" alt="Recall (dark)" width="48%"></a>
</p>
<p align="center"><sub>Import bookmarks into a new group (light) · Recall (dark)</sub></p>

<p align="center">
  <a href="images/readme-354-edit-shortcut.webp"><img src="images/readme-354-edit-shortcut.webp" alt="Edit shortcut (light)" width="48%"></a>
  <a href="images/readme-354-incognito.webp"><img src="images/readme-354-incognito.webp" alt="Incognito shortcuts in BareBrowser" width="48%"></a>
</p>
<p align="center"><sub>Edit shortcut (light) · Incognito shortcuts in BareBrowser</sub></p>

<p align="center">
  <a href="https://raw.githubusercontent.com/NTPure/NTPure/main/images/readme-331-grouped-grid.webp"><img src="https://raw.githubusercontent.com/NTPure/NTPure/main/images/readme-331-grouped-grid.webp" alt="Grouped shortcuts" width="48%"></a>
  <a href="https://raw.githubusercontent.com/NTPure/NTPure/main/images/readme-icon-styles.webp"><img src="https://raw.githubusercontent.com/NTPure/NTPure/main/images/readme-icon-styles.webp" alt="Icon styles" width="48%"></a>
</p>
<p align="center"><sub>Grouped shortcuts · Icon styles</sub></p>

## <img src="https://raw.githubusercontent.com/NTPure/NTPure/main/images/ntpure-recall-logo.png" alt="" width="28" height="28"> NTPure-Recall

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

Enable Recall in **Settings → General → Recall settings**.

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

Website backups can transfer shortcuts, folders, wallpapers, themes and preferences between installations. Recall does not transfer automatically between extension identities. With compatible versions on both devices, include Recall in a backup before switching and restore it on the destination.

If the original website is unavailable, use an existing backup where possible. Otherwise, retain its browser storage in case access is restored.

## Editing and organising shortcuts

- Tap **+** to add a shortcut or folder.
- Limit: 24 shortcuts per folder.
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

Export a JSON backup from **Settings → General → Backup & restore** to keep your shortcuts, folders, layouts, wallpapers, icons, preferences and saved themes safe.

Exported backups can be shared from your device’s file manager. Restoring a backup replaces your current website configuration. Older configuration-only backups still work.

With Recall enabled in a normal tab, tick **Include Recall** and choose **Pinned pages only** or **All Recall data** to include saved pages and available reading positions. Restored Recall entries merge with eligible existing records. Restore can enable Recall after confirmation. Reading-position permissions must be granted separately. The JSON file is unencrypted and may contain private page titles and addresses. Keep it secure.

- Backups are limited to 64 MiB.
- Wallpaper images are limited to 50 megapixels and shortcut uploads to 16 megapixels before resizing.
- Settings and Recall data are stored locally.
- Recall is disabled by default.
- Recall is unavailable in Incognito tabs.
- Pages visited in Incognito are never recorded or saved to Recall.
- Common sensitive URLs, including login, payment and account verification pages, are excluded from Recall. No filter can identify every sensitive page.
- Turning off Recall clears its saved data.
- Backups exclude Recall by default. The optional Recall section has an 8 MiB limit.
- While Recall is enabled, the extension stores local fingerprints of eligible shortcut addresses. After the index syncs, exact matches are skipped unless pinned. Redirects and different queries can produce distinct addresses. Earlier unpinned entries expire normally.

Favicons may be requested from Kiwi, Google or the shortcut website.

See the [privacy policy](PRIVACY.md) for further details.

## Lightweight by design

NTPure is event-driven, with no continuous background polling. Settings load on demand, and Recall avoids redundant updates from unrelated tab closures.

Reading positions and product details are stored separately for each page, reducing unnecessary storage writes.

During personal testing of 3.5.3 development builds on a Pixel 7 Pro in BareBrowser, the extension service worker averaged approximately 33 MB. This excludes the new tab page and other browser processes.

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
  <img src="https://raw.githubusercontent.com/NTPure/NTPure/main/images/jt26ai-logo.png" alt="JT26~" width="80">
</p>
