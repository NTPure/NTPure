NTPure 3.5.4

Rediscover, Resume, Personalise.
In a regular window, tapping NTPure in the browser toolbar or Extensions menu
opens a compact menu with the installed version, Settings,
Shortcuts, Recall (when enabled) and View extension details. Settings, Shortcuts
and Recall reuse an idle NTPure home tab when active, otherwise opening a fresh one. The details
button opens the browser-owned extension management page, where the extension ID can be found.
Toolbar Settings and Shortcuts focus the dialog instead of the close button; pointer dismissal preserves the original close-button styling.
Recall opened from the browser toolbar returns focus to the home content rather than activating the in-page Quick Access control.
The toolbar offers NTPure.app (default) and Custom (HTTP or HTTPS).
Existing valid Custom destinations stay selected. Previous built-in destinations open NTPure.app.
The toolbar always opens Settings, Shortcuts and Recall on NTPure.app.
Website data is separate per origin. Use an existing backup from the previous site
and restore it on NTPure.app. Recall belongs to the installed extension ID.
Back up before changing your new tab destination.
With the matching 3.5.4 website, Settings → General → Backup & restore lets
you optionally include pinned pages only or all eligible Recall pages.
Combined backups are unencrypted local JSON. Restore merges Recall data, retains
existing pins and respects normal expiry and history limits. Older configuration
backups still work. Recall remains unavailable in Incognito. Reading-position
permissions must be enabled separately on the receiving installation.
The website controls shortcuts and folders. Hold a shortcut to edit it.
Choose Settings → Shortcuts → Organise Shortcuts to rearrange, then tap Done.
Quick Access keeps its transparent touch appearance while retaining keyboard focus.
Recall discards stale frames on page departure, retries an unresponsive frame once, and releases the overlay if opening fails. Settings remains lazy-loaded.
This release checks hash-based routes for sensitive destinations, clears pending reading positions when a tab closes after the worker restarts, and combines rapid scroll updates to reduce storage writes. Existing Recall history and pins are preserved on upgrade. Reading positions and product labels are migrated to small per-page storage records to avoid rewriting the history on scroll. Older extension versions cannot read those separated details; install updates in place, and do not downgrade. Hosted appearance changes take effect when the corresponding web files are deployed.

For an in-place update, use a
CRX signed by the original publisher in a compatible browser.
The extension opens the official NTPure website and provides optional
Recall, with up to 200 recently visited non-home pages for 14 days, plus pinned pages retained indefinitely unless removed or excluded for privacy.
Reading-position and product memory require explicit website access.
Recall is disabled by default on fresh installations and excludes private
browsing and common credential or account-verification URLs. Choose how to open Recall in General settings → Quick Access.
The extension is event-driven, with no continuous background polling.
Settings offer Dark or Light menu appearance and reduced visual effects; wider screens adapt automatically. Finite browser storage may require removal of saved pages, but pins are not silently evicted.

Back up your shortcuts before updating. Downgrading may require
uninstalling, which can erase saved extension data.

Licence: GNU General Public License v3.0 (see LICENSE).
Branding: see BRANDING.md. Third-party marks remain subject to their
respective owners’ rights.
Corresponding source: https://github.com/NTPure/NTPure

JT26~

Using NTPure in incognito: Chromium-based browsers may display their standard
incognito page when opening a private tab. In Bare Browser, tap Home to access
NTPure when configured as the homepage. Recall is disabled in incognito.
Normal-mode configuration remains separate until safe synchronisation is available.
