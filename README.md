# Maths Ques

A responsive multiple-choice maths game with JHS and SHS year groups, topic-based practice, and worked answer hints. Topics include bearings for JHS 2-3 and bearings and vectors for SHS 1-3.

## Play locally

Open `index.html` in a browser, or serve the folder with any static web server:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

Select **Let's play**, choose JHS or SHS, pick your year group, and then choose a maths topic. Use the settings button to choose 5, 10, 15, or 20 questions and toggle background music, music volume, and answer sounds. Music is generated in the browser and starts when you choose a topic.

The [Terms of Use and Privacy Notice](policies.html) explain the site's usage terms and browser storage.

## Security

This static site uses a restrictive Content Security Policy with a default-deny policy, limits browser permissions, and avoids injecting dynamic content as HTML. The Pages workflow uses pinned action revisions and minimal deployment permissions. The game has no server-side accounts or stored private data; GitHub Pages does not provide custom HTTP response headers or server-side abuse protection, so the policy cannot replace server-enforced headers or eliminate all attack risks.
