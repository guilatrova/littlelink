# Link shortener: UI facts

Exact values from `prototype.html`, the approved Pixel design. If this file and the prototype ever disagree, the prototype wins. Sizes in px assume a 16px root. The "Demo" button and everything inside `#dock` are not part of the design.

## Colours

| Use | Value |
| --- | --- |
| Page background | `#141714` |
| Field, menu box | `#1c211c` |
| Link field on hover | `#20271f` |
| Text | `#eeeee5` |
| Secondary text | `#adb5a7` |
| Accent (name, Create, headings, focus edge) | `#c5ed95` |
| Field edge | `#394332` |
| Error text | `#f2b8a0` |
| Background dots | `#252c23` |
| Dots near the mouse | `#6f8a55` |
| Placeholder | `#8b9585` |
| Short name placeholder | `#4d5a44` |
| Ring 1 / ring 2 at rest (also the missing page) | `#56654b` / `#7c8a6f` |
| Selected choice, selected menu item | `#2f3b29` |
| Dashed divider, skeleton boxes | `#2c3528` |
| Row icon | `#87a067`, accent on row hover |
| Behind the menu | `#0b0d0bd9` |

- Text on accent buttons is `#141714`. On hover (mouse only) accent buttons turn `#eeeee5`.
- The path part of a destination has 68% opacity; the host is at 100%.
- Ring 1 turns accent when the link is valid. Ring 2 turns `#eeeee5` when the name is usable.
- `color-scheme: dark`. There is no light theme.

## Fonts and sizes

Google Fonts: DM Sans 400, 500, 600 (fallback `system-ui, sans-serif`) and Pixelify Sans 400, 500 (fallback `monospace`).

| Text | Font | Size / line height |
| --- | --- | --- |
| Body, edit fields | DM Sans 400 | 16 / 1.5 |
| Link field, menu field | DM Sans 400 | 17 |
| Expiry choices | DM Sans 500 | 16 |
| Create | DM Sans 600 | 17 |
| Paste | DM Sans 500 | 16 |
| Destination, time left, messages, also in the menu | DM Sans 400 | 15 (messages / 1.4) |
| Menu actions | DM Sans 500 | 15 |
| Esc or Close in the menu | DM Sans 400 | 15 |
| "Nothing matches" and empty list lines | DM Sans 400 | 16 |
| Copy bar | DM Sans, "Copy" 600 | 16, 15 under 720 |
| Menu shortcut labels | DM Sans 500 | 13 |
| Domain above the name | Pixelify 400 | 22 / 1.2 |
| Short name | Pixelify 500 | 76 / 1.15, 60 under 720, letter spacing -0.02em |
| "Links" heading | Pixelify 400 | 24 / 1.3 |
| Name in a row | Pixelify 400 | 22 / 1.35 |
| Name in the deleted line | Pixelify 400 | 18 / 1.35 |
| Name in the menu | Pixelify 400 | 20 / 1.3 |
| Missing page heading | Pixelify 500 | `clamp(36px, 9vw, 60px)` / 1.1, letter spacing -0.02em |

The short name shrinks to fit the form width minus 12px, down to 18px. Its field stays 84px high, so nothing moves.

## Spacing and widths

| Item | Desktop | Under 720 |
| --- | --- | --- |
| Column | 688 max, 640 of content | full width |
| Page padding top / sides / bottom | 72 / 24 / 150 | 32 / 16 / 130 |
| Link field | 64 high, left padding 20, right 8, gap 14 | left padding 16 |
| Rings | 66 x 45, margin 20 above, 16 below | same |
| Expiry and Create | one line, 16 above | stacked, gap 12 |
| Expiry choice | 44 high, 15 side padding | 11 side padding, spread over the width |
| Create | 56 high, 156 min width, 26 side padding | full width |
| Space above "Links" | 72 | 48 |
| Search | 260 x 48 | `min(260px, 62vw)` x 48 |
| Row | 80 min height, 12 padding, columns 24 / rest / auto / auto, gap 18 | columns 24 / rest / auto, gap 14, time left under the destination |
| Row actions | Copy, Edit, Delete | Copy, More. More opens a line with Edit and Delete |
| Menu | 600 wide, 12vh from the top, 24 at the sides, list up to 420 high | 8 from the edges, list up to the visible height minus 150 |

