# BLUEPRINT — Volumetric Flow Calculator

Language-agnostic architecture specification. Physical files, tool choices, and
command lines live in `CODEBASE.md`.

## 1. System goal

One page that converts between three coupled fused-filament-fabrication
quantities: volumetric flow, print speed, and filament feed rate. The operator
enters geometry and speed values and reads the missing value immediately.

Deterministic. Offline after page load. No accounts, no server logic.

## 2. Users and platform

| Item                  | Decision                                                                       |
| --------------------- | ------------------------------------------------------------------------------ |
| Primary user          | Operator tuning slicer speed and flow values                                   |
| Devices               | Phone browsers and desktop browsers                                            |
| Delivery              | Static documents served over HTTP; published to GitHub Pages on push to `main` |
| Runtime network calls | None                                                                           |
| Viewport widths       | 320 px and wider; two-column layout from 720 px                                |
| Vision requirement    | Light theme only, high contrast, large numerals                                |

## 3. Scope

In scope:

1. Six print parameters: nozzle diameter, extrusion width, layer height, print
   speed, target volumetric flow, filament diameter.
2. Two solve modes: solve volumetric flow, or solve print speed.
3. Two live readouts: the solved value and the filament feed rate.
4. Mode-dependent formula reference.
5. Field-level validation with plain-language messages.
6. Full keyboard operation and screen-reader announcements.
7. A footer credit: the author name, a link to the author's homepage, and a
   link to the source repository.
8. A slicer vocabulary note in the header intro text, always visible:
   slicers often label volumetric flow "Max volumetric speed", so the page
   names it once in plain text.

Out of scope:

1. Material presets and flow-limit verdicts.
2. Units other than millimetres, seconds, cubic millimetres.
3. Any persistence: no browser storage, no cookies, no shareable links.
4. Print time, cost, temperature, pressure-advance, or multi-extruder values.
5. Translation, installable-app behaviour, theming controls, dark mode.

## 4. Domain model

### 4.1 Parameters

| Parameter              | Unit  | Default                                       | Rule                                            | Source                                                     |
| ---------------------- | ----- | --------------------------------------------- | ----------------------------------------------- | ---------------------------------------------------------- |
| Nozzle diameter        | mm    | 0.40                                          | One of 0.20, 0.25, 0.30, 0.40, 0.50, 0.60, 0.80 | User choice                                                |
| Extrusion width        | mm    | 1.10 × nozzle diameter, rounded to 2 decimals | Must be greater than 0                          | User entry, replaced on nozzle change                      |
| Layer height           | mm    | 0.20                                          | Must be greater than 0                          | User entry                                                 |
| Print speed            | mm/s  | 50                                            | Must be greater than 0                          | User entry in flow mode, solved value stored in speed mode |
| Target volumetric flow | mm³/s | 10.00                                         | Must be greater than 0                          | Solved value stored in flow mode, user entry in speed mode |
| Filament diameter      | mm    | 1.75                                          | Must be greater than 0                          | User entry                                                 |

Rounding half up applies to displayed values and to the derived extrusion
width. Display precision: volumetric flow 2 decimals, print speed 1 decimal,
feed rate 2 decimals. Internal values keep full precision, so rounding never
feeds back into a calculation.

### 4.2 Relations

| Name                        | Relation                                            |
| --------------------------- | --------------------------------------------------- |
| Volumetric flow             | flow = layer height × extrusion width × print speed |
| Print speed                 | speed = flow ÷ (layer height × extrusion width)     |
| Filament cross-section area | area = π × (filament diameter ÷ 2)²                 |
| Filament feed rate          | feed rate = flow ÷ area                             |

The mode selects which relation produces the primary readout. The feed rate
always uses the active flow value: the computed flow in flow mode, the entered
target flow in speed mode.

Flow-pair sync keeps mode flips seamless. After every recomputation without
validation errors, the store writes the primary value into the editable field
of the other mode: the solved flow becomes the stored target flow, the solved
speed becomes the stored print speed. The stored value keeps full precision;
only the two inputs and the readouts round for display, so flipping modes
back and forth never drifts numbers.

## 5. State model

### 5.1 State record

One state record holds: mode, the six parameter values, and a validation result
per field. The store is the single owner of this record. All changes pass
through it.

### 5.2 Modes

| Mode  | Primary readout | Unit  | Editable flow-related field |
| ----- | --------------- | ----- | --------------------------- |
| Flow  | Volumetric flow | mm³/s | Print speed                 |
| Speed | Print speed     | mm/s  | Target volumetric flow      |

