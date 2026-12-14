# NTPure Privacy Policy

NTPure is a customisable new tab page hosted at https://ntpure.app/ and the original GitHub Pages address (https://slim5hady68.github.io/NTPure/). The NTPure extension lets you choose either official address or a custom HTTP(S) website for new tabs. It also provides optional NTPure-Recall, off by default on a fresh installation.

## Website data

Shortcuts, preferences, themes, custom icons and wallpapers are stored locally in your browser. Backup and restore are user initiated. Clearing website data may remove saved settings. The two official addresses have separate website storage; settings and shortcuts can be transferred using the backup and restore feature.

## New tab destination

The extension stores your selected new tab address locally, including the complete custom URL (which may include a query string or fragment). Each new tab navigates to that address. The destination website receives ordinary web requests and may process data under its own privacy practices; an HTTP address does not provide HTTPS encryption. Selecting a custom address does not give that website access to NTPure settings or Recall data; the extension menu continues to open the last selected official NTPure website. Optional reading-position memory operates on eligible visited websites, but not the exact configured new tab address.

## Optional NTPure-Recall

When enabled, Recall stores up to 200 recently visited non-home HTTP(S) pages in extension-local storage, including their URLs, page titles and last-visit timestamps. Unpinned entries expire after 14 days and are pruned during collection. Pinned pages are retained separately from the 200-page history limit until unpinned, removed, excluded by the sensitive-URL filter or Recall data is cleared. Removing a Recall entry does not delete browser history; a session-only exclusion prevents automatic re-collection until revisited. Saving a page as a shortcut explicitly transfers only the selected address and title to the hosted shortcut editor. Common tracking-only URL variations are consolidated for duplicate detection. Incognito browsing is excluded. Recall skips common authentication, account verification (including email verification), payment and credential-bearing URLs. Previously saved entries matching these exclusions are pruned, including pins. It cannot identify every sensitive page. Display labels are cleaned locally without fetching additional website metadata. Page titles and URLs may contain private information.

Optional reading-position memory requests scripting and HTTP(S) website access. When enabled, it stores scroll coordinates, structural paths for nested scroll containers and selected product colour or size labels where supported. It does not collect article text, images or free-text form inputs. Website access is not required for basic Recall. Turning off reading-position memory clears its saved coordinates and detected product labels and requests removal of the optional permissions. Turning off Recall clears its saved pages and associated reading-position data.

## Extension permissions and local storage

The extension uses tabs, idle and storage permissions to identify foreground pages while the browser is active and retain preferences and Recall data. It accesses the official NTPure pages to integrate settings and Quick Access. Optional scripting and website access are requested only for reading-position memory. Recall records are stored locally and are not uploaded as a history database or included in website configuration backups. When you choose to save a Recall page as a shortcut, its address and title are passed locally to the official NTPure shortcut editor; the icon preview may contact an external favicon service with its domain, including before you confirm the shortcut. Recall can be disabled in NTPure Settings → General → Optional features. On upgrade, previously collected legacy usage statistics are deleted.

## External services

GitHub Pages hosts both official addresses and may process normal web request information according to [GitHub's privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

While displaying shortcuts or previewing them in the editor (including while entering an address), NTPure can request icons from Kiwi Browser's logo service, Google's favicon service, or directly from the shortcut website. These services may receive the requested domain and ordinary connection information. [Google's privacy policy](https://policies.google.com/privacy) applies to its service. Visiting a shortcut opens an external site subject to its own privacy practices.

## Chrome Web Store Limited Use

NTPure's use of information obtained through Google APIs complies with the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/limited-use), including its Limited Use requirements. NTPure does not sell user data or use it for advertising.

## Contact

Questions can be raised through the [NTPure GitHub repository](https://github.com/slim5hady68/NTPure).
