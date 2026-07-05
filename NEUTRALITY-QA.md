# Neutrality QA — stage 6 audit (spec §7 / §13.6)

Audit of all user-facing interface copy against the political-neutrality
requirement. Date: 2026-07-05. Scope: package names/summaries/device lists,
parameter labels and descriptions, indicator labels/descriptions, dashboard,
drill-down, compare view, methodology panel, header, toggles, map notes.

## Checklist and findings

**1. No evaluative adjectives or good/bad framing in copy.**
- FIXED: package summary "…for density without sprawl" → "…that concentrates
  additional density within the existing fabric" ("sprawl" is pejorative).
- FIXED: device "Parking price reduction, supply restored" → "supply increased"
  ("restored" implied returning to a rightful state).
- FIXED: parameter description "parking price and supply reduction" →
  bidirectional wording (the parameter itself allows both directions).
- PASS: indicator descriptions avoid direction words; air-quality description
  explicitly states the tool does not colour values as better or worse.

**2. Package names read as positions, not judgments.**
- "Regression" (spec working title) was renamed to "Rollback" before build —
  factual description of the action, no evaluative overtone.
- FIXED: Rollback summary "…a position actually present in Parisian opposition
  politics" → "…a position present in current Parisian political debate"
  ("opposition" subtly marked the position as marginal).
- PASS: "Paris sans voiture" and "Status quo" are the labels used in the
  actual public debate (§3 grounds packages in live debates by design).

**3. The descriptive inequality layer stays factually honest.**
- FIXED: static "gaining / losing" labels replaced by sign-aware wording.
  Under a scenario where every arrondissement's composite moves upward, the
  bottom three are now labelled "gaining least", not "losing" (and mirrored
  for downward scenarios; zero case reads "no differentiated local effects").
- PASS: modal shares are excluded from the composite — ranking modal shift
  would encode the contested judgment itself (documented in the methodology
  panel and in `indicators.ts`).

**4. Default states do not pre-load a reform or rollback position.**
- PASS: default package on load is Status quo; no indicator layer is
  pre-selected on the map; axonometric mode is off; compare mode defaults to
  current configuration vs. Status quo.

**5. No evaluative colour coding (§8 supporting §7).**
- PASS: no red/green pairs anywhere in `theme/tokens.ts`; indicators use
  monochrome intensity within one neutral hue each; the accent (vert Wallace)
  marks selection state only. Verified by reading every colour literal in the
  codebase — colours exist only in `tokens.ts`.

**6. Uncertainty is not asymmetrically framed.**
- PASS: every projected value renders as a range via a shared formatter;
  confidence badges show the weakest tier feeding each card; heuristic
  coefficients carry confounder notes visible in the methodology panel.

## Residual judgment calls (documented, not hidden)

- The composite gaining/losing layer requires a welfare direction for physical
  exposures (cleaner air = gain). This is a deliberate, documented exception
  to direction-free presentation, prescribed by §5's descriptive layer and
  bounded to health/exposure indicators only.
- Package labels come from the live debate; using the debate's own names
  ("Paris sans voiture") imports their rhetorical colour. Alternative neutral
  paraphrases would misidentify the positions being simulated — grounding in
  actual debate positions is a §3 requirement and takes precedence.