Both modes keep all six values in the state record. The flow-related field
that a mode does not use is hidden, not disabled: the active mode shows one
editable field for that pair, so switching modes never discards numbers and
shows no dead controls. Because of the flow-pair sync (section 4.2), the two
fields always agree with each other, and flipping modes is seamless.

### 5.3 Transitions

| Event                  | Effect                                                                                                                  |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Open page              | Load defaults, derive extrusion width, compute, sync the flow pair, render                                              |
| Change nozzle diameter | Store chosen value, derive extrusion width from it, recompute, sync the flow pair                                       |
| Edit a field           | Parse and validate that field only, store it, recompute, sync the flow pair                                             |
| Switch mode            | Store the new mode, swap primary readout, reference text, and visible flow-related field, recompute, sync the flow pair |
| Invalid edit           | Keep the previous valid value, mark the field, show its message, recompute from valid values, no sync                   |

Every transition except an invalid edit ends with the flow-pair sync of
section 4.2.

Invariants:

1. Exactly one mode is active.
2. Editing a field changes that field and, through the flow-pair sync of
   section 4.2, the stored value of its flow-pair sibling. Nothing else is
   ever written back from a readout.
3. Extrusion width is the only derived input, and only a nozzle change
   overwrites it. A manual width survives mode switches and recomputation.
4. A recomputation cannot fail: it consumes only validated values.
5. Displayed text is derived from state, never the source of truth.

### 5.4 Processing cycle

`idle → user event → validate → valid? → compute → render → idle`

`validate → invalid → render error on that field → idle`

## 6. Component hierarchy

| Component          | Responsibility                                                                   | Layer          |
| ------------------ | -------------------------------------------------------------------------------- | -------------- |
| Application shell  | Page layout, header, footer, panel order, design tokens                          | Presentation   |
| Mode selector      | Two-state single choice with radio semantics                                     | Presentation   |
| Parameter controls | Six labelled inputs with unit text and error slots                               | Presentation   |
| Result display     | Primary readout and feed rate, live region                                       | Presentation   |
| Formula reference  | Mode-dependent plain-text formulas                                               | Presentation   |
| Binder             | Translate control events into store events, store snapshots into control updates | Input/output   |
| State store        | Own the state record, validate, notify                                           | Business logic |
| Calculation engine | Relations in section 4.2 and rounding rules                                      | Business logic |

Dependency rules:

1. The engine knows neither the store nor the page.
2. The store knows neither the page nor the engine's presentation wording.
3. The shell and controls hold no formulas.
4. Only the binder touches document controls and the store at the same time.

## 7. Contracts

### 7.1 Field definition (fixed catalogue, one entry per parameter)

| Slot       | Meaning                                                                                                         |
| ---------- | --------------------------------------------------------------------------------------------------------------- |
| identifier | Stable key used by events, errors, and readouts                                                                 |
| label text | Visible label, always present                                                                                   |
| unit text  | Unit shown next to the label                                                                                    |
| input kind | Choice or decimal                                                                                               |
| default    | Default value in canonical unit                                                                                 |
| minimum    | Smallest accepted value, exclusive for positivity checks                                                        |
| step       | Increment used by keyboard and spin controls                                                                    |
| mode roles | Input or hidden per mode. A hidden field leaves the view and the tab order; its value stays in the state record |

### 7.2 Calculation request

| Slot                   | Type                         | Rule     |
| ---------------------- | ---------------------------- | -------- |
| mode                   | Enumeration: flow or speed   | Required |
| nozzle diameter        | Decimal, from the choice set | Required |
| extrusion width        | Decimal greater than 0       | Required |
| layer height           | Decimal greater than 0       | Required |
| print speed            | Decimal greater than 0       | Required |
| target volumetric flow | Decimal greater than 0       | Required |
| filament diameter      | Decimal greater than 0       | Required |

### 7.3 Calculation result

| Slot          | Type                               | Rule                                    |
| ------------- | ---------------------------------- | --------------------------------------- |
| primary value | Decimal or absent                  | Absent when required inputs are invalid |
| primary unit  | Text                               | mm³/s in flow mode, mm/s in speed mode  |
| feed rate     | Decimal or absent                  | Absent when flow or area is unavailable |
| errors        | List of field errors, may be empty | One entry per invalid field             |

### 7.4 Field error

