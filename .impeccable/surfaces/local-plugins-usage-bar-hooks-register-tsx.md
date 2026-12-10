---
version: 1
slug: "local-plugins-usage-bar-hooks-register-tsx"
primary_target: "local-plugins/usage-bar/hooks/register.tsx"
related_targets: []
---

# usage-bar AbovePrompt band

Scope: the band above the prompt (AbovePrompt), desktop surface first, terminal second. Mode: Operate.
Audience/job: one developer glancing between prompts to decide keep going, compact, or wait.
Data: context %, 5h %, week %, reset countdowns. Nothing more.
Constraints: one row normally; a second row only while a gauge is at or past 85%.

## Direction contract

FORM: LED Meter Ladder (mixing-desk VU meters). seed:c31d5364e300508b, kind pick.
THESIS: Usage read like a channel meter: segment position carries the zone, so a glance at how far the light climbs is the reading. Refuses the thin blue progress bar every dashboard ships.
OWN-WORLD: Twelve discrete segments per gauge, each coloured by its zone (green to 60%, amber to 85%, red past it) whether lit or not; unlit segments are the same hue at low alpha, like an unpowered LED. Percent in tabular semibold; labels and resets in the theme's subtle text.
STORY: Context, 5h, Week left to right, each label, ladder, percent, reset. Calm when low.
FIRST VIEWPORT: One centred row of three ladders above the prompt box, 12px tall segments matching the text line.
SIGNATURE: The zone colour is printed into the ladder, so the empty part already shows where red begins; when a gauge crosses 85% a second row names that window and when it resets.
RISK: Close to the old bar; the zone-tinted unlit segments and the warning row are what separate it.