- Icon buttons and text buttons: 44 minimum height. Icons: 24 x 24 from a 12 x 12 grid, crisp edges.
- Copy bar: 56 high, 20 side padding, 16 below. On a phone it has no icon.
- Edit form: 20 above, 24 below, gap 10. Fields 52 high, 16 side padding. Buttons 44 high, 20 side padding, gap 8.
- Hours field: 84 x 44. Deleted line: 64 high. Message line: 44 minimum height.
- Menu item: 60 minimum height, padding 6 / 14 / 6 / 12 (top, right, bottom, left), columns 24 / rest / auto, gap 16. The list has 8 side margin and 8 padding above and below.
- Menu field: 64 high, left padding 20 (16 under 720), right 8, gap 14. Esc or Close has 14 side padding.
- Menu actions: 44 high, 48 and equal width on a phone, 12 side padding, gap 4, aligned right on desktop. 8 around the line. "Nothing matches" line: 64 high, 12 side padding.
- Missing page: centred in the window, padding 32 top, 24 sides, 12vh bottom. Rings 160 x 75, 32 above the heading. Heading 12em max width, balanced lines, accent colour. One unit in the ring drawing is 5px: ring 1 ends 5 units to the left, ring 2 ends 13 to the right and 5 down, both drawn from the same 14 x 10 ring.
- Skeleton: 4 rows with the normal row layout. Icon box 24 x 24. Other boxes are .75em high. Widths for name / destination / time: 70 / 260 / 62, 130 / 220 / none, 104 / 250 / 56, 96 / 240 / 74, never wider than the space. On desktop the time box ends 122 before the right edge, where the buttons start.
- With the extra "time left" choice, choices have 7 side padding under 720.
- Under 360: choices have 7 side padding, or 5 and 15px text with the extra choice. Menu field padding is 14 left, 4 right, gap 10.
- Background dots: 1px radius every 24px. The mouse lights them in a 190px circle that fades out.
- Pixel corners: every box has one square cut from each corner, 6px on large boxes and 4px on small ones (edit fields, search, hours, Save, selected choice, menu item). The edge is 1px.
- Divider above each row: 2px high, 4px dash, 4px gap.

## Breakpoints

- `max-width: 719px`: phone layout. `max-width: 359px`: tighter expiry choices and menu field.
- `hover: hover`: all hover effects. `pointer: coarse`: no shortcut labels, "Close" in place of "Esc", the touch paste hint, and tap to select in the menu.

## Motion

Main easing, called "ease" below: `cubic-bezier(.3,.7,.2,1)`. Where no easing is given, it is the CSS default `ease` for transitions and `linear` for script animations.

| What | In | Out |
| --- | --- | --- |
| Anything that opens in place: messages, copy bar, edit form, phone action line, hours, search, deleted line, menu actions | height 200ms ease, opacity 200ms | the same, reversed |
| One message replaced by another | height 200ms ease | same |
| Selected expiry mark | position and width 200ms ease | same |
| "Time left" choice in the form | fades in 200ms ease, the others slide 200ms ease | removed at once, the others slide 200ms ease |
| Rings join when the form is ready | 260ms `cubic-bezier(.3,1.5,.5,1)` | same |
| Ring colour | 200ms | 200ms |
| Short name size | 120ms | 120ms |
| Paste button | width 200ms ease, opacity 200ms | same |
| Row added | 220ms ease, fade and 10px down | 160ms linear, fade and scale to .98 |
| Other rows moving | 220ms ease | same |
| Empty or "nothing matches" line | 200ms fade | 160ms linear, fade and scale to .98 |
| Copy to Copied | opacity and movement 200ms, stays 1500ms | 200ms |
| Create hover | 2px up, 200ms | 200ms |
| Press | icon and text buttons scale .95, copy bar scale .985, 120ms; Create 1px down, 200ms | same |
| Hover colours | 200ms | 200ms |
| Menu | background opacity 200ms, box from 12px above 200ms ease | the same, reversed |
| Menu items | new 160ms fade, moved 160ms ease, list height 200ms ease | removed at once |
| First load | boxes pulse; real rows fade in 200ms | boxes removed at once |