| Slot             | Type                                           | Rule                            |
| ---------------- | ---------------------------------------------- | ------------------------------- |
| field identifier | Text                                           | Must match a field definition   |
| code             | Enumeration: empty, not a number, not positive | One code per error              |
| message          | Text                                           | Names the field, states the fix |

### 7.5 Entry points

1. Page load: bootstrap defaults, render once.
2. Control events: choice change, value edit, mode change.

There are no other entry points. No external messages, no URL parameters, no
embeds.

## 8. Error boundaries

1. Accepted input grammar: digits with at most one decimal point, optional
   leading zeros. Signs, exponents, thousands separators, and blank text are
   rejected.
2. Blank or unparseable field: error `empty` or `not a number`. Message names
   the field and asks for a decimal number.
3. Zero or negative value: error `not positive`. Message names the field and
   asks for a value greater than zero.
4. On any error, the primary readout and feed rate show an em dash instead of a
   number. The rest of the page keeps working.
5. Division by zero is unreachable because layer height, extrusion width, and
   filament diameter must all be greater than zero.
6. The invalid edit is discarded; the last valid value stays in the state record
   and the control keeps the operator's text so it can be corrected.

## 9. Persistence and privacy

No state survives a reload. No browser storage of any kind, no cookies, no
analytics, no network requests. Defaults are the only initial state.

## 10. Accessibility requirements

1. Every control has a persistent visible label connected to it.
2. Mode selector behaves as a radio group: tab reaches it once, arrow keys
   change the selection, the selected state is announced.
3. Tab order: mode selector, nozzle diameter, extrusion width, layer height,
   active flow-related field, filament diameter, readouts, then the footer
   links.
4. Every control and interactive element shows a visible focus indicator with a
   contrast ratio of at least 3:1 against its neighbour. Focus is never removed.
5. The primary readout is announced in a polite live region, throttled to one
   announcement per half-second pause in editing.
6. Touch targets are at least 44 × 44 px. Base text is at least 18 px. The
   primary value is at least 40 px.
7. Body text contrast is at least 7:1. Colour never carries meaning on its own:
   errors also change text and an icon.
8. Layout must not clip at 200 percent text scaling and must not scroll
   horizontally at 320 px width.
9. Readouts remain reachable by assistive technology as text, not images.
10. Decorative icons and panel watermarks are invisible to assistive
    technology and carry no meaning. Removing every one of them leaves the page
    complete and readable.

## 11. Visual design

Light theme only. Warm neutral tokens on a white page. Token values are the
single source of truth and are grouped in one place.

| Token role      | Value   | Use                                                                  |
| --------------- | ------- | -------------------------------------------------------------------- |
| Page background | #FFFFFF | Whole page, input wells                                              |
| Panel surface   | #FCF8F3 | Cards, reference block                                               |
| Border          | #E9E1D6 | Card and field outlines                                              |
| Strong border   | #D3C7B8 | Hover outline on a control (3.1:1 against the panel surface)         |
| Primary text    | #111111 | Labels, secondary result values                                      |
| Secondary text  | #57504A | Units, hints, reference text (7.9:1 on white)                        |
| Accent          | #A9431A | Selected mode, primary value, decorative drawings (5.7:1 on surface) |
| Accent wash     | #F8ECE4 | Selected mode background                                             |
| Error text      | #A01B11 | Error messages (7.9:1 on white, 7.1:1 on the error wash)             |
| Error wash      | #FDF0EE | Background of an invalid input                                       |
| Panel highlight | #FFFDFB | 1 px inner top highlight on cards                                    |
| Focus ring      | #111111 | 2 px outline with 2 px offset                                        |

Rules:

1. System font stack. No font files, no stylesheets from other origins, no
   scripts from other origins. The page icon is the same inline drawing as the
   header gauge, inverted onto an accent tile, carried as an SVG data URI inside
   the document head: no extra file, no extra request. Bitmap touch icons are
   out of scope, so a browser that requires a PNG file shows its own fallback.
2. Digits in readouts use fixed-width figures so values do not shift while
   typing.
3. Icons are inline drawings, decorative only, hidden from assistive
   technology. An icon repeats nothing the adjacent text does not already say,
   so no information travels by icon alone. Every decorative icon uses the
   accent colour, 5.7:1 on the panel surface and above the 3:1 floor for
   graphics. The error icon is the one exception: it keeps the error colour so
   it matches its own message.
