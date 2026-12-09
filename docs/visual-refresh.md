# Fàsia Verse · Visual refresh

## Scope

Refresh of the portal in `index.html`, with a separate presentation layer in `assets/ui/verse-refresh/`. No files in `games/` or database calls, schemas, account logic or currency/reward rules changed. All existing inline application scripts are identical to the base revision. Entry form IDs and teacher-dialog handlers are preserved.

The repository itself is Fàsia Verse despite its KahootFasia name. The existing night blue, violet, gold, crystal and character artwork informed this design.

## Design

- Welcome page uses normal document flow: labelled name entry, live error feedback, clear teacher entry, artwork in a separate frame, readable heading and three short feature summaries.
- New SVG assets: crystal emblem, constellation background, classroom portal and four subject illustrations (science, history, market, teacher tools). Three small feature symbols are generated as inline SVG by the presentation module.
- Existing character and game artwork is reused; seasonal welcome artwork follows the existing `data-fv-theme` calendar. Christmas snow is suppressed over the new welcome/library reading areas, and trim stays clear of the form.
- Game library uses consistent covers, descriptive titles, a featured classroom-code card, consistent navigation arrows and a clear upcoming placeholder.
- Teacher, session, waiting, code-entry, question and result screens share restrained dark surfaces, violet actions, legible secondary copy and consistent borders. Four answer colours, true/false states, correct/wrong states and question visuals remain distinct.
- Inputs have labels; topic/session divs support Enter and Space without replacing existing click handlers. Touch targets and focus outlines are visible. Reduced-motion preferences disable decorative transitions.

## Files

`verse.css` loads last because the historical single HTML contains many inline style patches. It scopes quiz overrides to explicit screen IDs and never targets embedded game documents. `verse.js` is presentation-only; it does not replace navigation or authentication. Remove its link/script and restore the old home section to revert the refresh.

## Verification

Playwright + Chromium, backend requests mocked to prevent live writes:

- Teacher modal open/cancel, existing teacher-entry flow and keyboard navigation into science sessions.
- 12 portal/quiz screens checked for horizontal overflow at 320, 375, 768 and 1440 px.
- Mobile touch emulation and reduced-motion behavior.
- Question answer rendering and screenshot inspection of welcome, library, teacher and mobile layouts.
- No page JavaScript errors observed. Original inline scripts byte-for-byte unchanged.

Live multiplayer synchronization, purchases and student login with real profiles were not exercised against production. Physical iOS/Android and assistive-technology testing remain pending. No claim is made that visual changes fix pre-existing backend or game issues.

Reproduce the checks with `node scripts/check-visual.cjs` where Playwright and `/usr/bin/chromium` are installed. Screenshots are written to `/tmp/verse-*.png`. The local test server uses port 3040.