Once only or repeating:

- Create sends 12 squares of 6px up from the button: 420ms, `steps(9)`.
- Undo line empties from right to left: 5s, `steps(40)`.
- Create with a name in use: "Replace it" moves 5px right and back, 180ms, twice.
- Saving for more than 1 second: the destination pulses to 35% opacity, 1.1s each way, `ease-in-out`. Skeleton boxes use the same pulse.
- Missing page: the rings move apart once, 600ms ease.
- Reduced motion: every change is instant, no squares and no pulse. A row still saving stays at 60% opacity. The deleted line still lasts 5 seconds.

## Text, word for word

NAME, HOST, QUERY and N are filled in. NAME is semibold in messages.

| Where | Text |
| --- | --- |
| Page title, hidden main heading | Short links |
| Link field label / placeholder | Long link / Paste a long link |
| Link field placeholder while a paste hint shows | A long link |
| Name field label / placeholder | Short name / name |
| Domain above the name | guilatrova.com/l/ |
| Paste button | Paste |
| Paste hint, touch | Hold to paste |
| Paste hint, keyboard | Press Ctrl+V (Press Cmd+V on a Mac) |
| Expiry group label | Expires |
| Expiry choices | 1h, 24h, 7d, never, custom |
| Custom unit and label | hours |
| Main button | Create |
| Main button when replacing | Replace |
| List heading | Links |
| Search label and placeholder | Search |
| Row actions | Copy, Edit, Delete, More |
| After copying | Copied |
| Edit buttons | Cancel, Save |
| Before the name in the edit form | /l/ |
| Time left | N min left, N h left, N days left |
| Deleted line | NAME deleted, with the button Undo |
| Empty list | Your links will show up here. |
| Nothing found | Nothing matches “QUERY”. |
| No link on Create | Paste the long link first. |
| Invalid link | That is not a web address. |
| No name on Create | Give it a short name. |
| Invalid name | Use letters, numbers, - and _ only. |
| Reserved name | NAME is reserved. Pick another name. |
| Invalid hours | Use a number above 0. |
| Name in use, form | NAME already goes to HOST. Button: Replace it |
| After "Replace it" | NAME will go to the new link. Button: Keep the old one |
| Name in use, edit | NAME is already in use. |
| Create failed | Could not save NAME. Button: Try again |
| Edit failed | Could not save. Changed back. Button: Try again |
| Delete failed | Could not delete. It is still here. Button: Try again |
| Copy failed | Could not copy. Select it: guilatrova.com/l/NAME |
| Menu label | Menu |
| Menu field | Find a link or an action |
| Menu items and actions | New link, Copy, Edit, Delete |
| Menu close, mouse / touch | Esc / Close |
| Missing page heading and title | Link not found or expired |

Error text uses the error colour. "Name in use" and "will go to the new link" use the secondary text colour.

## Validation

**Link**

- Spaces around it are removed. Spaces inside make it invalid.
- With no scheme, `https://` is added. Only `http` and `https` are accepted.
- The host needs a dot followed by at least 2 letters, numbers or hyphens.
- The error shows when the field loses focus, after a paste, or on Create. It goes away while typing.

**Name**

- 1 to 512 characters: `a-z`, `0-9`, `_`, `-`. Typed spaces become `-` and capitals become small letters.
- `create` and `api` are reserved.
- A name in use is found while typing. Expired and deleted links do not count as in use.
- Invalid, reserved and in-use messages show while typing. The empty message shows on Create.

**Expiry**

- Default: 24h. 7d is 168 hours. Custom starts at 36 hours.
- Custom hours must be above 0 and below 1,000,000. Decimals are accepted, and a comma becomes a dot.

**Replacing a link**

- Create never replaces without consent: the first press only points to "Replace it".
- "Replace it" changes the button to Replace. If the old link expires, its time left becomes the first choice and is selected. If it never expires, "never" is selected.
- Any change to the name cancels the consent.
- "Keep the old one" ignores presses for 500ms, so a double press does not undo the consent.

**Edit**

- Name, link and expiry can all change. A name used by another link is refused; there is no replace here.
- The current time left is the first choice and is selected. A link that never expires has "never" selected.
- The link error shows on Save, or at once when the field is empty. Name errors show while typing.