4. Cards use a 1 px border and no outer drop shadow, which keeps edges legible
   for low-vision readers. Depth comes from a 1 px inner top highlight on a
   card and inner shading inside an input well, never from a blurred outer
   shadow.
5. Each panel carries one oversized corner watermark: a decorative outline
   drawing of the subject of that panel, anchored bottom-right, cropped by the
   panel edge, and drawn at 14 percent alpha or less. Watermarks are inline
   drawings, so they add no files and no network requests. Text never depends
   on the surface under a watermark: measured against the darkest watermark
   pixel, body text keeps 7:1 and readouts keep 4.5:1.
6. The primary readout uses the accent colour. Only values of 40 px or larger
   may use it; the feed rate stays in primary text colour.
7. Motion is limited to colour changes of 150 ms or less on hover, focus, and
   selection. A reduced-motion preference removes all of it.
8. A forced-colours or high-contrast request removes watermarks, inner
   highlights, and inner shading, leaving text, borders, and focus rings.
9. Colour values may be tuned later without touching structure.

## 12. Responsive layout

1. Below 720 px: one column. Header, then a sticky primary strip that keeps the
   solved value and feed rate visible while the operator scrolls the controls,
   then controls, then the reference block.
2. From 720 px: two columns, content width capped at 900 px: controls on the
   left; on the right, results above the reference block, the two sharing the
   column height 3 to 2. The two right-hand boxes together stretch to the height
   of the controls box. The sticky strip is not used.
3. Fields stack with 16 px gaps, full column width, minimum height 48 px.
4. The layout reflows without horizontal scrolling at 320, 390, 768, and
   1440 px.
5. Input types and their virtual keyboards favour decimal entry on touch
   devices.
6. The results box names itself: a Results heading with its own icon sits at the
   top of the box from 720 px. Below that width the heading is removed to keep
   the sticky strip short, and the region keeps the same accessible name through
   its own label.
7. Every box uses one padding value on all four sides: 16 px below 720 px and
   24 px from there. Equal padding lines up the inner edges of the boxes, puts
   headings in the same row on the same line, and keeps every value clear of the
   corners.
8. In the wide results box the heading sits at the top and the two readouts stay
   together as one group, centred in the height below it and separated by a
   short rule that stops before the corner watermark. The solved value grows to
   at least 48 px.
9. The footer sits below the whole layout at every width: the author line
   first, then the two links — stacked below 720 px, one row from there. Each
   link is a block at least 44 px tall, so it clears the touch target floor.

## 13. Acceptance criteria

Defaults are nozzle 0.40 mm, width 0.44 mm, layer height 0.20 mm, print speed
50 mm/s, target flow 10.00 mm³/s, filament diameter 1.75 mm. The first
computation at page load syncs the target flow to the computed 4.40 mm³/s.

| #   | Situation                                  | Expected                                                                                                             |
| --- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| 1   | Open the page                              | Flow mode, primary 4.40 mm³/s, feed rate 1.83 mm/s                                                                   |
| 2   | Choose nozzle 0.60                         | Width becomes 0.66, primary 6.60 mm³/s, feed rate 2.74 mm/s                                                          |
| 3   | Switch to speed mode, defaults             | Primary 50.0 mm/s, feed rate 1.83 mm/s                                                                               |
| 4   | Flow mode → speed mode → flow mode         | Displayed print speed, target flow, and both readouts unchanged                                                      |
| 5   | Clear the extrusion width                  | Both readouts show an em dash, message names extrusion width                                                         |
| 6   | Set filament diameter to 0                 | Both readouts show an em dash, message names filament diameter                                                       |
| 7   | Any valid state                            | Feed rate equals active flow ÷ (π × (diameter ÷ 2)²) in both modes                                                   |
| 8   | Keyboard only                              | Every control is reachable and changeable, every readout readable, without a pointer                                 |
| 9   | 320 px width                               | No horizontal scrolling, sticky strip visible, all targets at least 44 px                                            |
| 10  | Flow mode, print speed 77, switch to speed | Target flow reads 6.78, primary stays 77.0 mm/s, feed rate 2.82 mm/s                                                 |
| 11  | Viewport 1024 px wide                      | Reference block sits under results in the right column; both right-hand boxes together match the controls box height |
| 12  | Read the bottom of the page                | Author name shown; links point to https://sanntid.org and https://github.com/aheimsbakk/volcalc                      |
| 13  | Read the page intro                        | The intro ends with: Note that slicers often call volumetric flow "Max volumetric speed".                            |
