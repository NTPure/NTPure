# <img src="images/ntpure-logo.png" alt="" width="36" height="36"> NTPure

**P.A.L.M. — Practical · Adaptable · Lightweight · Minimalist**

*Designed to fit in the palm of your hand.*

NTPure is a customisable new tab page for people who prefer a clean, uncomplicated browsing experience. Designed for phones first, it also adapts to tablets and larger screens. Keep your favourite websites within reach, make the page your own and, with the optional NTPure-Recall, find your way back to pages you've recently visited.

No extra search bar or unnecessary widgets. Just your shortcuts and the features you choose.

**[Open NTPure.app](https://ntpure.app/)** — the official home of NTPure.

Version 3.5 is available for both the web app and extension. The [original GitHub Pages address](https://slim5hady68.github.io/NTPure/) remains supported for existing users but may be retired in a future release. New users are encouraged to use NTPure.app.

## Make it yours

- **Shortcuts:** Choose a grid with 4–6 columns, 1–3 rows and up to five swipeable pages, or organise your websites into labelled groups. Adjust spacing and vertical position, use folders and rearrange shortcuts by dragging them.
- **Icons:** Choose Floating icons, Smoked Crystal or Full Tiles. Adjust their size, hide labels, choose a favicon source or upload your own artwork. Smoked Crystal features a custom rim colour and adjustable smoke intensity.
- **Appearance:** Set a background colour or wallpaper with live zoom, positioning and dimming. Add an optional clock and date, customise the settings icon and save your favourite appearances as themes.
- **Menus:** Choose light or dark independently of the home screen, with an option to reduce blur, glare and motion.

## Screenshots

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

- Remembers up to 200 recent non-home pages for 14 days, with related pages grouped by website and the most recent shown first.
- Pin important pages indefinitely, save them as shortcuts or remove individual entries or clear unpinned pages from a website group without affecting browser history. Pins have no timed expiry and remain until unpinned, removed, excluded for privacy or Recall data is cleared.
- Cleaner titles and descriptions help distinguish pages; common tracking-only URL duplicates are consolidated.
- Return to an existing matching tab or reopen a closed page.
- Optional reading-position memory saves your place and can identify selected product colours and sizes on supported websites.

Enable Recall in **Settings → General → Optional features**. Quick Access lets you choose whether the N icon opens a compact menu or Recall directly. With Recall disabled, it opens Settings.

Reading-position memory requires additional website access. Restoration depends on browser and website support, particularly on dynamic pages. Product selections can only be restored when represented in the URL. Basic Recall works without this additional permission.

## Getting started

**Using a custom new tab URL**

If your browser supports this option, enter:

`https://ntpure.app/`

Save and open a new tab. A homepage setting alone will not replace your new tab page.

**Using the NTPure extension**

For browsers without a suitable new tab URL setting, or to use Recall:

1. [Download the extension (CRX)](https://github.com/Slim5hady68/NTPure/raw/refs/heads/main/extension/NTPure-3.5.crx).
2. Install it through a browser that supports direct CRX installation, such as BareBrowser on Android.
3. Disable any other new tab override. Open the NTPure extension menu and choose **New Tab Page URL**: NTPure.app, the original GitHub Pages address, or a custom HTTP(S) URL. Save your choice and open a new tab.

Standard Chrome may restrict direct CRX installation. Most website updates do not require an extension update.

**Chrome Web Store edition:** [Install NTPure from the Chrome Web Store](https://chromewebstore.google.com/detail/ntpure/kalebconapppcieophekdlabfacbjfid). Please note that the Web Store edition has a **different extension ID** from the GitHub CRX edition. They are separate installations: the Web Store edition will not update or replace an existing GitHub installation, and the GitHub edition will not update through the Web Store. They can be installed separately, but extension data is kept separately too. If you switch editions, export your shortcuts and settings backup before removing the old installation. **Recall history and pins are tied to the original extension ID and cannot be transferred automatically.**

**Updating:** Install new extension versions over your existing installation. Fresh installations default to NTPure.app; existing installations retain their selected destination, or the original address if no choice was previously saved. Uninstalling or downgrading may erase Recall data.

**Moving to NTPure.app:** The two official addresses have separate website storage. On the original site, export a backup in **Settings → Shortcuts → Backup & restore**. Select NTPure.app, open a new tab and restore your backup there. Recall history stays with the extension; it does not need to be moved.

A custom new tab URL receives no NTPure-specific settings integration. The extension menu still opens the last selected official NTPure site.

[Extension source ZIP](https://github.com/Slim5hady68/NTPure/raw/refs/heads/main/extension/NTPure-3.5-source.zip)

## A few useful tips

- Tap an empty **+** slot to add a shortcut or folder. Select **Edit shortcuts** in Settings to change existing items.
- In the standard grid, press and hold to move a shortcut, or drag it onto another to create a folder. Use **Manage folder → Dissolve folder** to split a folder when space permits. A folder with one remaining item becomes a normal shortcut.
- Switch between Standard grid and Grouped shortcuts in **Settings → Shortcuts → Shortcut Grid Layout**. Your original grid positions are preserved.
- Fewer rows or pages hide extra shortcuts rather than deleting them.
- Use **Settings → General → Themes** to save and switch between appearances. These are separate from your full configuration backups.

## Backup and privacy

Export a JSON backup from **Settings → Shortcuts** to keep your shortcuts, folders, layouts, images, preferences and saved themes safe. Restoring replaces your current configuration, so keep a backup before clearing site data or changing browsers. Backups are limited to 64 MiB; wallpaper images to 50 megapixels and shortcut uploads to 16 megapixels before resizing.

Your settings and Recall data are stored locally, not uploaded to GitHub. Recall is off by default. For privacy, Recall is unavailable in Incognito tabs. Pages visited in Incognito are never recorded or saved to Recall. Recall also skips common sensitive URLs, including login, payment and account verification pages, including common hash-based routes. No filter can identify every private page. Turning off Recall clears its saved data; Recall history and reading positions are not included in website backups.

Favicons may be requested from Kiwi, Google or the shortcut website. See the [privacy policy](PRIVACY.md) for permission and data-handling details.

## Lightweight by design

NTPure is event-driven, with no continuous background polling. Settings load on demand, and Recall avoids redundant updates from unrelated tab closures. Version 3.5 also optimises local storage by separating reading positions and product details into per-page records, reducing unnecessary storage writes. Recent testing on a Pixel 7 Pro in BareBrowser observed memory usage below 40 MB with the extension's service worker active; actual usage varies.

## Project and distribution

[NTPure.app](https://ntpure.app/) is live. GitHub remains the home of the project source code, extension downloads and issue reporting. The NTPure extension is now published on the [Chrome Web Store](https://chromewebstore.google.com/detail/ntpure/kalebconapppcieophekdlabfacbjfid).

## Licence

NTPure and NTPure-Recall source code are licensed under the [GNU General Public License v3.0](LICENSE).

See [Branding Guidelines](BRANDING.md) for use of the NTPure name, logos and visual identity. Third-party website logos and favicons remain subject to their respective owners' rights.

## Credits

- **d3ward** – Kiwi icon retrieval inspiration.
- **Hooolm & DrumDestroyer** – Smoked Crystal icon concept inspiration.

*Minimalist by design. Personalised by you.*

<p align="center">
  <img src="images/jt26ai-logo.png" alt="JT26~ai" width="80">
</p>
