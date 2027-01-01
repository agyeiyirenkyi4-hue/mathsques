# Math challenge quiz

A responsive multiple-choice maths game with free JHS and SHS year groups, topic-based practice, hints, and worked answers. It also includes original maths learning guides and an informational preview of planned premium practice packs.

## Play locally

Open `index.html` in a browser, or serve the folder with any static web server:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

Select **Let's play**, choose JHS or SHS, pick your year group, and then choose a maths topic. Use the settings button to choose 5, 10, 15, or 20 questions and toggle background music, music volume, and answer sounds. Music is generated in the browser and starts when you choose a topic.

Read the [About page](about.html), [math learning guides](study-guides.html), [contact information](contact.html), [premium preview](premium.html), and [Terms of Use and Privacy Notice](policies.html).

## Publishing and monetization

The site is currently a static GitHub Pages app. All existing practice remains free. The premium page is a catalog preview only; it does not take payment or unlock paid content. Real purchases need a secure checkout and server-side entitlement checks, which cannot be safely implemented in this static app alone.

No ads are active. AdSense approval is not guaranteed by adding policy pages: the owner must apply to Google, verify an eligible site/domain, supply the publisher ID and `ads.txt` record, and configure the required consent and child-directed-ad settings before enabling ads. The current restrictive Content Security Policy blocks third-party ad scripts and must be deliberately updated for any approved ad integration.

The current site is published at `https://agyeiyirenkyi4-hue.github.io/mathsques/`. A custom domain is optional for hosting and must be owned and configured by the site owner before it can be connected.

## Security

This static site uses a restrictive Content Security Policy with a default-deny policy, limits browser permissions, and avoids injecting dynamic content as HTML. The Pages workflow uses pinned action revisions and minimal deployment permissions. The game has no server-side accounts or stored private data; GitHub Pages does not provide custom HTTP response headers or server-side abuse protection, so the policy cannot replace server-enforced headers or eliminate all attack risks.
