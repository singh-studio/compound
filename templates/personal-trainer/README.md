# Personal Trainer Website Template

A one-page website for a personal trainer or strength coach: a bold hero, a clear coaching
offer, a pricing planner your visitors can play with, a coach story, client stories, FAQ and an
enquiry form.

Everything in the box is **sample content**. Every name, price, quote and contact detail is made up.
There is nothing to install and nothing to build. It is plain HTML, CSS and JavaScript.

## What you get

```
index.html            the page and its wording
css/styles.css        colours, fonts and layout
js/config.js          YOUR SETTINGS: brand name, prices, planner options, enquiry settings
js/planner-core.js    the planner maths (leave alone)
js/main.js            page behaviour (leave alone)
assets/               sample artwork (placeholder_*.svg) and the icon
tests/                planner checks you can run (optional)
ASSETS.md             every file in assets/, where it came from and what you may do with it
LICENSE-DRAFT.txt     draft licence text (see the note at the top before you rely on it)
```

## 1. Look at it

Double-click `index.html`. It opens in your browser straight from the folder.
Or, from this folder, run `python3 -m http.server 8080` and visit `http://localhost:8080`.

## 2. Put in your name

Open `js/config.js` and change `brand.name`, `brand.coach` and `brand.tagline`. Save, refresh.
The header, footer and browser tab pick them up. The `<title>` and description in the first lines
of `index.html` are what search engines show: edit those too.

## 3. Change the wording

All headlines and paragraphs are normal text in `index.html`. Open it in any text editor and edit
between the tags. The sections, in order: hero, figures strip, the three coaching options, how it
works, the plan builder, about the coach, client stories, questions, enquiry.

- **Delete a section** by removing everything from its `<!-- COMMENT -->` to the closing `</section>`.
  If you remove one, also remove its link in the menu at the top.
- **Figures strip** (9 yrs, 350+ ...): replace with true numbers, or delete the strip.
- **Client stories**: only use real quotes you have permission to publish. The sample ones are invented.
- **Remove the yellow "Demo template" bar** by deleting the `<aside class="demo-bar"> ... </aside>` block.

## 4. Change the offers and prices

Open `js/config.js` and find `planner.items`. Each option looks like this:

```js
{ id: "sessions", type: "quantity", billing: "week", price: 65, name: "Personal sessions",
  note: "One-to-one, hands-on coaching at the studio. Per week.", min: 0, max: 4 }
```

| Setting | Meaning |
| --- | --- |
| `id` | A short unique label. Keep it simple, no spaces. |
| `type` | `"toggle"` is an on/off tick. `"quantity"` is a number per week (with + and - buttons). |
| `billing` | `"week"` repeats every week. `"once"` is charged once. |
| `price` | The cost of one unit. Write `38` or `12.5`, no currency symbol. |
| `name`, `note` | What the visitor reads. |
| `includes` | (toggle only) ids of other options this one already covers. They show as "Included" and cost nothing while this one is ticked. |
| `min`, `max` | (quantity only) the lowest and highest number allowed. |

- **Add an option** by copying one line and giving it a new `id`. **Remove** one by deleting its line.
- **Commitment lengths** live in `planner.terms`: `weeks` is how long, `discountPercent` is taken off the
  weekly total only (never off one-off prices). Add or delete lines freely.
- **What is ticked at first** is `planner.defaults`.
- **Currency and number style**: set `locale` (e.g. `"en-NZ"`) and `currency` (e.g. `"NZD"`).
- **Prices on the three offer cards** and the hero ("From $38") follow your settings automatically. They are tied to the options
  with the ids `programme`, `sessions` and `classes`. If you rename those ids, edit the matching
  `data-price="..."` words in `index.html` to match.
- **Do you want the planner?** It helps visitors see what working with you costs. To remove it,
  delete the "PLANNER" section in `index.html` and its menu link. The page works without it.

How totals work: one-off prices are added once. Weekly prices are added up, the commitment discount
is taken off, and "Over N weeks" is `weekly x N + one-off`. The planner is for understanding the offer only.
It does not take payment or book anything.

## 5. Make the enquiry form work

By default the form **does not send anything**. It checks the fields and then says
"Preview only: nothing was sent." That is deliberate, so nothing can leak while you edit.
In `js/config.js`, `enquiry.mode` is one of:

- `"off"` (default): nothing is sent.
- `"mailto"`: when the visitor presses Send, their own email app opens with the enquiry written out.
  Set `enquiry.email` to your address. This is the simplest option and needs no extra service.
- `"endpoint"`: the page sends the enquiry to a form service you have signed up for.
  1. Set `enquiry.endpoint` to the service's `https://` address.
  2. In `index.html`, in the `Content-Security-Policy` line at the top, change `connect-src 'none'`
     to `connect-src https://your-form-service.example.com` (your service's address).
  The enquiry then sends the visitor's name, email, interest and message as JSON.

The privacy lock (that Content-Security-Policy line) stops the page talking to anyone else. Keep it. If you add a map, video,
visitor statistics or web fonts later, you will need to allow those addresses in it as well.

Because the form collects personal details, add your own privacy policy and tell visitors what you do
with their details.

## 6. Change colours, fonts and artwork

- **Colours and fonts**: the first 30 lines of `css/styles.css`. Change the values after `--volt`
  (the accent) and `--ink` / `--bone` (dark and light). The notes in the section below list which pairs have been checked
  for readability; re-check them if you change colours (free tool: search "WCAG contrast checker").
- **Fonts**: the template uses fonts already on the visitor's device, so there is nothing to download
  or license. To use your own font, put the file in `assets/`, add an `@font-face` rule to `styles.css`,
  and set `--font-display` or `--font-body`.
- **Pictures**: swap the files named `placeholder_*.svg` in `assets/` for your own photos
  (JPG or WebP). Update the `src`, and write `alt` text that describes the photo. Only use photos you own or are licensed to use.
  Keep `assets/favicon.svg` or replace it with your own icon.
- Update `ASSETS.md` when you change any files in `assets/`.

## 7. Put it online

Upload the whole folder to any static web host (the kind that serves plain files). There is
no server code. Before you do: replace the sample content, check the privacy line, set up the enquiry form,
add your privacy policy, delete the demo bar, and remove `<meta name="robots" content="noindex,nofollow">`
from `index.html` so search engines can list you.

## Checks that were run on this template

- **Planner maths**: `node --test tests/planner.test.mjs` (Node 18+). It covers totals, included items, quantity limits,
  discounts, wrong inputs and rounding. Prices are worked out in whole cents so totals never drift.
- **Readable colours**: all text pairs used on the page meet WCAG AA (4.5:1), and buttons, borders and focus rings meet 3:1.
  Lowest text ratio: 7.06:1.
- **Keyboard**: skip link, logical tab order, visible focus ring on every control, Space toggles options,
  arrow keys change commitment length, Escape closes the mobile menu. Questions open with Enter or Space.
- **Labels**: every field has a visible label, errors are announced, totals are announced politely as they change.
- **Motion**: the fade-ins are switched off for visitors who ask their device for reduced motion, and the page
  is fully readable with scripts off (apart from the planner).
- **Privacy**: no external fonts, scripts, images or trackers; the page is locked from connecting to other sites.

## Support and licence

See `LICENSE-DRAFT.txt`. This template is provided as is. Nothing in it is legal, medical or
financial advice: your own claims about results, qualifications and prices are your responsibility.