## Behaviour

- Create, edit and delete change the list at once. A failure puts the old state back and shows its message.
- After Create the form empties and the new link goes to the top with the copy bar below it. The bar closes after copying.
- A second Create within 1.5 seconds on an empty form is ignored.
- Copy copies `https://guilatrova.com/l/NAME`.
- Delete waits 5 seconds for Undo.
- Paste reads the clipboard. If the browser refuses, the paste hint takes the button's place for 6 seconds.
- Newest links come first. A replaced link moves to the top; an edited one stays in place.
- Search shows when there are more than 8 links. It looks in the name and the full destination, 150ms after typing stops. Creating a link clears it.
- Time left rounds up: minutes under 60, hours up to 48, then days. A link that never expires shows no time.
- Expired links leave the list. The prototype checks every 15 seconds, and never removes a link being edited.
- The row icon depends on the destination: video, slides, form, document, code, photo, or the plain link icon. The rules are in `kindOf` in the prototype.
- First load: 4 rows of boxes, the same height as real rows. The form already works. There is no design for a first load that fails.
- The missing page shows two separated rings and the heading. It has no form, list, link or button, and the menu does not open there.

## Keyboard and focus

**Page**

- Keyboard focus on buttons: 1.5px accent outline, 3px away. Fields turn their edge accent.
- Enter in the link field goes to the name when the link is valid and the name is empty. Otherwise Enter creates.
- Pasting a valid link anywhere outside another field fills the link field and moves to the name.
- Arrow keys move between expiry choices and wrap. "custom" focuses the hours field and selects its value.
- Create with a problem focuses the field to fix, or "Replace it".
- After Create, focus goes to the copy bar, which scrolls into view. After copying, it goes to the row's Copy button.
- Edit focuses the link field. Enter saves, Escape cancels, and focus returns to Copy.
- Delete focuses Undo. Undo focuses Copy. If the line closes while focused, focus goes to the list.

**Ctrl+K or Cmd+K menu**

| Key | Action |
| --- | --- |
| Ctrl+K / Cmd+K | Open or close |
| Arrow up / down | Move, and wrap at the ends |
| Enter | Copy the selected link, or run the selected action |
| Shift+Enter | Edit the selected link |
| Ctrl+D / Cmd+D | Delete the selected link, with the usual Undo |
| Ctrl+Enter / Cmd+Enter | New link |
| Escape, or a press outside | Close |
| Tab | Stays inside the menu |

- Typing finds links by name or full destination. "New link" is first when nothing is typed.
- Typing the whole word copy, edit or delete lists that action for each link, before the links that match. Part of a name or destination can follow: `delete talk`. Part of the word lists no actions, so `del` and Enter cannot delete a link.
- The actions below the list show only when a link is selected. They are hidden for "New link" and for items such as "Delete talk" and "Edit talk".
- With touch, tapping a link selects it and the actions below the list act on it. Items such as "Delete talk" and "New link" run on tap.
- Copy shows "Copied" for 700ms, then the menu closes.
- "New link" focuses the link field. Edit opens the edit form in the list. Delete shows Undo in the list.
- The page behind is inert. Closing returns focus to where it was.
- The approved design has no visible button for the menu. On a phone it needs a connected keyboard, or the demo control.

## Reaching each state in the prototype

The Demo button at the bottom right opens the controls. Screenshots are in `shots/`, each as `-desktop-1440.png` and `-phone-390.png`.

