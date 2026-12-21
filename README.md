# Cookie consent for MCMS

A cookie banner for sites built with
[django-mcms](https://github.com/7th-Pixel-Studio/django-mcms):

- **Accept** and **Reject** buttons that look the same, so rejecting is as
  easy as accepting.
- The choice is remembered in the visitor's browser for a number of days
  you choose, then the banner asks again.
- A **Cookie settings** link (a template) reopens the banner, so visitors
  can change their mind at any time.
- Other plugins, such as [analytics](https://github.com/7th-Pixel-Studio/mcms-plugin-analytics),
  read the choice through `window.MCMS.consent` and wait for **Accept**.

Needs django-mcms 0.3.0 or later.

The banner records a choice; it does not block other scripts by itself.
Scripts that set cookies must ask `window.MCMS.consent` first (the
analytics plugin does). Whether your site needs a banner, and what it must
say, depends on the law where you and your visitors are: this plugin is
not legal advice.

## Install

In the admin, **MCMS Plugins › Plugin store**, install **Cookie consent**
and tick **Active**. Or, from a ZIP of this repository: **MCMS Plugins ›
Plugins › Upload**.

## Settings

**MCMS Plugins › Plugin settings › Add**, choose the site and
`cookie_consent`:

| Setting | Default | Meaning |
| --- | --- | --- |
| Message | "We use cookies to understand how this site is used…" | The banner's text (line breaks are kept) |
| Accept button, Reject button | Accept, Reject | The buttons' labels |
| Privacy policy address | empty | A page of the site (`/privacy/`) or a full address; empty for no link |
| Privacy policy link text | Privacy policy | The link's text |
| Position | Bottom of the screen | Or the top. On phones the banner spans the screen's width |
| Remember the choice for (days) | 180 | 1 to 395 |
| Background, Text colour, Button colour | empty | Empty: the theme's surface, text and accent colours |

Settings are public (they are part of the page).

## The Cookie settings link

Add the **Cookie settings link** template (from Cookie consent) to your
footer.
It is a Link to `#cookie-settings` with the **Plugin** field set to
`cookie_consent:open`. Any element with that plugin value, and any link to
`#cookie-settings`, opens the banner. Opening a page at
`…#cookie-settings` opens it too.

## For other scripts

```js
const consent = window.MCMS && window.MCMS.consent;
if (!consent || consent.accepted()) {
  start();
} else {
  const stop = consent.onChange((status) => {
    if (status === "accepted") {
      stop();
      start();
    }
  });
}
```

| | |
| --- | --- |
| `consent.status()` | `"accepted"`, `"rejected"` or `"unset"` |
| `consent.accepted()` | `true` only after **Accept** |
| `consent.onChange(listener)` | Calls `listener(status)` after each change; returns a function that removes it |
| `consent.open()` | Shows the banner |
| `mcms:consent` event | Sent on `window` after each change, with `event.detail.status` |

Plugin scripts are deferred, so read `window.MCMS.consent` on
`DOMContentLoaded` or later: then it is there whatever the order of the
plugins.

The choice is kept in `localStorage` under `mcms-consent`
(`{"status": "accepted", "expires": <time>}`), not in a cookie, so it is
never sent to the server. When storage is blocked, the banner asks on each
page.

## Styling

The banner is `.mcms-consent` (`.mcms-consent--top` at the top), with
`.mcms-consent__message`, `.mcms-consent__policy`, `.mcms-consent__actions`
and `.mcms-consent__button`. It uses the theme's custom properties, so it
fits every theme; the colour settings are
`--plugin-cookie-consent-background`, `--plugin-cookie-consent-text-color`
and `--plugin-cookie-consent-accent`.

## Accessibility

The banner is a labelled region announced with its message, placed at the
end of the page so it does not get in the way of the content. The
**Cookie settings** link moves focus to the banner's first button and back
when the visitor chooses; **Escape** closes a reopened banner.

## Licence

BSD 3-Clause; see [LICENSE](LICENSE).
