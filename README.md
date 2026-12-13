# <img src="images/ntpure-logo.png" alt="" width="36" height="36"> NTPure

**P.A.L.M. — Practical · Adaptable · Lightweight · Minimalist**

*Designed to fit in the palm of your hand.*

NTPure is a customisable new tab page for people who prefer a clean, uncomplicated browsing experience. Designed for phones first, it also adapts to tablets and larger screens. Keep your favourite websites within reach, make the page your own and, with the optional NTPure-Recall, find your way back to pages you've recently visited.

No extra search bar or unnecessary widgets. Just your shortcuts and the features you choose.

**[Open NTPure](https://slim5hady68.github.io/NTPure/)** · **[Download NTPure 3.3.1 (CRX)](https://github.com/Slim5hady68/NTPure/raw/refs/heads/main/extension/NTPure-3.3.1.crx)**

## Make it yours

- **Shortcuts:** Choose a grid with 4–6 columns, 1–3 rows and up to five swipeable pages, or organise your websites into labelled groups. Adjust spacing and vertical position, use folders and rearrange shortcuts by dragging them.
- **Icons:** Choose Floating icons, Smoked Glass or Full Tiles. Adjust their size, hide labels, choose a favicon source or upload your own artwork.
- **Appearance:** Set a background colour or wallpaper with live zoom, positioning and dimming. Add an optional clock and date, customise the settings icon and save your favourite appearances as themes.
- **Menus:** Choose light or dark independently of the home screen, with an option to reduce blur, glare and motion.

## Screenshots

<p align="center">
  <a href="images/readme-recall-group.webp"><img src="images/readme-recall-group.webp" alt="Recall with the page actions menu open" width="48%"></a>
  <a href="images/readme-general-settings.webp"><img src="images/readme-general-settings.webp" alt="General settings in light mode" width="48%"></a>
</p>
<p align="center"><sub>NTPure-Recall · General settings (light)</sub></p>

<p align="center">
  <a href="images/readme-shortcuts-settings.webp"><img src="images/readme-shortcuts-settings.webp" alt="Standard grid settings in dark mode" width="48%"></a>
  <a href="images/readme-grouped-shortcuts.webp"><img src="images/readme-grouped-shortcuts.webp" alt="Grouped shortcut settings in light mode" width="48%"></a>
</p>
<p align="center"><sub>Standard grid (dark) · Grouped shortcuts (light)</sub></p>

<p align="center">
  <a href="images/readme-shortcut-editor.webp"><img src="images/readme-shortcut-editor.webp" alt="Shortcut editor" width="48%"></a>
  <a href="images/readme-icon-styles.webp"><img src="images/readme-icon-styles.webp" alt="NTPure's three icon styles" width="48%"></a>
</p>
<p align="center"><sub>Shortcut editor · Three icon styles</sub></p>

<sub>Phone screenshots; the editor and icon comparisons may show earlier styling.</sub>

## <img src="images/ntpure-recall-logo.png" alt="" width="28" height="28"> NTPure-Recall

**Pick up where you left off.**

Recall is an optional extension feature for finding an article you were reading, a product you were comparing or a page you closed earlier.

- Remembers up to 200 recent non-home pages for 14 days, with related pages grouped by website and the most recent shown first.
- Pin important pages indefinitely, save them as shortcuts or remove individual entries. Pins have no timed expiry and remain until unpinned, removed, excluded for privacy or Recall data is cleared.
- Cleaner titles and descriptions help distinguish pages; common tracking-only URL duplicates are consolidated.
- Return to an existing matching tab or reopen a closed page.
- Optional reading-position memory saves your place and can identify selected product colours and sizes on supported websites.

Enable Recall in **Settings → General → Optional features**. Quick Access lets you choose whether the N icon opens a compact menu or Recall directly. With Recall disabled, it opens Settings.

Reading-position memory requires additional website access. Restoration depends on browser and website support, particularly on dynamic pages. Product selections can only be restored when represented in the URL. Basic Recall works without this additional permission.

## Getting started

**Using a custom new tab URL**

If your browser supports this option, enter:

`https://slim5hady68.github.io/NTPure/`

Save and open a new tab. A homepage setting alone will not replace your new tab page.

**Using the NTPure extension**

For browsers without a suitable new tab URL setting, or to use Recall:

1. [Download the extension (CRX)](https://github.com/Slim5hady68/NTPure/raw/refs/heads/main/extension/NTPure-3.3.1.crx).
2. Install it through a browser that supports direct CRX installation, such as BareBrowser on Android.
3. Disable any other new tab override and open a new tab.

Standard Chrome may restrict direct CRX installation. Most website updates do not require an extension update.

**Updating:** Install new extension versions over your existing installation. Uninstalling or downgrading may erase Recall data.

[Extension source ZIP](https://github.com/Slim5hady68/NTPure/raw/refs/heads/main/extension/NTPure-3.3.1-source.zip)

## A few useful tips

- Tap an empty **+** slot to add a shortcut or folder. Select **Edit shortcuts** in Settings to change existing items.
- In the standard grid, press and hold to move a shortcut, or drag it onto another to create a folder. Use **Manage folder → Dissolve folder** to split a folder when space permits. A folder with one remaining item becomes a normal shortcut.
- Switch between Standard grid and Grouped shortcuts in **Settings → Shortcuts → Shortcut Grid Layout**. Your original grid positions are preserved.
- Fewer rows or pages hide extra shortcuts rather than deleting them.
- Use **Settings → General → Themes** to save and switch between appearances. These are separate from your full configuration backups.

## Backup and privacy

Export a JSON backup from **Settings → Shortcuts** to keep your shortcuts, folders, layouts, images, preferences and saved themes safe. Restoring replaces your current configuration, so keep a backup before clearing site data or changing browsers.

Your settings and Recall data are stored locally, not uploaded to GitHub. Recall is off by default, excludes incognito browsing and skips common sensitive URLs, including login, payment and account verification pages. No filter can identify every private page. Turning off Recall clears its saved data; Recall history and reading positions are not included in website backups.

Favicons may be requested from Kiwi, Google or the shortcut website. See the [privacy policy](PRIVACY.md) for permission and data-handling details.

## Lightweight by design

NTPure is event-driven, with no continuous background polling. Earlier testing on a Pixel 7 Pro in BareBrowser observed approximately 45 MB of memory use when the extension's service worker was active; actual usage varies.

Version 3.3 underwent a code audit and [automated Chromium checks](https://github.com/Slim5hady68/NTPure/actions/runs/49031694422) across phone and tablet-sized layouts (simulated Recall touch required a mouse-click fallback). Version 3.3.1 adds focused interface fixes, checked with code-level regression tests and phone testing. A full new browser test run, physical tablet touch testing and current-release memory profiling remain outstanding.

## Looking ahead

NTPure has secured **NTPure.app** as its future home. A Chrome Web Store release is also planned. For now, GitHub remains the home of the project.

## Licence and credits

[GPL-3.0](LICENSE) · [Branding guidelines](BRANDING.md)

Thanks to **d3ward** for the Kiwi icon retrieval inspiration and **DrumDestroyer** for the icon concept inspiration. Third-party website logos belong to their respective owners.

<p align="center">
  <img src="images/jt26ai-logo.png" alt="JT26~ai" width="80">
</p>