| State | Steps | Screenshot |
| --- | --- | --- |
| Default list | Open the file | `01-default-list` |
| Form ready | Paste a valid link and type a free name | `02-form-ready` |
| Just created | Form ready, then Create | `03-created-copy` |
| Name in use | Valid link and the name `talk` | `04-name-in-use` |
| Replacing | Name in use, then "Replace it" | none |
| Invalid link | Type `not a link`, then leave the field | `05-invalid-link` |
| Edit open | Edit on a row (phone: More, then Edit) | `06-edit-open` |
| Deleted with Undo | Delete on a row (phone: More, then Delete) | `07-deleted-undo` |
| Failed save | Demo, "Failed save", then create, edit or delete | `08-failed-save` |
| Empty list | Demo, "Empty" | `09-empty-list` |
| 40 links with search | Demo, "40 links" | `10-forty-links` |
| Search results | 40 links, then search `slides` | `10b-search-results` |
| First load | Demo, "First load", or `#loading` (2.6 seconds) | `11-first-load-skeleton` |
| Slow connection | Demo, "Slow connection" (saves take 2.6 seconds) | none |
| Menu | Ctrl+K, or Demo, "Ctrl+K", or `#menu` | `12-ctrl-k-menu` |
| Action in the menu | 40 links, menu, then `delete tal` | `12b-ctrl-k-action` |
| Nothing found in the menu | Menu, then `zzz` | `12c-ctrl-k-nothing` |
| Missing or expired link | Demo, "Missing link", or `#missing` | `13-missing-link` |

The menu screenshots use the 40 links list. The Demo button is hidden in all screenshots.

## Favicon

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="#141714" d="M0 0h16v16H0z"/><g transform="translate(1 1)"><path fill="#c5ed95" d="M1 0h1v1h-1zM2 0h1v1h-1zM3 0h1v1h-1zM4 0h1v1h-1zM5 0h1v1h-1zM6 0h1v1h-1zM7 0h1v1h-1zM8 0h1v1h-1zM0 1h1v1h-1zM1 1h1v1h-1zM2 1h1v1h-1zM3 1h1v1h-1zM4 1h1v1h-1zM5 1h1v1h-1zM6 1h1v1h-1zM7 1h1v1h-1zM8 1h1v1h-1zM9 1h1v1h-1zM0 2h1v1h-1zM1 2h1v1h-1zM8 2h1v1h-1zM9 2h1v1h-1zM0 3h1v1h-1zM1 3h1v1h-1zM8 3h1v1h-1zM9 3h1v1h-1zM0 4h1v1h-1zM1 4h1v1h-1zM8 4h1v1h-1zM9 4h1v1h-1zM0 5h1v1h-1zM1 5h1v1h-1zM0 6h1v1h-1zM1 6h1v1h-1zM0 7h1v1h-1zM1 7h1v1h-1zM2 7h1v1h-1zM3 7h1v1h-1zM4 7h1v1h-1zM5 7h1v1h-1zM6 7h1v1h-1zM7 7h1v1h-1zM8 7h1v1h-1zM9 7h1v1h-1zM1 8h1v1h-1zM2 8h1v1h-1zM3 8h1v1h-1zM4 8h1v1h-1zM5 8h1v1h-1zM6 8h1v1h-1zM7 8h1v1h-1zM8 8h1v1h-1z"/><path fill="#eeeee5" d="M5 5h1v1h-1zM6 5h1v1h-1zM7 5h1v1h-1zM8 5h1v1h-1zM9 5h1v1h-1zM10 5h1v1h-1zM11 5h1v1h-1zM12 5h1v1h-1zM4 6h1v1h-1zM5 6h1v1h-1zM6 6h1v1h-1zM7 6h1v1h-1zM8 6h1v1h-1zM9 6h1v1h-1zM10 6h1v1h-1zM11 6h1v1h-1zM12 6h1v1h-1zM13 6h1v1h-1zM12 7h1v1h-1zM13 7h1v1h-1zM12 8h1v1h-1zM13 8h1v1h-1zM4 9h1v1h-1zM5 9h1v1h-1zM12 9h1v1h-1zM13 9h1v1h-1zM4 10h1v1h-1zM5 10h1v1h-1zM12 10h1v1h-1zM13 10h1v1h-1zM4 11h1v1h-1zM5 11h1v1h-1zM12 11h1v1h-1zM13 11h1v1h-1zM4 12h1v1h-1zM5 12h1v1h-1zM6 12h1v1h-1zM7 12h1v1h-1zM8 12h1v1h-1zM9 12h1v1h-1zM10 12h1v1h-1zM11 12h1v1h-1zM12 12h1v1h-1zM13 12h1v1h-1zM5 13h1v1h-1zM6 13h1v1h-1zM7 13h1v1h-1zM8 13h1v1h-1zM9 13h1v1h-1zM10 13h1v1h-1zM11 13h1v1h-1zM12 13h1v1h-1z"/></g></svg>
```
