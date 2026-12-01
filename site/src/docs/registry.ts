/**
 * The component docs: one entry per page, grouped for the sidebar. Each names the demos it shows
 * (files in ./demos, whose own source is shown under them) and the components whose API tables it
 * lists (read from api.json, generated from the package's types). Guides are prose pages.
 */

export type DocEntry = {
  id: string
  title: string
  category: string
  /** One sentence: what it is. */
  summary: string
  when?: string[]
  whenNot?: string[]
  demos?: { id: string; title: string; note?: string }[]
  /** Components whose props tables the page lists. */
  api?: string[]
  /** The rules of a Kition SDK standard the component implements (`KitCommon 1.0: CM-F7, CM-F8`). */
  implements?: string
  /** What the keyboard does when the component has the focus: the keys, then what they do. */
  keyboard?: [keys: string, action: string][]
  /** Prose sections for guides: a heading and paragraphs (inline `code` allowed). */
  sections?: { heading: string; body: string[]; code?: string }[]
}

export const CATEGORIES = ['Getting started', 'General', 'Forms', 'Data display', 'Navigation', 'Menus and overlays', 'Editor chrome', 'Workspace', 'Color', 'Media and time', 'Integration'] as const

export const DOCS: DocEntry[] = [
  // Getting started
  {
    id: 'overview',
    title: 'Overview',
    category: 'Getting started',
    summary: 'Kition Tessera is the design system for professional editors: design tokens, Tessera Icons, and the components kits are built from.',
    sections: [
      {
        heading: 'One package, three parts',
        body: [
          '`@kition/tessera` is the package to install. It has three parts, each at a subpath of its own:',
          '`@kition/tessera/tokens`: the Kit Harness Protocol theme tokens (`--kit-*`), component tokens, and skins (Paper, Graphite) as CSS variables, TypeScript, and Rust.',
          '`@kition/tessera/icons`: every icon as SVG path data on a 24 grid, as React components (`LayersIcon`), canvas drawing (`drawIcon`), SVG markup (`toSvg`), and the Rust crate `kition-tessera-icons` for engines.',
          '`@kition/tessera/ui`: the components on these pages. They draw only through the theme tokens, so a host restyles all of them by sending one theme.',
        ],
        code: "import '@kition/tessera/ui/styles.css'\nimport { Button, ColorPicker } from '@kition/tessera/ui'\nimport { LayersIcon } from '@kition/tessera/icons/react'",
      },
      {
        heading: 'Principles',
        body: [
          'Built for professional software: ribbons, docks, colour wheels, curves, timelines and meters sit beside buttons and fields.',
          'Styled only by tokens: no component hard-codes a colour, radius or shadow; skins and hosts change them all.',
          'One icon family: a 24 grid, a 1.5 stroke, round caps; tool icons carry accents in the skin colour.',
          'Accessible by default: labels, keyboard use, focus rings, and every skin held to WCAG AA contrast.',
        ],
      },
    ],
  },
  {
    id: 'installation',
    title: 'Installation',
    category: 'Getting started',
    summary: 'Add the package, import one stylesheet, and draw a first component; then apply a skin and give the components your strings.',
    sections: [
      {
        heading: 'Install',
        body: [
          'Install `@kition/tessera`: the components (`@kition/tessera/ui`), the icons (`@kition/tessera/icons`) and the tokens (`@kition/tessera/tokens`) in one package. There is no root import: take each part from its subpath.',
          'Components and the React icons need React 19 or later. The package contains compiled ES modules, TypeScript declarations, stylesheets, and public assets. Use it in a React app with a bundler such as Vite. A linked checkout uses TypeScript source for local development; pnpm pack selects built output for npm.',
        ],
        code: 'pnpm add @kition/tessera',
      },
      {
        heading: 'First component',
        body: ['Import the stylesheet once, at the root of the app; it carries the Paper skin’s token values, so components draw without any other setup. Class names start with `kui-`.'],
        code: "import '@kition/tessera/ui/styles.css'\nimport { Button, IconButton } from '@kition/tessera/ui'\nimport { LayersIcon } from '@kition/tessera/icons/react'\n\nexport function Toolbar() {\n  return (\n    <>\n      <IconButton icon={LayersIcon} label=\"Layers\" />\n      <Button variant=\"primary\">Save</Button>\n    </>\n  )\n}",
      },
      {
        heading: 'Apply a skin',
        body: [
          'A skin is a colour scheme and one value per theme token. Set the tokens on the document root (or on any element, to skin only what is inside it) and mark the colour scheme. A kit does not do this itself: its host sends the theme (see Theming and skins).',
        ],
        code: "import { SKINS } from '@kition/tessera/tokens'\n\nconst theme = SKINS.graphite\nconst root = document.documentElement\nfor (const [name, value] of Object.entries(theme.tokens)) root.style.setProperty(name, value)\nroot.dataset.colorScheme = theme.colorScheme",
      },
      {
        heading: 'Strings',
        body: ['Without a provider, components speak English. Wrap the app in `StringsProvider` for another language (`zh-CN` is included) or your own wording; see Strings and elements.'],
        code: "import { StringsProvider, TESSERA_CATALOGS, createStrings } from '@kition/tessera/ui'\n\n<StringsProvider strings={createStrings(TESSERA_CATALOGS, 'zh-CN')}>\n  <App />\n</StringsProvider>",
      },
      {
        heading: 'Rules for code that uses Tessera',
        body: [
          'Take colours, radii, fonts and shadows from the tokens (`var(--kit-primary)`), never as literals, so every skin applies.',
          'Use the Tessera component when there is one (Button, IconButton, Modal, Popover, Select, NumberField) instead of styling a raw element.',
          'Give every icon-only control a label; take icons from Tessera Icons so strokes match.',
        ],
      },
    ],
  },
  {
    id: 'ai',
    title: 'Building with an AI assistant',
    category: 'Getting started',
    summary: 'Give a coding assistant Tessera’s docs as Markdown, and it writes an editor’s interface with the right components, props and tokens.',
    sections: [
      {
        heading: 'What to give it',
        body: [
          'Every guide and component page is also a Markdown file with the same content: what the component is, when to use it and when not to, each example as a complete file, and its props with their types and values.',
          'An assistant that reads the web: point it at `https://tessera.kition.ai/llms.txt` (an index, one line per page, each linking to its Markdown) or at `https://tessera.kition.ai/llms-full.txt` (the whole reference in one file).',
          'An assistant that works in your repository: check out kition-tessera next to your project and let it read `docs/README.md`, then `docs/components/<name>.md` for the component it needs, `docs/icons.md` to find an icon by what it means, and `docs/tokens.md` for the tokens.',
          'On this site, every page has a Copy for AI button: the page as Markdown, or a prompt that points at it.',
        ],
      },
      {
        heading: 'A prompt that works',
        body: ['Name the components you expect, point at the docs, and state the three rules. Assistants follow rules that are written down.'],
        code: "Build the layers panel of a photo editor with Kition Tessera.\n\nRead first: https://tessera.kition.ai/llms-full.txt\nUse Panel, PanelFooter, EyeButton, Thumbnail, IconButton and NumberField from @kition/tessera/ui,\nand icons from @kition/tessera/icons/react.\n\nRules:\n- Use a Tessera component where there is one; do not style a raw <button> or <input>.\n- Take every colour, radius, font and shadow from the --kit-* tokens, never as a literal.\n- Give every icon-only control a label.",
      },
      {
        heading: 'Check what it wrote',
        body: [
          'Colours: search the result for `#` and `rgb(`. A literal colour in interface code means the skin will not apply there; it should be `var(--kit-surface)`, `var(--kit-text-muted)`, `var(--kit-primary)` and the like.',
          'Components: a raw `<button className=…>` with its own styles is a Button, an IconButton or a RibbonButton that was missed.',
          'Icons: imports come from `@kition/tessera/icons/react`, named as on the Icons page (`layer-add` is `LayerAddIcon`). An icon the assistant made up will not compile; search the Icons page by meaning for the real one.',
          'Skins: open the result in the Paper and the Graphite skin. Anything that stays light in Graphite is a hard-coded value.',
        ],
      },
    ],
  },
  {
    id: 'theming',
    title: 'Theming and skins',
    category: 'Getting started',
    summary: 'A host sends one theme over the Kit Harness Protocol; every kit, and every Tessera component in it, follows.',
    sections: [
      {
        heading: 'The theme',
        body: [
          'Hosts send `theme` in `ui/initialize` and `ui/theme`: a colour scheme and the 15 `--kit-*` theme tokens, applied to the document root; components read them through CSS variables. An app that is not a kit sets the same variables in its own stylesheet.',
          '`@kition/tessera/tokens` gives every skin’s theme ready to send (`SKINS.paper`, `SKINS.graphite`), and its tests hold each skin to WCAG AA.',
        ],
        code: "import { skinTheme } from '@kition/tessera/tokens'\n\nkit.notify('ui/theme', { theme: skinTheme('graphite') })",
      },
    ],
  },
  {
    id: 'control-sizes',
    title: 'Control sizes',
    category: 'Getting started',
    summary: 'One height scale for buttons, icon buttons, fields, selects, check boxes and radios, so the controls of a panel, a ribbon row or a node line up.',
    sections: [
      {
        heading: 'The scale',
        body: [
          '`ControlSize` is `lg` 40px (forms, calls to action), `md` 36px (settings panels, dialogs), `sm` 32px (toolbars; the fields’ default), `xs` 28px (dense panels, level with `Choice` and a `NumberField`), `2xs` 24px (a ribbon row, `--kui-ribbon-row`) and `3xs` 18px (controls inside a node editor’s 24px rows).',
          'The heights are tokens (`--kui-control-lg` to `--kui-control-3xs`), so a kit’s own control can sit level with Tessera’s. Each size also sets the text (`--kui-font-size-*`: 14px at `md` and `lg`, 13px at `sm` and `xs`, 12px at `2xs`, 11px at `3xs`), the icon (16px; 20px at `lg`, 18px at `md`, 12px at `3xs`), the padding, and at `3xs` a 4px radius (`--kui-radius-sm`).',
          '`Button`, `IconButton`, `TextInput`, `PasswordInput`, `Select`, `Textarea`, `Checkbox`, `Radio`, `RadioGroup`, `Combobox`, `ComboInput`, `NumberField`, `NumberInput`, `DateTimeInput` and `SwatchButton` take `size`. A control given no size keeps its default: a Button the editor chrome’s 30px, an IconButton and a NumberField 28px, a ComboInput `2xs`, a field `sm`.',
        ],
        code: '<TextInput size="xs" aria-label="Name" />\n<Select size="2xs" width={132} aria-label="Font">…</Select>\n<Checkbox size="3xs" aria-label="Use Alpha" checked={on} onChange={setOn} />',
      },
      {
        heading: 'In a row',
        body: [
          '`TextInput` and `Select` fill their container’s width. Give them `inline` to sit in a row with text and other controls, as wide as their content, or `width` (a number is px) to sit inline at that width: a font name in a ribbon, a zoom percentage in a menu.',
        ],
      },
      {
        heading: 'Type and radii',
        body: [
          'The type scale is `--kui-font-size-2xs` 10px, `xs` 11px, `sm` 12px, `md` 13px (the editor’s body text), `lg` 14px, `xl` 16px, `2xl` 18px, `3xl` 20px. The small radii are `--kui-radius-xs` 2px, `sm` 4px and `md` 6px; controls take the theme’s `--kit-radius-control` (8px in Paper), cards `--kit-radius-card`. Tessera’s own stylesheet draws with these tokens; they are Tessera’s, not Kit Harness Protocol theme tokens, so a host does not send them.',
        ],
      },
    ],
    demos: [{ id: 'control-sizes', title: 'The scale, lined up', note: 'A field, a select, a button, an icon button and a check box at each size from md down.' }],
  },
  {
    id: 'icons-guide',
    title: 'Icons',
    category: 'Getting started',
    summary: 'Tessera Icons: one family for interface and tool icons, in React, canvas, SVG, and Rust.',
    sections: [
      {
        heading: 'Use',
        body: ['Browse and copy every icon on the Icons page. Tool icons (`family: "tool"`) carry accent areas filled with `--kit-icon-accent`; pass `accent={false}` for plain line.'],
        code: "import { LayersIcon } from '@kition/tessera/icons/react'\nimport { Layers, drawIcon, toSvg } from '@kition/tessera/icons'\n\n<LayersIcon size={16} />\ndrawIcon(ctx, Layers, 8, 8, { size: 16, color: '#5645d4' })",
      },
      {
        heading: 'Style',
        body: ['24 grid with a 20 live area, 1.5 round strokes, radius 2 corners, half-unit coordinates, 2-unit gaps; one metaphor per action. The full rules are in docs/icon-style.md.'],
      },
    ],
  },

  // General
  { id: 'button', title: 'Button', category: 'General', summary: 'Starts an action. One primary button per view; the rest secondary or ghost.', when: ['The main action of a dialog or panel (primary).', 'Other actions beside it (secondary, ghost).', 'Destructive actions after a choice (danger).'], whenNot: ['Navigation to another page: use a link.', 'Toolbar commands: use IconButton or a ribbon button.'], demos: [{ id: 'button-variants', title: 'Variants', note: 'Secondary is outlined; subtle is a quiet filled button; a disabled filled button turns muted, not faint.' }, { id: 'button-sizes', title: 'Sizes', note: 'The control scale (Control sizes): lg, md, sm in medium weight; xs, 2xs, 3xs in the editor’s regular weight. Without a size the button keeps the 30px of editor chrome.' }, { id: 'button-pressed', title: 'Toggles', note: 'With `pressed` (or `aria-pressed`) a button is a toggle and draws pressed in the primary tint while on.' }, { id: 'button-states', title: 'Loading, icons, icon only', note: 'Icons inside a button draw at 16px; an icon-only button is square and needs an aria-label.' }, { id: 'button-link', title: 'Links drawn as buttons' }, { id: 'button-link-variant', title: 'A button drawn as a link', note: '`variant="link"`: primary text with no box, underlined on hover, for an action in a line of text or a panel (Show missing fonts). For navigation to another page, use ButtonLink.' }, { id: 'button-file', title: 'A button that opens the file picker', note: 'FileButton is a Button that opens a hidden file input (`accept`, `multiple`) and gives `onFiles` the files chosen; the same file can be chosen again, and `inputTestId` lets a test give it files. A kit that reads files through its host’s picker uses the host’s instead.' }], api: ['Button', 'ButtonLink', 'FileButton'] },
  { id: 'drop-zone', title: 'DropZone and file choosers', category: 'General', summary: 'An area that takes files dropped from the desktop, and a file picker opened from code.', when: ['An import dialog’s drop target, with a FileButton inside for those who would rather choose.', 'An Import action, a menu row or a shortcut that opens the file picker (`openFileChooser`).'], whenNot: ['A button that opens the picker: use FileButton (`dropFiles` also takes files dropped on it).', 'Files the host reads through its own picker: use the host’s.'], demos: [{ id: 'drop-zone', title: 'Drop, choose, or import from an action', note: 'DropZone is marked while files are over it (`data-drop-over`) and gives `onFiles` the files of the types `accept` names (`fileAccepted` checks one). `openFileChooser({ accept, multiple })` opens the picker from code and resolves with the files chosen (none when it was closed, where the browser says so); call it from a click or a key. FileButton’s `inputRef` reaches its hidden input, and `dropFiles` takes dropped files too.' }], api: ['DropZone', 'FileButton'] },
  { id: 'spinner', title: 'Spinner', category: 'General', summary: 'A spinning circle for work in progress.', when: ['Inside a button while its action runs (Button `loading`).', 'Next to a status that is still updating.'], whenNot: ['Long work with known progress: show the progress.'], demos: [{ id: 'spinner', title: 'Sizes and a label' }], api: ['Spinner'] },
  { id: 'icon-button', title: 'IconButton', category: 'General', summary: 'An icon-only button with an accessible label; `pressed` makes it a toggle, `size` sets its square box on the control scale.', when: ['Toolbars, tool rails, panel headers.'], whenNot: ['An action whose icon is not obvious: use a Button with a label.', 'The arrow of a split button or of a tab’s menu: use RibbonSplitArrow.'], demos: [{ id: 'icon-button', title: 'Toggles in a bar' }, { id: 'icon-button-sizes', title: 'Sizes', note: 'Without a size the box is 28px (as `xs`) with a 16px icon; `iconSize` sets the icon alone.' }, { id: 'icon-button-variants', title: 'Variants', note: '`variant="secondary"` draws a bordered box on the surface, beside secondary buttons; `subtle` a muted fill; `ghost` (the default) no box until hovered. A pressed toggle draws pressed whatever its variant.' }, { id: 'icon-button-dense', title: 'In a dense row, with a kit’s own tooltip', note: 'Below the control scale, `4xs` is a 16px box with a 12px icon and `5xs` a 14px box with a 10px icon (an eye or a lock in a layer row). `tooltip="none"` drops the native `title` for a kit that draws its own tooltips; `label` stays the accessible name.' }], api: ['IconButton'] },
  { id: 'badge', title: 'Badge', category: 'General', summary: 'A small count or status beside a label.', when: ['The number of records in a view.', 'A Beta or New mark.'], whenNot: ['An action: use a Button.'], demos: [{ id: 'badge', title: 'Count and status' }], api: ['Badge'] },
  { id: 'card', title: 'Card', category: 'General', summary: 'A product card: 12px radius, a hairline, a light shadow.', when: ['Grouping settings or a summary on a page.'], demos: [{ id: 'card', title: 'Header and content' }], api: ['Card', 'CardHeader', 'CardContent'] },
  { id: 'disclosure', title: 'Disclosure', category: 'General', summary: 'A section that opens and closes under its title.', when: ['Advanced settings most people do not need.', 'A panel of fields the person opens on demand (Adjust Last Operation).'], demos: [{ id: 'disclosure', title: 'Closed and open' }, { id: 'disclosure-attributes', title: 'Test ids and attributes', note: '`testId`, `role`, `aria-*` and `data-*` go on the wrapper; `triggerProps` gives the trigger a `title`, a test id and marks.' }, { id: 'disclosure-header', title: 'Actions in the header, a header that selects and drags', note: '`actions` go at the end of the header row and their presses do not toggle; `lead` goes before the title. With `toggleOn="chevron"` only the chevron opens and closes the section, so `headerProps` can make the row a selection target (`onClick`, `aria-selected`) and a drag handle (`draggable`, `onDragStart`).' }], api: ['Disclosure'] },

  // Forms
  { id: 'text-input', title: 'TextInput', category: 'Forms', summary: 'A single-line text field on the control scale: sm (toolbars, the default), md (panels), lg (forms), and xs, 2xs, 3xs for dense panels, ribbon rows and nodes.', demos: [{ id: 'text-input', title: 'Sizes and invalid' }, { id: 'text-input-inline', title: 'In a row', note: '`width` (or `inline`) puts the field in a line of text and controls instead of the container’s full width.' }, { id: 'text-input-commit', title: 'Commit and cancel', note: 'With `onCommit` the field is a property field: it keeps what is typed until Enter or a blur commits it (only when it changed), Escape puts the committed text back, and the focus selects the whole text. `onDone` follows Enter and Escape, so the editor can take the keyboard back. For renaming a row in place, use RenameField.' }, { id: 'text-input-property', title: 'Property fields', note: '`mode="property"` turns spell checking off (unless `spellCheck` is given); with `onCommit`, `blurOnDone` leaves the field after Enter and after Escape, before `onDone`. `onDone` comes after the field has committed or put the text back, so a blur in it commits nothing more.' }, { id: 'text-input-search', title: 'Search, rename, notes', note: '`clearable` draws a clear button while there is text (it keeps the keyboard in the field); `undoTyping="steps"` steps this visit’s typing back with Ctrl/Cmd+Z and forward with Ctrl/Cmd+Shift+Z, on `TextInput` and `Textarea`.' }], api: ['TextInput'] },
  { id: 'password-input', title: 'PasswordInput', category: 'Forms', summary: 'A password field with a show and hide button outside the tab order.', demos: [{ id: 'password-input', title: 'Show and hide' }], api: ['PasswordInput'] },
  { id: 'textarea', title: 'Textarea', category: 'Forms', summary: 'Multi-line text; with autoSize it grows with its text (useAutoSize does the same for a text area of your own).', demos: [{ id: 'textarea', title: 'Fixed and growing' }, { id: 'text-input-undo-box', title: 'A box whose typing goes to the document as it is typed', note: '`fallthroughWhen="untouched"`: Undo goes on to the editor only while nothing was typed in this visit; once typed, Undo steps back through the typing and stops at its start. `fallthroughKeepsTyping` keeps the visit’s typing across a fall-through.' }], api: ['Textarea'] },
  { id: 'select', title: 'Select', category: 'Forms', summary: 'A drop-down: a native select drawn as Tessera’s control, for the platform’s popup and accessibility.', whenNot: ['Two or three options always visible: use Segmented, Choice or RadioGroup.', 'Options with an icon, a colour dot or a description, a Mixed state for several values, or options a test clicks: use MenuSelect.'], demos: [{ id: 'select', title: 'Sizes' }, { id: 'select-inline', title: 'In a ribbon row', note: 'At `2xs` a select is as tall as the ribbon row, and `width` sets it inline at that width: what `select.kui-ribbon-field` drew as CSS alone.' }, { id: 'select-prefix', title: 'An icon before the value', note: '`prefix` puts an icon or a short mark inside the box before the value, as TextInput’s, inset for each size.' }], api: ['Select'] },
  { id: 'switch', title: 'Switch', category: 'Forms', summary: 'An on/off switch for a setting that applies at once.', when: ['A setting that takes effect without a Save.'], whenNot: ['A choice saved with a form: use Checkbox.'], demos: [{ id: 'switch', title: 'On, off, disabled' }], api: ['Switch'] },
  { id: 'field', title: 'Field', category: 'Forms', summary: 'A label, a control, and its hint or error, wired for screen readers.', when: ['Every form control with a visible label.'], demos: [{ id: 'field', title: 'Validation' }], api: ['Field'] },
  {
    id: 'number-field',
    title: 'NumberField',
    category: 'Forms',
    summary: 'A number with a label you drag to scrub, arrows to step, a box to type into (units and arithmetic through `parse`), and a unit.',
    when: ['Opacity, size, angle, duration, any number in a panel or a ribbon.', 'A property row whose name shows already: `grip` draws a narrow grip in place of the label; `icon` draws an icon; `lead={false}` draws none.', 'A property of several selected objects: `mixed` when their values differ, `value={null}` when there is none; with `onRelative` a mixed field still scrubs, steps and takes `+10`, applied to each object’s own value.', 'An inspector field bound to a variable: `addon` for the button that binds it, `bound` for the chip once it is.'],
    whenNot: ['A number in a form a person fills in once: use NumberInput.', 'A position in time: use TimecodeField.'],
    keyboard: [
      ['Up, Down', 'Step the value by `step`; with Shift, by ten steps.'],
      ['Enter', 'Commit what is typed (then `onDone`). As hot text: open the field to type into.'],
      ['Escape', 'Put back the value before typing. With nothing typed the key is left to the page, so a dialog still closes. During a drag, with `onCancel`: cancel the drag.'],
      ['Up, Down pressed again before the kit answers', 'Step from the last value sent, not from the old `value` (a kit whose value comes back later), also when the answer to an earlier step arrives between the presses; the wheel too.'],
      ['Up, Down on a mixed field with `onRelative`', 'Move each object by a step (Shift: ten), through `onRelative`.'],
      ['+, -, *, /, x, ×, ÷ typed first, with `relative`', 'Apply the rest of the entry to the value (`+10`, `*2`); on a mixed field, to each object’s own value. A leading `-` is a minus sign on a single value.'],
      ['Ctrl/Cmd+Z with `undoTyping`', 'Put back what was typed in this visit; with nothing typed, the editor’s Undo.'],
      ['Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, Ctrl+Y with `undoTyping="steps"`', 'Undo or redo one change typed since the box took the focus; past either end, the editor’s Undo or Redo (`onUndoFallthrough`, `onRedoFallthrough`).'],
      ['Shift, Alt, Ctrl or Cmd while dragging', 'Shift scrubs ten times faster (with `fineShift`, finer), Alt finer; Ctrl or Cmd snaps to whole tens of steps.'],
    ],
    demos: [
      { id: 'number-field', title: 'Scrub, type, or arrow' },
      { id: 'number-field-units', title: 'Precision, units and arithmetic, a grip and an icon', note: '`precision` keeps typed digits apart from the arrow `step`; `parse` with `parseNumberExpression` reads `50cm`, `1m 20cm`, `2*0.3` or `90deg`, and a number without a unit in the first unit the entry names (`2 + 2mm` is 4 mm, as in Blender). Its `{ unit }` option answers in the field’s own unit, so every length field shares one table of sizes. A bad entry shakes the field and puts the value back (`onInvalid`). `size` puts the box on the control scale; without it the box is 28px, as `xs`. `wheel` lets the wheel step the focused box.' },
      { id: 'number-field-mixed', title: 'Blank, mixed, unbounded, and a drag as one step', note: '`value={null}` leaves the box blank with its `placeholder`; `mixed` shows “Mixed” for a selection whose values differ (no `aria-valuenow`, and no React warning about NaN); the arrows, the wheel and the label do nothing until a value is typed. Without `min` and `max` nothing is clamped. A drag sends previews (`final: false`) and always ends with exactly one final value, also when the kit already shows the previewed value and when the drag ends where it began; a click on the label sends nothing, and only the primary button scrubs.' },
      { id: 'number-field-engine', title: 'Read by the kit’s engine, valid while typing', note: 'A kit refuses a typed value by answering `false` from `onChange` (or a promise that settles with `value` unchanged): the box shows `value` again. `onEmpty` lets a cleared box mean Automatic (leading, a gap) instead of a bad entry. `parse` may answer a promise (an engine reading expressions, feet and inches, the drawing’s units): the box keeps the typed text (`aria-busy`) until it answers, then commits or puts the value back; the newest entry wins. `onEntry` reports the text and what it reads as while it is typed, and once more when typing ends, so a dialog can disable OK; `markInvalid` marks the box while the text does not read. `format` may write the engine’s own display text; an entry left as it is changes nothing.' },
      { id: 'number-field-inspector', title: 'An inspector: mixed fields that act, relative entries, no lead, CSS widths', note: 'With `onRelative` a mixed field acts: a scrub reports its offset from where it began (shown signed in the box, `final: false` previews, then one final, Escape through `onCancel`), an arrow or the wheel one step, a typed `+10`, `-5`, `*2`, `x2`, `÷2` its operation; the kit applies `edit.apply` to each object’s own value (a scrub’s to the value each had when it began). `relative` reads those entries on a single value too (50 and `+5` commit 55; `-5` stays minus five); `parseNumberExpression` reads `×`, `÷`, `10x2`, and `50%` of `base`. `pixelsPerStep={1}` scrubs a step a pixel, and `scrubLock` keeps the scrub going past the screen’s edge (Pointer Lock). `lead={false}` draws the box alone; `tooltip="none"` writes no native title and `leadData` puts the kit’s tooltip on the lead. `width` takes any CSS width. After a commit the box shows what it sent until `value` changes, and at most a second: then `value` wins, so a kit that refuses or clamps by leaving `value` as it was needs no answer.' },
      { id: 'number-field-binding', title: 'A variable button, a bound chip, two numbers at once', note: '`addon` puts kit content (a variable button, out of the Tab order) at the field’s end, shown on hover or focus, its room kept. `bound` replaces the box with a chip naming the variable (`${testId}-bound`, a click picks another) and a detach button on hover (`${testId}-detach`); the label no longer scrubs. `onPair` takes `8, 24` or `8 24` typed into one field as two numbers, each kept within the bounds; `10,5` stays a decimal.' },
      { id: 'number-field-box', title: 'A number dragged by its box, a narrow field', note: '`scrubBox` lets a drag on the box scrub as the label does; a press let go of without a drag starts typing, the text selected; while the box is being typed in, its presses select text. `fit` shows at most that many characters while the box is not typed in, dropping decimals, with the whole value in its tooltip and `data-value`.' },
      { id: 'number-field-static', title: 'A label that does not scrub, Undo of what was typed', note: '`leadScrub={false}`: the label is the box’s label only (`data-static`, the default pointer); a press on it moves into the box, and the arrows and the wheel still step. `undoTyping`: Ctrl/Cmd+Z in the box first puts back what was typed since the box last showed the value, and keeps the key; with nothing typed the key goes on to the editor’s Undo.' },
      { id: 'number-field-typing-undo', title: 'Typing undone a step at a time, the input’s own test id', note: '`undoTyping="steps"` keeps this visit’s typing as steps: Ctrl/Cmd+Z takes back one change, Ctrl/Cmd+Shift+Z or Ctrl+Y puts it back, and the browser’s own text history is never used. With nothing typed left, the box shows the value again and `onUndoFallthrough` / `onRedoFallthrough` run the editor’s Undo and Redo, the focus staying in the box. `inputTestId` puts a test id on the `<input>` itself (`testId` stays on the field), `inputProps` its `data-*`, `title` and `placeholder`. `pixelsPerStep` below 1 scrubs several steps a pixel; the arrows still move by `step`.' },
      { id: 'number-field-hooks', title: 'A kit’s own keys and menu', note: '`onKeyDown` runs before the field’s keys (here Alt+Backspace resets, and `preventDefault` keeps the key from the field), `onContextMenu` opens the kit’s menu, `onCancel` puts the value back when Escape cancels a drag. `fieldRef` and `handleRef` (`commit`, `focus`) reach the field from outside, for a Paste or a field found under the pointer.' },
      { id: 'number-field-word', title: 'A word for the value, read-only', note: '`valueText` shows `Auto` while the arrows and a scrub start from the number in use; `onTextEntry` takes a typed word the kit knows. `readOnly` takes the focus and changes nothing.'  },
    ],
    api: ['NumberField'],
  },
  { id: 'bar-controls', title: 'Bar controls', category: 'Forms', summary: 'Compact controls for options bars: Segmented, Choice, Checkbox, Hint, BarSeparator.', when: ['A tool’s options above the canvas.'], demos: [{ id: 'bar-controls', title: 'An options bar' }, { id: 'segmented-options', title: 'Segmented: nothing pressed, cell widths, a full row of words', note: '`value={null}` presses no segment (layers aligned differently). `size` sets the cells’ height (and icon boxes, down to `4xs`), `cellWidth` every cell’s width and a segment’s `width` its own; `fill` spreads text cells across the row. `tooltip="none"` leaves icon cells’ tooltips to the kit, and a segment’s `data` puts the kit’s `data-*` (its tooltip) on the cell. A text segment’s `name` is its accessible name when that is not its visible text (24h, Last 24 hours).' }], api: ['Segmented', 'Choice', 'Hint', 'BarSeparator'] },
  { id: 'checkbox', title: 'Checkbox', category: 'Forms', summary: 'A check box with its label, or alone named by `aria-label`; held by the screen (`checked`) or by itself (`defaultChecked`).', when: ['A choice saved with a form or a dialog (Match case).', 'A true-or-false value in a dense row (a node’s socket), at `3xs`.'], whenNot: ['A setting that applies at once on its own: use Switch.', 'One choice of a few: use RadioGroup.'], keyboard: [['Space', 'Turn it on or off.']], demos: [{ id: 'checkbox', title: 'Labelled, alone, uncontrolled, mixed', note: '`indeterminate` draws the mixed state of several selected objects, some on and some off; a click turns it on, and it stays mixed until the prop changes. `labelTitle` is a tooltip on the whole control (a disabled option’s reason); `title` stays on the box.' }], api: ['Checkbox'] },
  { id: 'radio', title: 'Radio and RadioGroup', category: 'Forms', summary: 'One choice of a few, all in view: native radios in a radiogroup, with a test id on each radio.', when: ['Two to five choices the person should compare (Shift cells right or down, And or Or).', 'Choices with a field after each (Link to a web address or a slide).'], whenNot: ['Many choices: use Select.', 'Two or three views of the same thing: use Segmented.', 'On or off: use Checkbox.'], keyboard: [['Up, Down, Left, Right', 'Choose the previous or the next radio of the group (the platform’s radios).'], ['Tab', 'Move to the group’s chosen radio, and on out of the group.']], demos: [{ id: 'radio', title: 'Options as data' }, { id: 'radio-fields', title: 'A field after each choice', note: 'Radio children with a `value` each: the group gives them its name, checked state and change.' }], api: ['RadioGroup', 'Radio'] },
  { id: 'slider', title: 'Slider', category: 'Forms', summary: 'A plain range slider for one number: a native range input in the primary colour, linear or logarithmic.', when: ['A zoom, an opacity, a brush size, where the position says more than the digits.'], whenNot: ['An exact number: use NumberField (it scrubs too).', 'A value along a colour: use GradientSlider.', 'The status bar’s zoom: use ZoomControl.'], keyboard: [['Left, Right, Up, Down', 'Move by a step.'], ['Home, End', 'Go to the low or the high end.'], ['Page Up, Page Down', 'Move by a larger step.']], demos: [{ id: 'slider', title: 'Linear and logarithmic' }], api: ['Slider'] },
  { id: 'form', title: 'Form', category: 'Forms', summary: 'A form that keeps its values and checks them against rules before onFinish; useForm reaches it from outside, useWatch reads one field.', when: ['A settings page, a create or edit dialog, any form with validation.'], whenNot: ['One setting that applies at once: use a Switch on its own.'], demos: [{ id: 'form', title: 'Rules, help, reset', note: 'Submit with the email empty to see the errors; they re-check as you type.' }], api: ['Form', 'FormItem'] },
  { id: 'combobox', title: 'Combobox and MultiSelect', category: 'Forms', summary: 'One choice from a long list, searched as the person types or on the server with onSearch, and several choices toggled in a list.', when: ['Picking a user, a record, a country: more choices than a Select shows well.'], whenNot: ['A handful of fixed choices: use Select.', 'A value people may also type, in a ribbon (Font, Font Size): use ComboInput.'], demos: [{ id: 'combobox', title: 'Search and pick' }, { id: 'multi-select', title: 'Several choices' }], api: ['Combobox', 'MultiSelect'] },
  {
    id: 'combo-input',
    title: 'ComboInput',
    category: 'Forms',
    summary: 'A box to type a value into with a list of values under it: Font and Font Size in a ribbon, at the ribbon’s 24px by default.',
    when: ['A value that is either typed or picked: a font name, a font size, a zoom.', 'A ribbon field whose list must leave the caret in the document (`keepFocus`), as WPS keeps it.'],
    whenNot: ['One choice of a fixed list: use Select.', 'Searching a long list for one record: use Combobox.'],
    keyboard: [
      ['Enter', 'Commit what is typed, or the row Down and Up moved to.'],
      ['Down, Up', 'Open the list and move through it, from the current row.'],
      ['Escape', 'Close the list; with it closed, drop what is typed (then `onDone`). In the search field: close the list, the keyboard back to the box.'],
      ['Down, Up, Page Down, Page Up, Enter in the document (`keepFocus` and `listKeys`)', 'With the list open: move through it and pick the row moved to, the caret staying in the document.'],
    ],
    demos: [
      { id: 'combo-input', title: 'Font and Font Size', note: 'Rows under headings (`group`), each font in its own face (`style`), the current one checked; `filter` narrows the list as the person types; `keepFocus` leaves the keyboard where it was when the arrow or a row is pressed. The kit checks a typed value in `onCommit` (a size out of range).' },
      { id: 'combo-input-keys', title: 'A list driven from the document', note: 'With `keepFocus` the arrow and the list leave the caret in the text. Add `listKeys`, and while the list is open Down, Up, Page Down and Page Up pressed in the text move through it and Enter picks the row moved to; letters still type into the text, and Enter before any row is moved to is the text’s.' },
      { id: 'combo-input-form', title: 'A form field filled on blur', note: 'With `commitOnBlur`, leaving the box commits what was typed in it (`onCommit`), as a form’s field does; Escape still drops it first. Without it the typed text is dropped. With `listKeys`, an Enter that goes on to the document closes the list.' },
      { id: 'combo-input-search', title: 'A font list with its own search', note: '`search` puts a search field at the top of the list, which stays while the rows scroll; while it holds text the list shows the results, counted in a heading, from the kit’s own `results` (its matching: a Chinese name, pinyin, initials). Enter picks the first result. `groupTestIds` gives Recently Used and All Fonts an element and a test id each; the empty state is `${testId}-empty`.' }, { id: 'combo-input-dialog', title: 'A field of a dialog', note: '`formKeys`: Enter with no row moved to commits and goes on to the form (its OK), Escape with the list closed goes on (its Cancel).' },
    ],
    api: ['ComboInput'],
  },
  {
    id: 'menu-select',
    title: 'MenuSelect',
    category: 'Forms',
    summary: 'A drop-down that is not a native select: a button showing the current choice (its icon or colour dot, its label) that opens a Tessera menu of the choices.',
    when: ['A property whose choices carry an icon, a colour dot or a description: a blend mode, a device, an animation.', 'A selection of several objects whose values differ: `mixed` shows “Mixed”.', 'A choice tests click by test id: each row has `${testId}-${value}`, the menu `${testId}-menu`.'],
    whenNot: ['A long list to search: use Combobox.', 'A value that may also be typed: use ComboInput.', 'A form where the platform’s own popup is best: use Select.'],
    keyboard: [
      ['Down, Up (on the button)', 'Open the menu at the current choice.'],
      ['Enter, Space (on the button)', 'Open or close the menu.'],
      ['Letters (on the button)', 'Pick the next choice that starts with them, as a native select does.'],
      ['Up, Down, letters (in the menu)', 'Move through the choices; letters jump to the next that starts with them.'],
      ['Enter (in the menu)', 'Pick the choice; the menu closes and the keyboard goes back to the button.'],
      ['Escape', 'Close the menu.'],
    ],
    demos: [
      { id: 'menu-select', title: 'A blend mode, and a selection whose modes differ', note: 'Choices under `group` headings and `{ separator: true }`; `icon` draws a lead icon whatever the choice; `mixed` shows Mixed in the muted colour. The menu opens below the button at least as wide as it, at the current choice, drawn at the end of the page (`portal`, on by default) so it is placed right inside a scaled or clipped panel.' },
      { id: 'menu-select-button-label', title: 'A button that says more, or less, than the row', note: 'A choice’s `buttonLabel` is what the button shows while it is the current choice (the row “Fixed”, the button “Fixed gap”); `renderValue(choice, text)` draws the button’s text itself, from the current choice (none when mixed or empty) and the text it would show. The icon, dot and chevron stay.' },
      { id: 'menu-select-art', title: 'Art at a row’s end, and a menu with no choices', note: 'A choice’s `art` draws at its row’s end (a stroke’s cap, a width profile); `renderValue` shows it in the button too. `emptyText` is what a menu without choices says (`${testId}-empty`).' },
      { id: 'menu-select-rich', title: 'Icons, descriptions, colour dots, a disabled choice', note: 'A choice’s `icon` and `color` show in the button when it is current and in its row; `description` is a second line in the menu; `menuWidth` widens the menu past the button.' },
    ],
    api: ['MenuSelect'],
  },
  { id: 'form-inputs', title: 'NumberInput, DateTimeInput, Popconfirm', category: 'Forms', summary: 'A number field that is empty as null, a date or date-and-time field, and a confirmation beside the button it guards.', demos: [{ id: 'form-inputs', title: 'Price, start time, delete' }], api: ['NumberInput', 'DateTimeInput', 'Popconfirm'] },

  // Data display
  { id: 'table', title: 'Table', category: 'Data display', summary: 'Records in rows and columns: columns say what each shows, dataSource holds the records; pages, pinned columns, loading and empty states.', when: ['Lists of orders, users, events: anything scanned and compared row by row.'], whenNot: ['A spreadsheet the person edits: that is a kit.'], demos: [{ id: 'table', title: 'Pages, pinned column, tags' }, { id: 'table-selection', title: 'Selection, row actions, SelectionBar', note: 'Row actions show while the pointer is over a row or focus is in it. SelectionBar floats at the bottom of the nearest positioned box; Escape in it clears the selection.' }, { id: 'table-states', title: 'Empty and loading' }], api: ['Table', 'SelectionBar', 'Pagination'] },
  {
    id: 'list-box',
    title: 'ListBox and TreeView',
    category: 'Data display',
    summary: 'A list of rows of which one or several are selected: flat (ListBox) or in a hierarchy whose rows open and close (TreeView), with icons, row actions, group headings, editors in rows, rename in place, drops, and only the rows in view drawn.',
    when: ['The lists of a panel: an outliner, bones, vertex groups, particle systems, saved presets, workspaces, markers, a history.', 'A choice from a list in a dialog (Unhide Sheet), where a double-click or Enter also confirms.', 'A project’s bins and items, as a TreeView whose bins open and take drops.', 'A layers panel of thousands of rows (`virtual`), dragged with the pointer (`pointerDrag`), with an eye and a lock before the indent (`start`).', 'A list whose rows apply something when chosen (swatches, styles, fonts): `selectionFollowsFocus={false}` so the arrows do not apply every row they pass.'],
    whenNot: ['Records compared across many columns, sorted and paged: use Table.', 'One choice of a few in a form: use RadioGroup or Select.', 'Commands: use MenuButton or ContextMenu.', 'A list under a field to type into: use ComboInput.', 'Rows offered while the keyboard stays in a field or a document (a slash menu, a command palette): use SuggestionList.'],
    keyboard: [
      ['Up, Down, Home, End', 'Move to the row and select it (past disabled rows, and past the rows of a folded group); with Shift (multiple), select the run; with Ctrl/Cmd, move only the focus. With `selectionFollowsFocus={false}`, move only the focus. With `wrap`, past the ends to the other end.'],
      ['Page Up, Page Down (focus="list")', 'Move a page of rows.'],
      ['Space', 'Select the focused row; with Ctrl/Cmd (multiple), add or remove it.'],
      ['Ctrl/Cmd+A (multiple)', 'Select every row.'],
      ['Right, Left (TreeView)', 'Open a closed row, then move into it; close an open row, then move to its parent.'],
      ['Enter', 'Activate the row (`onActivate`); with `selectionFollowsFocus={false}`, select it as a click does.'],
      ['Escape (during a pointer drag)', 'Cancel the drag.'],
      ['Left (with foldKeys)', 'Fold the row’s group and move to its heading; on a heading, Left folds and Right unfolds it, Down and Up go on to the rows.'],
      ['F2', 'Ask to rename the row (`onRenameRequest`); in the field, Enter keeps the name and Escape puts it back.'],
      ['Letters (with typeAhead)', 'Move to the next row whose text starts with them.'],
    ],
    demos: [
      { id: 'list-box', title: 'One row of a dialog’s list', note: 'Rows are `role="option"` with `aria-selected` and `data-selected`; one row holds the tab stop. A double-click or Enter activates a row. The kit holds the selection (`selected`, `onSelect`) or the list holds its own (`defaultSelected`). `data` puts the kit’s `data-*` on the list; `onHover` hears the row under the pointer (`null` as it leaves).' },
      { id: 'list-box-multiple', title: 'Several rows, actions on each, rename in place', note: 'With `selection="multiple"` Ctrl/Cmd adds a row and Shift a run (`shiftSelect="toggle"` makes Shift add, as editors where Shift extends do). `onSelect` says how (`replace`, `toggle`, `range`, `all`, `clear`). A press on a button in `trailing` does not select the row. `renaming` puts a RenameField in the row; `onRename` gets the text, or `null` on Escape. `rowHeight` fixes every row’s height.' },
      { id: 'tree-view', title: 'An outliner: levels, toggles, drops', note: 'Rows come in display order with `depth`; a row with children has `expanded`, and the rows under a closed row are not drawn. The kit holds what is open (`onToggle`), or the tree does. Drags are the platform’s: `onDragStart` puts the kit’s data on `dataTransfer`, `canDrop` says where it may land, `onDrop` gets the row and `before`, `after` or `inside` (by `dropPositions`), or `key: null` for the empty space; the target shows `data-drop`.' },
      { id: 'list-box-groups', title: 'Rows under headings, a click that applies', note: '`groups` gives headings by key and rows name theirs in `group`; a heading shows where its run of rows begins, in a `role="group"` element. A group with `expanded` folds from its heading (`onGroupToggle`, or the list folds it itself) and the keys pass its rows. With `selectionFollowsFocus={false}` the arrows move only the focus and Space or Enter applies, as a click does: a font list, swatches, styles.' },
      { id: 'list-box-detail', title: 'A row holding its editor', note: 'A row’s `detail` is drawn under its line, inside the row (`div.kui-list-detail`): a comment’s text box, its status, a reply field. Presses and keys in it are its own: they do not select or activate the row, open its menu or start a drag, and Space, Enter and the arrows type into its fields. `description` is a second, muted line under the label.' },
      { id: 'tree-view-layers', title: 'A layers panel: 400 rows, eyes before the indent, dragged with the pointer', note: 'Delete removes the object with the keyboard, and `onFocusLost` gives the keyboard to the row that took its place (`handle.focus()`). `virtual` with `rowHeight` draws only the rows in view (and a few around them), with room kept above and below; the keys reach rows not drawn yet. `start` puts the eye before the indent and toggle, so the eyes line up at every depth. `kind` marks a row as a layer or an object: a run or an added row stays within one kind. `pointerDrag` drags with pointer events (every browser and a test’s mouse alike): past 4px the rows move (the selection, when the pressed row is in it), `resolveDrop` turns the place under the pointer into where it lands, `canDrop` refuses, and `onDrop` gets the target and the keys (`drag.event.altKey` for a copy). Escape cancels; the click after a drag is no click. Alt on a toggle opens every row under it (`onToggle` gets `{ deep: true }`).' },
      { id: 'list-box-fonts', title: 'A font list: 400 families under folding headings, rows apart', note: '`virtual` works with `groups`: only the headings and rows in view are drawn (`groupHeight` is a heading’s height). `rowPitch` sets rows `rowHeight` tall a pitch apart; the gap is the row above’s (a pointer drag over it aims at that row). `foldKeys`: Left folds a row’s group and moves to its heading, Right unfolds it, Down and Up pass the heading. `selectionFollowsFocus={false}` lets the arrows move without choosing: Enter or a click applies.' },
      { id: 'list-box-live-drag', title: 'A slide list whose rows move aside while dragging', note: '`pointerDrag.live` moves the other rows aside as the drag passes them (no line), aiming at where they stood when it began; `preview` draws a copy under the pointer (`${testId}-drag-preview`), and `scrollDelay` waits that long at an edge before scrolling the list, or the panel around it. For a sorter of thumbnails in a grid, use Gallery with `pointerDrag`.' },
      { id: 'tree-view-project', title: 'A project panel: the list holds the focus, a selection in click order, a drop on the folder', note: 'With `focus="list"` the list element holds the keyboard and names its active row with `aria-activedescendant` (`data-active`): a click leaves `document.activeElement` on the list. `selectionOrder="click"` reports the keys in the order they were added (a run from where it began). `resolveDrop` sends a drop over an item to its folder, which is the row marked `data-drop="inside"`. `data` puts the selection on the list for a test (`data-selection`).' },
    ],
    sections: [
      {
        heading: 'A row (ListRow)',
        body: [
          '`key` (unique; what `selected` and the callbacks name), `label` (text or the kit’s own content), and `text` when the label is not a string (type-ahead, the rename’s start, the accessible name).',
          '`icon` (an IconComponent) or `lead` (any content) before the label; `trailing` after it, marks and actions; `description`, a muted second line; `shortcut`, a key at the row’s end; `disabled`; `current` (`aria-current`, a history’s state).',
          '`start` (content before a tree’s indent: eye and lock columns), `detail` (content under the row’s line: an editor whose presses and keys are its own), `group` (the heading it is listed under), `kind` (`data-kind`; runs and drags stay within a kind).',
          'For a TreeView: `depth` from 0 and `expanded` on a row with children (left out on a leaf). `draggable` over the list’s.',
          'The kit’s hooks: `testId`, `toggleTestId`, `uiId` (`data-kit-ui-id`), `data` (`data-*` without the prefix), `title`, `className`, `labelClassName` (a test clicking the name finds it), `style`.',
          'Rows are an array in display order, addressed by index; `rowHeight` gives every row one height, and `virtual` then draws only the rows in view (a list with `groups` draws them all).',
        ],
      },
      {
        heading: 'Who holds the keyboard',
        body: [
          '`focus="rows"` (the default): the rows, one of them in the Tab order. `focus="list"`: the list element (`tabIndex=0`), with `aria-activedescendant` naming the active row. The active row is reported by `onActiveChange` and can be held by the kit (`active`).',
          'A list whose keyboard stays in a field or a document is a SuggestionList: the same rows and keys, forwarded.',
          '`handle` reaches the list: `focus()`, `active()`, `setActive(key)`, `scrollTo(key)` (drawing it first in a virtual list).',
        ],
      },
    ],
    api: ['ListBox', 'TreeView'],
  },
  {
    id: 'suggestion-list',
    title: 'SuggestionList',
    category: 'Data display',
    summary: 'The rows a field or a document offers while the keyboard stays there: the list never takes the focus, the kit forwards its keys, and the list moves its active row, activates it on Enter or a click, and reports it.',
    when: ['A slash menu or tag completions at the caret of a note, where typing goes on into the text: `anchor` at the caret’s box, `keysFrom="window"` or the editor’s field.', 'A command palette or an effect browser under its own search field: forward the field’s keys with `handle.handleKey`.', 'Any list driven by Up, Down and Enter while the keyboard is elsewhere (`aria-activedescendant`).'],
    whenNot: ['A list the person moves through with the focus in it: use ListBox.', 'A box to type a value into with a list under it: use ComboInput.', 'A searchable picker whose search field is part of it: use Command.', 'Commands under a button: use MenuButton.'],
    keyboard: [
      ['Down, Up (forwarded)', 'Move the active row, past disabled rows and folded groups; with `wrap`, past the ends to the other end.'],
      ['Page Down, Page Up', 'Move a page of rows.'],
      ['Home, End (with `homeEnd`)', 'Move to the first or last row; without it they stay the field’s (the caret).'],
      ['Enter; Tab with `tabActivates`', 'Activate the active row (`onActivate`); a disabled one is never activated.'],
      ['Escape (with `onClose`)', 'Close: `onClose("escape")`.'],
    ],
    demos: [
      { id: 'suggestion-list-slash', title: 'A slash menu in a note', note: 'Typing `/` at a line’s start opens the list beside the text (`anchor`), drawn at the end of the page on the layer stack. `keysFrom` names the field the keys come from: the list listens there, takes Up, Down, Enter, Tab (`tabActivates`) and Escape, and gives the field `aria-controls` and `aria-activedescendant`; every other key types on. `resetKey` makes the first row active again as the query changes. A press on the list leaves the keyboard where it is. For a canvas that keeps the caret itself, `keysFrom="window"` hears the keys before the editor’s; `anchor` then takes the caret’s box (`{ left, top, right, bottom }`).' },
      { id: 'suggestion-list-palette', title: 'An effect browser under its search field', note: 'The field forwards its keys with `handle.handleKey(event)`, which answers whether the list took the key. Rows have a `description` and a star in `trailing` (a press on it does not activate); `groups` give headings, the categories folding (`expanded: false`, a count in `trailing`). The pointer over a row makes it active; `onActiveChange` reports it.' },
    ],
    sections: [
      {
        heading: 'The handle',
        body: [
          '`handleKey(event)` takes a React or a page key event; a key the list used is prevented and goes no further. `move(by)`, `activate()`, `active()`, `setActive(key)` and `optionId(key)` (the row element’s id, `${id}-${index}`, for a field’s `aria-activedescendant` when the kit sets it itself).',
          'The active row carries `data-active` and `aria-selected="true"`; while the list has usable rows one of them is active.',
        ],
        code: 'const list = useRef<SuggestionListHandle>(null)\n<TextInput value={typed} onChange={…} onKeyDown={(event) => list.current?.handleKey(event)} />\n<SuggestionList handle={list} label="Commands" rows={found} resetKey={typed} onActivate={run} />',
      },
    ],
    api: ['SuggestionList'],
  },
  {
    id: 'column-header',
    title: 'ColumnHeader',
    category: 'Data display',
    summary: 'The header of a list whose rows the kit draws in columns: a click sorts by a column, its edge resizes it, a right-click shows and hides columns.',
    when: ['A project’s list of clips with Name, Media Type, Frame Rate, Duration over ListBox or TreeView rows.', 'Any kit-drawn list whose columns are sorted and sized by hand.'],
    whenNot: ['Records the kit does not draw itself, paged and filtered: use Table.', 'One column: a ListBox needs no header.'],
    keyboard: [
      ['Enter, Space on a column', 'Sort by it (`onSort`).'],
      ['Left, Right on a focused edge', 'Narrow or widen the column by 10px (Shift: 1px).'],
      ['Escape while dragging an edge', 'Put the width back.'],
      ['Context Menu, Shift+F10', 'Open the menu of columns (with `onColumnShown`).'],
    ],
    demos: [
      { id: 'column-header', title: 'A project list: sort, resize, show and hide', note: 'The kit holds the columns, their widths and the sort; the header reports. `onSort` gets the column clicked (`aria-sort` and a chevron show the sort given). `onResize` gets the width while an edge is dragged (`final` false) and once let go (`final` true), kept within `minWidth` and `maxWidth`. With `onColumnShown` a right-click opens a menu listing every column with a check that stays open (`required` columns stay); `menuItems` add the kit’s rows. `columnLayout(columns, lead)` gives the rows the same widths (`template` for a CSS grid, `total`), and `scrollLeft` keeps the header over a list scrolled sideways (ListBox’s `onScroll`).' },
    ],
    api: ['ColumnHeader'],
  },
  { id: 'tag', title: 'Tag', category: 'Data display', summary: 'A short status or category label on a soft tint of its tone.', when: ['A record’s status in a table or header.'], whenNot: ['A count beside a label: use Badge.'], demos: [{ id: 'tag', title: 'Tones' }], api: ['Tag'] },
  { id: 'alert', title: 'Alert', category: 'Data display', summary: 'A message in the page, in its tone, with an optional action or close.', when: ['A state of the account or page the person should know about.'], whenNot: ['A short confirmation after an action: use a toast.'], demos: [{ id: 'alert', title: 'Tones, action, close' }], api: ['Alert'] },
  { id: 'descriptions', title: 'Descriptions', category: 'Data display', summary: 'Labelled values of one record, in columns; with Breadcrumb, Avatar, and Divider for a detail page.', demos: [{ id: 'descriptions', title: 'A user’s detail page' }], api: ['Descriptions', 'Breadcrumb', 'Avatar', 'Divider'] },
  { id: 'empty-result', title: 'Empty and Result', category: 'Data display', summary: 'Nothing to show yet, and the outcome of a whole page or flow, each with what to do next.', demos: [{ id: 'empty-result', title: 'No feedback, access denied' }], api: ['Empty', 'Result'] },
  { id: 'skeleton', title: 'Skeleton', category: 'Data display', summary: 'A placeholder in the shape of content that is loading.', demos: [{ id: 'skeleton', title: 'Title and paragraph' }], api: ['Skeleton'] },
  { id: 'line-chart', title: 'Charts', category: 'Data display', summary: 'LineChart and BarChart draw one or more series over ordered categories; PieChart draws parts of a whole, as a pie or a donut. A legend, a readout under the pointer, the chart palette tokens or a colour of yours; height="fill" takes the height of its box.', demos: [{ id: 'line-chart', title: 'Growth by day' }, { id: 'bar-pie-chart', title: 'Bars and a donut' }], api: ['LineChart', 'BarChart', 'PieChart'] },

  // Navigation
  { id: 'tabs', title: 'Tabs', category: 'Navigation', summary: 'Sections of one page under a row of tabs; arrow keys move between them.', whenNot: ['Two or three views of the same data: use Segmented.'], keyboard: [['Left, Right', 'Open the previous or the next tab, wrapping at the ends; disabled tabs are skipped.'], ['Home, End', 'Open the first or the last tab.'], ['Delete (with onClose)', 'Close the focused tab.'], ['Context Menu, Shift+F10 (with onContextMenu)', 'Open the focused tab’s menu.'], ['F2, a double-click (with onRenameRequest)', 'Ask to rename the tab.'], ['Enter in the rename field', 'Rename; on a name `renameCheck` refuses, the field stays open and says why.'], ['Up, Down (orientation="vertical")', 'Open the previous or the next tab, as Left and Right do.'], ['Escape while dragging a tab', 'Put it back where it was (with `reorderLive`, `onReorder` gets its first index again).'], ['Left, Right with `navigation`', 'Nothing: each tab is in the Tab order, as page links are.'], ['Any of these (with `keys={false}`)', 'Nothing: the keys reach the editor (an NLE’s sequence tabs leave the arrows to the playhead). Keys the row does take never reach the page around it.']], demos: [{ id: 'tabs', title: 'With a range control', note: '`label` names the tab row; `selectOn="press"` opens a tab as it is pressed rather than on the click.' }, { id: 'tabs-own-panel', title: 'A panel the kit draws', note: 'With `panelId` the tabs name the kit’s own panel and draw none; each tab takes its test id.' }, { id: 'tabs-closable', title: 'Closable tabs dragged into order', note: 'With `onClose`, each tab (but `closable: false` ones) gets a close button out of the tab order, and a middle click or Delete closes it; `closeButton` shows it on `every` tab, the `active` one, or on `hover`, and `closeSide` puts it before the label. With `onReorder`, a tab dragged along the row reports the index it lands at; a press without a drag still opens it. A tab takes its own `title`, `uiId` and `data`. Without these props the tabs are as before.' }, { id: 'tabs-status', title: 'A status bar’s tabs with a menu and rename in place', note: '`size` (`2xs`, `3xs`) draws compact boxed tabs for a status bar or a panel strip. `onContextMenu` gets a right-click on a tab (or the Context Menu key) with its key. `renaming` puts a RenameField in a tab’s place, starting from its text; `onRename` gets the text on Enter or a blur, `null` on Escape.' }, { id: 'tabs-sheets', title: 'A workbook’s sheet tabs', note: 'A tab’s `action` is kit content inside it (the open sheet’s menu arrow), drawn in one box with it; a press there neither opens nor drags the tab. Its `style` and `className` go on its outer element (a colour stripe). `dragPreview="live"` draws a copy of the tab under the pointer (`${testId}-drag-ghost`) and moves the others aside, with an insertion mark (`${testId}-drop-mark`, `data-slot` the index `onReorder` gets); `mark` keeps the others put. `dragScroll` scrolls the row while a tab is held at its end; `dropBand` refuses a drop that far above or below the row (`data-drop="none"`). Escape, the window losing the focus, or a release outside the page puts the tab back. `onRenameRequest` asks for a rename on a double-click or F2; `renameCheck` keeps the field open on a name the kit refuses and says why under it; `renameMaxLength` and `renameGrow` fit the field to the name.' }, { id: 'tabs-navigation', title: 'Navigation between pages, with a menu button in the open tab', note: '`navigation` draws the row as a `navigation` landmark of plain buttons in the Tab order, the open one `aria-current="page"`, with no tab roles and no panel: for a document’s tables and dashboards, or a table’s views. The open view’s menu button is its `action`, with its own test id. A rename that ends with the keyboard in its field gives it back to the renamed tab.' }, { id: 'tabs-rail', title: 'A rail of panels that closes on its open tab', note: '`orientation="vertical"` stands the tabs in a column (`aria-orientation`, Up and Down). `onReselect` hears a click on the open tab, which a rail uses to close its panel; `activeKey={null}` opens none, the first tab keeping the tab stop.' }, { id: 'tabs-strip-drag', title: 'Sheet tabs that swap while dragged, renamed and dragged from the field', note: '`reorderLive` reorders the kit’s items as the tab passes the others (Escape or a lost focus puts it back). `dropBand={{ block, inline }}` refuses a drop past the first tab’s start or the last tab’s end (`inline: 0`: let go on New Sheet, nothing moves). `renameDrag`: a press in the rename field dragged out of the tab ends the rename with what was typed and drags the tab. `renameFocus="none"` leaves the keyboard to the kit after a rename (here, the grid).' }, { id: 'tabs-pages', title: 'A board’s pages', note: '`activation="manual"`: the arrows move the focus, Enter or Space opens the tab; `keepFocus` leaves the keyboard on the canvas after a press; `onEscape` hands it back; `keepActiveInView` and `wheelScroll` for a long strip.' }, { id: 'tabs-keep-keys', title: 'A strip that leaves the keys to the editor', note: '`keepFocus` covers the close buttons too; `pressEndsEdit` ends the typing in a field outside the row as a tab is pressed; `passModifiedKeys` leaves Cmd/Ctrl/Alt keys to the page; `onChange` says whether the pointer or the keyboard opened the tab. The open tab carries its menu arrow (`action`): Enter on another tab moves it there and the tab keeps the keyboard. `keepActiveInView` follows a reorder too. `--kui-tabs-max-width`, `--kui-tabs-no-drop-cursor` and `--kui-tabs-selected-mark` let a kit change the compact width, the cursor off the drop band and the open tab\'s mark.' }], api: ['Tabs'] },
  { id: 'app-rail', title: 'AppRail', category: 'Navigation', summary: 'A suite’s app switcher on the left edge: each app’s icon over its name, the open one marked, badges, the product mark above and the account below; compact shows icons only, each name as its tooltip.', when: ['A product made of several apps (home, docs, wiki, inbox), each with its own sidebar.'], whenNot: ['The pages of one app: use NavMenu.', 'Kinds of file: filter a list by kind instead.'], demos: [{ id: 'app-rail', title: 'Apps beside an app’s sidebar' }], api: ['AppRail'] },
  { id: 'nav-menu', title: 'NavMenu', category: 'Navigation', summary: 'An app’s sidebar: its pages as links under headings, the current one marked; collapses to icons.', demos: [{ id: 'nav-menu', title: 'Admin sidebar' }], api: ['NavMenu'] },
  { id: 'pagination', title: 'Pagination', category: 'Navigation', summary: 'The pages of a long list on the server: the range shown, page buttons, and a page size.', when: ['A list the server pages; Table pages its own rows.'], demos: [{ id: 'pagination', title: 'Page 6 of 57' }], api: ['Pagination'] },

  // Menus and overlays
  {
    id: 'menu-button',
    title: 'MenuButton',
    category: 'Menus and overlays',
    summary: 'A button that opens a menu of MenuItems, with shortcuts, check marks, headings, count rows, danger rows, and rows that open another menu (SubMenu).',
    demos: [
      { id: 'menu-button', title: 'Edit menu' },
      { id: 'menu-rows', title: 'Headings, rows in their own face, a count box, a danger row', note: '`MenuGroup` puts a heading over rows; `MenuItem` passes `style`, `title` and `className` through (each font in its own face) and takes `tone="danger"`; `MenuCountItem` holds a count box that typing never closes, and runs with its count on a press of the row or Enter. A kit row of its own closes the menu with `useMenuClose()`.' },
      { id: 'menu-button-anchored', title: 'Held open by the kit, above its button, at the end of the page', note: '`open` and `onOpenChange` hold the menu; `menuTestId` and `label` name it. With `side` (below, above, start, end), `align`, `offset`, `flip` or `portal` it opens as an anchored ContextMenu: flipped when there is no room, `minWidth` and `maxHeight`, and drawn at the end of the page so it is placed right inside a transformed or clipped container. A press on the button while the menu is open is the button’s: its click closes the menu. `returnFocus` says where the keyboard goes as it closes (an editor’s canvas).' },
      { id: 'menu-keep-open', title: 'A multi-choice list that stays open, a kit lead, data attributes', note: '`keepOpen` lets a row choose without closing the menu (`data-keep-open`): rows with `checked` then make a multi-choice list, and a row without it still closes the menu. `lead` is kit content before the label, after the icon’s column (a status dot of the kit’s own); `swatch` is Tessera’s colour dot. A row and a ContextMenu pass `data-*` props through to their elements. Inside a `Modal` (or `PortalLayers`), a menu given no `portal` draws at the end of the page; `portal={false}` keeps it in place.' },
      { id: 'menu-art', title: 'A drawing on each row, a live preview, danger on hover', note: '`art` draws at the row’s trailing edge, before the shortcut; `onHover` runs when the pointer comes onto the row or the keys move to it (not when a menu opened by the pointer focuses its first row, unless `hoverOnOpen`), for a preview; `onPointerLeave` hears the pointer go. `tone="danger-hover"` draws the row as any other until it is hovered or focused, then in the danger colour.' },
    ],
    api: ['MenuButton', 'MenuItem', 'MenuSeparator', 'MenuGroup', 'MenuCountItem'],
  },
  {
    id: 'submenu',
    title: 'SubMenu and MenuRow',
    category: 'Menus and overlays',
    summary: 'A menu row that opens a menu beside it (a flyout), and items side by side in one row (icon actions, a smaller second choice).',
    when: ['A desktop menu’s nested choices: Order, Insert, a Fill colour grid.', 'A context menu’s top row of icon actions (Copy, Cut, Paste), or Ungroup as an icon beside Group.'],
    whenNot: ['A menu whose next level replaces it at the same point: use a MenuItem with `submenu`.', 'Many choices of one kind: use a grid or a list in a Popover.'],
    keyboard: [
      ['Right, Enter, Space (on the row)', 'Open the flyout and move into its first row.'],
      ['Left, Escape (in the flyout)', 'Close only the flyout, back to its row.'],
      ['Left, Right (in a MenuRow)', 'Move between the row’s items; Up and Down treat the row as one stop.'],
    ],
    demos: [{ id: 'submenu', title: 'A shape’s context menu', note: 'The flyout opens when the pointer rests on its row, on a click (which moves the focus in; a second click closes it) and on Right; it stays open when the pointer leaves for the page and closes when another row is hovered, except a row the pointer crosses on its way into the flyout (the safe triangle), which takes over only once the pointer rests there 300 ms or turns away. A disabled row opens nothing. `closeOnViewChange` closes the menu on a scroll outside, a resize or the window losing the focus; `ownKeys` keeps every key in it from the editor.' }],
    api: ['SubMenu', 'MenuRow'],
  },
  { id: 'context-menu', title: 'ContextMenu', category: 'Menus and overlays', summary: 'A menu at a point, for right-clicks.', when: ['A right-click on a row, a shape, a node: what can be done to it.', 'An Add menu of many items: `filter` puts a search field at the top.'], whenNot: ['A menu under a button: use MenuButton.'], keyboard: [['Up, Down, Home, End', 'Move through the rows; from the filter field, Down goes to the first row left.'], ['Escape', 'Close the menu (a flyout closes on its own first).'], ['A character (with `filter`)', 'Goes into the filter field; Enter there picks the first row left.']], demos: [{ id: 'context-menu', title: 'Right-click' }, { id: 'context-menu-filter', title: 'An Add menu to search', note: 'With `filter`, the field has the focus as the menu opens; rows whose label and `keywords` do not hold every word typed go, a SubMenu’s rows show in place under its label, a group with nothing left hides, and nothing left says so. `holdFocus` takes the focus back from an editor’s text field that grabs it while the menu is open.' }, { id: 'context-menu-anchored', title: 'Opened from an element, beside it', note: 'With `anchor` (an element, a ref or a rectangle) in place of `at`, the menu opens on `side` of it at `align`, `offset` px away, flipping without room, as tall as the room it has, and follows the anchor as the page scrolls. A press on the anchor element is not outside (`anchorInside`), so the button’s own click closes it. `portal` draws it at the end of the page; `firstFocus="checked"` opens it at the checked row and `typeAhead` jumps by letters.' }, { id: 'context-menu-submenu', title: 'A row that opens another menu', note: 'A MenuItem with submenu draws a chevron at its trailing edge and tells assistive technology it opens a menu. A click, Enter, Space or Right closes this menu and calls onSelect, which opens the next one at the same point; a disabled row dims its chevron too. For a flyout beside the row, use SubMenu.' }, { id: 'menu-focus-defaults', title: 'A canvas kit’s menus', note: '`MenuFocusDefaults` gives every ContextMenu inside it the `holdFocus` and `returnFocus` it does not give itself: here the canvas’s hidden text field.' }], api: ['ContextMenu', 'MenuFocusDefaults'] },
  { id: 'dialog', title: 'Dialog', category: 'Menus and overlays', summary: 'A modal (or modeless) dialog with a title, content, and actions, on the layer stack: Escape closes the newest open dialog, after any menu or popover open above it.', when: ['A short task that needs values before it runs.', 'An editor’s modeless window (Find and replace, Keyboard shortcuts): `modal={false}` with `escapeFrom="anywhere"`, a close button, a fold to its title band.'], whenNot: ['Long forms: use a panel or a page.', 'Resizable windows with stored places: use FloatingPanels.'], implements: '`KitCommon 1.0`: CM-S5 (buttons right-aligned, Cancel before the primary button).', demos: [{ id: 'dialog', title: 'Image size' }, { id: 'dialog-from-modal', title: 'In place of a Modal', note: 'A kit moving from Modal: render the Dialog while it is open (no `open` prop); `width` in place of `size`; `dismissible={false}` in place of ModalContent’s; `description` in place of ModalDescription; `takeFocus` and `returnFocus` (a function puts the keyboard back in the document) in place of `onOpenAutoFocus` and `onCloseAutoFocus`; `closeButton` with `closeDisabled` in place of ModalCloseButton; `panelProps` for handlers on the panel. The body scrolls between the title and the buttons, as a `fixed` modal’s.' }, { id: 'dialog-window', title: 'A modeless editor window', note: '`closeButton` and `foldable` draw a close and a fold button in the title band (`${testId}-close`, `${testId}-fold`); `width` sets its content’s width without the 560 px cap; `placement="bottom"` puts it along the window’s bottom edge; `actions` may be left out. `escapeFrom="anywhere"` lets it take Escape while the canvas has the keyboard (by default a modeless dialog takes it only from inside or from nowhere); `portal` draws it at the end of the page.' }, { id: 'dialog-focus', title: 'A dialog that takes the keyboard', note: '`takeFocus` (a selector, or `true` for the first control) moves the keyboard into the dialog as it opens and back to the button as it closes; a modal one keeps Tab inside it.' }], api: ['Dialog'] },
  { id: 'preview-dialog', title: 'PreviewDialog', category: 'Menus and overlays', summary: 'A dialog whose values preview live in the document: the kit supplies begin, update and end.', when: ['Filters and adjustments (blur, levels) people tune by eye.'], demos: [{ id: 'preview-dialog', title: 'A filter' }], api: ['PreviewDialog'] },
  {
    id: 'properties-dialog',
    title: 'PropertiesDialog',
    category: 'Menus and overlays',
    summary: 'File ▸ Properties…: the facts of the file as read-only rows, the metadata a person may change as fields, and Cancel then Save.',
    implements: '`KitCommon 1.0`: CM-S10, CM-S5.',
    when: ['The last row of every kit’s File menu, over the kit’s `file.properties` command.'],
    demos: [{ id: 'properties-dialog', title: 'Facts and metadata', note: 'Without `fields` (or `onSave`) the dialog only shows the facts, with one Close button. `error` shows a failure to save inside the dialog.' }],
    keyboard: [
      ['Enter', 'In a one-line field: Save.'],
      ['Escape', 'Cancel.'],
    ],
    api: ['PropertiesDialog'],
  },
  {
    id: 'export-dialog',
    title: 'ExportDialog',
    category: 'Menus and overlays',
    summary: 'The one export dialog of every kit: format, scope, the format’s options and destination, a preview beside them, and Cancel then Export; it shows progress, Stop, and a failure inside it.',
    implements: '`KitCommon 1.0`: CM-F7, CM-F8, CM-F11 (Choose… only with the host’s save dialog), CM-F12 (the failure inside the dialog), CM-F13, CM-F14, CM-S5.',
    when: ['File ▸ Export… and the editor frame’s export button: a form over the kit’s `file.export` command, whose values are its parameters by name.'],
    whenNot: ['Save a Copy and Save As: they write the kit’s own format and belong to the host.', 'A filter people tune by eye: use PreviewDialog.'],
    demos: [
      { id: 'export-dialog', title: 'Formats, scopes and options', note: 'Up to six formats show as a segmented choice, more as a drop-down; up to four scopes likewise. A field with `formats` shows only for those formats. `scale` draws 1×, 2×, 3× and Custom, and with `ppi` a Resolution field linked to it. Remembering the last values and writing the file are the SDK’s (`useExport`).' },
      { id: 'export-dialog-fields', title: 'Text, an optional check box, and fields by scope', note: '`text` takes free text with `options` as suggestions. A `boolean` with `optional` may stay unset: while `value` has no entry the box is mixed, with `unsetLabel` (“Document default”) beside it, and the key is absent from `value`; a click goes unset → on → off → unset. Any field shows its `default` while `value` has none (a `scale` that defaults to 2× shows 2×). `fields` may be a function of the values and the scope.' },
      { id: 'export-dialog-queue', title: 'A size, a clearable number, a starting scope and a kit button', note: '`defaultScope` chooses the scope at first while the dialog holds it (the selection, when there is one). `extraActions` draws the kit’s buttons before Cancel, given `{ format, scope, fields }` (the values). A `number` with `clearable` may be emptied: the key leaves the value (“use the default”) and the `default` shows greyed. `size` is width × height in pixels (`widthName`, `heightName`) with Keep proportions. Each control of a scale row has its own test id: `${testId}-field-${name}-${preset}`, `-custom` (the Custom button), `-custom-input`, `-ppi-input`. While an export runs, the first Escape calls `onStop` and the second closes the dialog.' },
      { id: 'export-dialog-running', title: 'Progress, Stop and a failure', note: '`state` is `running` with a fraction and a phrase, or `error` with a reason (“Export failed: {reason}”). Stop shows only with `onStop`; Cancel and Escape wait while an export runs. `preview` draws on the left with the result’s pixel and byte size.' },
    ],
    keyboard: [
      ['Enter', 'In a one-line field: Export, once the field has committed its value.'],
      ['Escape', 'Cancel. While an export runs: the first Escape stops it (`onStop`), the second closes the dialog.'],
    ],
    api: ['ExportDialog'],
  },
  { id: 'toast', title: 'Toast', category: 'Menus and overlays', summary: 'A short notice at the top. Render Toaster once; call toast() or toast.success(), .error(), .loading(), .promise() anywhere, with an id to replace a notice and an action button.', demos: [{ id: 'toast', title: 'Levels' }, { id: 'toast-options', title: 'Actions, promises, sticky notices' }, { id: 'toast-placement', title: 'Placement and one at a time', note: '`toast.configure({ placement, offset, single, testId, closeButton })` sets them for every Toaster, including one an editor frame mounts that the kit cannot pass props to; a Toaster’s own props win. `single` lets a new notice replace the one showing.' }], api: ['Toaster'] },
  { id: 'modal', title: 'Modal', category: 'Menus and overlays', summary: 'A composable modal dialog for host apps: header, content, footer; it traps focus and closes on Escape or an outside press.', when: ['Confirming details or collecting a few values in an app (rename, share, create).'], whenNot: ['A kit tool’s settings: use Dialog.', 'Editing beside the work: use Sheet.'], demos: [{ id: 'modal', title: 'Rename' }, { id: 'modal-fixed', title: 'A long dialog', note: 'With `fixed` the header and footer stay put and ModalBody scrolls; a ModalCloseButton of your own can be disabled while work runs.' }, { id: 'modal-menu', title: 'A colour menu opened inside a modal', note: 'A MenuButton or ContextMenu inside a modal draws its menu at the end of the page even without `portal` (ModalContent holds its content in `PortalLayers`), out of the modal’s transformed and scrolling box, and counted inside the modal’s focus trap: the keyboard stays in the menu, a press in it does not close the modal, and Escape closes the menu first. `portal={false}` keeps a menu inside. A Popover opened from a menu at the end of the page stacks above that menu.' }], api: ['Modal', 'ModalContent', 'ModalHeader', 'ModalTitle', 'ModalDescription', 'ModalBody', 'ModalFooter', 'ModalCloseButton'] },
  { id: 'tooltip', title: 'Tooltip', category: 'Menus and overlays', summary: 'A short label shown on hover or keyboard focus, for an icon or a status that needs a word.', when: ['Naming an icon-only control.', 'Explaining a status mark (an error in a cell).'], whenNot: ['Anything the person must read to act: put it on the page.'], demos: [{ id: 'tooltip', title: 'Icon and button' }], api: ['Tooltip', 'TooltipProvider', 'TooltipContent'] },
  { id: 'popover', title: 'Popover', category: 'Menus and overlays', summary: 'Floating content anchored to a trigger, positioned to stay on screen: filters, pickers, small forms.', when: ['Filter, sort, and group controls of a table.', 'A picker under a button.'], whenNot: ['A list of commands: use MenuButton.'], demos: [{ id: 'popover', title: 'A filter' }, { id: 'popover-keep-focus', title: 'Beside an anchor, the keyboard left where it was', note: '`keepFocus` leaves the focus where it is as the popover opens and closes (an editor’s canvas keeps the keyboard). With `anchorInside`, a press on the `PopoverAnchor` is not outside, so the anchor’s own click closes the popover rather than the press closing it and the click opening it again. A menu or kit window opened above the popover takes Escape and its own presses first (the layer stack).' }], api: ['Popover', 'PopoverContent', 'PopoverAnchor'] },
  { id: 'sheet', title: 'Sheet', category: 'Menus and overlays', summary: 'A panel that slides in from the right to edit one thing beside the work, guarding unsaved changes; from the left, it holds an app’s navigation on a phone.', when: ['Editing a record’s field, a connection, a rule.'], whenNot: ['A quick question: use Modal or Confirm.'], demos: [{ id: 'sheet', title: 'Edit a field', note: 'With unsaved changes, Escape, the backdrop, and the close button ask first. Once it has slid in the panel has no transform, so a MenuButton inside it opens under its button without `portal`. `actions` sit in the header before the close button (`${testId}-actions`); `className` goes on the panel.' }, { id: 'sheet-beside', title: 'A record’s drawer beside a table', note: '`modal={false}`: no backdrop or dimming, the page behind stays usable, Tab goes on out of it, and Escape pressed in it closes it (Escape on the page stays the page’s); it still takes the focus as it opens and gives it back. `within="container"` places it in its nearest positioned ancestor.' }], api: ['Sheet'] },
  { id: 'confirm', title: 'Confirm', category: 'Menus and overlays', summary: '`useConfirm()` asks a yes-or-no question and resolves a promise; asks queue one at a time.', when: ['Before deleting or discarding.'], sections: [{ heading: 'It needs ConfirmProvider', body: ['`useConfirm()` works only under a `ConfirmProvider`: outside one it throws. Render one provider near the root of the page, once. In a kit editor the Kition SDK’s editor frame (`EditorFrame` of `@kition/sdk/editor`) renders it around the kit, so a kit calls `useConfirm()` without a provider of its own.'] }], whenNot: ['Questions with more than two answers: use Modal.'], demos: [{ id: 'confirm', title: 'Delete', note: 'A danger confirm puts focus on Cancel.' }], api: ['ConfirmProvider'] },
  { id: 'command', title: 'Command', category: 'Menus and overlays', summary: 'A searchable list of commands or choices: type to filter, arrows and Enter to pick.', when: ['A command palette, a searchable picker inside a popover.'], whenNot: ['A list driven from a field or a document that is not part of it (a slash menu at the caret, a palette with its own field and groups): use SuggestionList.'], demos: [{ id: 'command', title: 'A command palette' }], api: ['Command', 'CommandInput', 'CommandList', 'CommandEmpty', 'CommandGroup', 'CommandItem', 'CommandSeparator', 'CommandShortcut'] },
  {
    id: 'layers',
    title: 'Layer stack and AnchoredPanel',
    category: 'Menus and overlays',
    summary: 'One stack of floating layers for the page: Tessera’s menus, popovers, drop panels, dialogs and sheets, and a kit’s own windows (`useLayer`), so Escape and an outside press go to the topmost layer first; AnchoredPanel is a panel opened beside an element.',
    when: ['A kit’s own floating window or popup that should close on Escape after the menus opened over it, and before what lies under it: `useLayer`.', 'A picker, a settings panel or an options panel beside a button or a point, that is not a menu: AnchoredPanel.', 'Placing a layer of your own beside an anchor: `placeLayer`, or `useAnchoredPlacement(open, anchor, ref, placement)`, which places it again as it resizes and the page scrolls; drawing it out of a transformed container: `LayerPortal`.'],
    whenNot: ['A list of commands under a button: use MenuButton.', 'A panel inside the ribbon’s flow (a one-row ribbon group’s More): use DropPanel.'],
    sections: [
      {
        heading: 'How the stack decides',
        body: [
          'Every layer registers while it is open, in the order it opened. Escape goes to the topmost layer that takes it, and to it alone. With the focus inside that layer its own controls hear the key first: a field that puts its text back and prevents the default keeps it. With the focus elsewhere (an editor’s canvas, a layer below) the topmost layer takes it before the page does; a control that takes Escape for itself on the window during a drag still hears it first.',
          'A press closes every layer it is outside of, counting the layers opened above a layer as inside it (a press in a menu opened from a popover does not close the popover) and a layer’s `inside` elements (the button that opened it).',
          'Radix-based layers (Popover, Modal) are on the stack too: a Tessera layer above them takes Escape and its presses first. A layer drawn with `LayerPortal` (a menu or dialog with `portal`, an AnchoredPanel) sits above the editor’s own windows (`--kui-z-layer`, 1000 by default) and counts as part of a Modal’s focus trap.',
        ],
        code: "const box = useRef<HTMLDivElement>(null)\nuseLayer(open, box, { onEscape: close, onPressOutside: close, inside: () => [button.current] })",
      },
    ],
    demos: [
      { id: 'anchored-panel', title: 'Type settings beside a button', note: 'AnchoredPanel opens on `side` of its anchor at `align`, flipping without room, drawn at the end of the page. It leaves the keyboard where it is (`takeFocus` moves it in and back). A press on the anchor is the anchor’s; Escape closes a menu opened from the panel first, then the panel. An Escape pressed in the panel closes it there, before the editor’s frame around it (in the component tree) can take the key; `ownKeys` keeps every key in it. `initialFocus` (a ref or a selector) takes the focus once the panel is placed and shown, where `autoFocus` inside could not. A kit’s own window gets the same from `useLayer`: put the handle’s `onKeyDown` on its element; `isTopFor(\'escape\' | \'press\')` says whether it is the topmost layer taking either.' },
      { id: 'use-layer', title: 'A kit’s own window on the stack', note: '`useLayer(open, ref, { onEscape, onPressOutside, inside, escapeFrom })` registers it; it answers `isTop()`.' },
    ],
    api: ['AnchoredPanel', 'LayerPortal', 'PortalLayers'],
  },
  { id: 'drop-panel', title: 'DropPanel', category: 'Menus and overlays', summary: 'A popover anchored to an element, closing on a press outside or Escape, and after a choice made in it.', when: ['A few settings or a group of buttons under a button: a one-row ribbon group’s More panel, a collapsed ribbon group.'], whenNot: ['A list of actions: use MenuButton.', 'A form that needs OK and Cancel: use Dialog.'], demos: [{ id: 'drop-panel', title: 'A setting under a button' }, { id: 'drop-panel-choice', title: 'A choice closes it', note: 'A command, tool or host button in the panel closes it, and so does a click on an element marked `data-closes-panel`. A choice the panel cannot see as a press (a row of a menu inside it, a click that waits for a double-click) calls the function `useDropPanelClose()` returns; it is null outside a panel.' }], api: ['DropPanel'] },

  // Editor chrome
  { id: 'scrollbar', title: 'Scrollbar', category: 'Editor chrome', summary: 'A persistent scrollbar for a virtual document viewport, with a proportional thumb, dragging, track clicks and keyboard navigation.', when: ['A canvas pans through a bounded document instead of scrolling DOM content.'], whenNot: ['An ordinary DOM list: use native overflow scrolling.'], demos: [{ id: 'scrollbar', title: 'Page sections' }], api: ['Scrollbar'] },
  { id: 'ribbon', title: 'Ribbon', category: 'Editor chrome', summary: 'Office-style command groups: large and small buttons, stacks, rows, and swatches; a ribbon too wide for its window gives way in steps (RibbonFit): small buttons, icons alone, then groups collapsed to one button each.', when: ['A kit’s Home, Insert, Format tabs.'], demos: [{ id: 'ribbon', title: 'Home tab', note: 'Give each group an icon: it is the button the group collapses to when the ribbon has no room.' }, { id: 'ribbon-split', title: 'Split buttons', note: 'RibbonSplit holds the main button and a RibbonSplitArrow: beside a small button, below a large one.' }, { id: 'ribbon-dropdown', title: 'A button that opens a panel', note: '`dropdown` draws a chevron beside a large button’s icon (as a collapsed group’s button) or after a small button’s label; give it `aria-haspopup` and `aria-expanded`.' }, { id: 'ribbon-group-panel', title: 'A group in a kit’s own drop-down', note: '`RibbonGroupPanel` draws a group’s content whole, at full size, with its name under it, as a one-row ribbon’s chevron does: for a drop-down the kit opens itself.' }], api: ['RibbonGroup', 'RibbonButton', 'RibbonSplit', 'RibbonSplitArrow', 'RibbonStack', 'RibbonRow', 'RibbonItem', 'RibbonGroupPanel'] },
  { id: 'overflow-strip', title: 'OverflowStrip', category: 'Editor chrome', summary: 'A row that scrolls sideways when it does not fit: the cut edge fades, and a button there scrolls.', when: ['A ribbon’s groups or a tool’s options bar in a narrow window.'], whenNot: ['Vertical lists: let the panel scroll.'], demos: [{ id: 'overflow-strip', title: 'Options bar', note: 'The row is wider than its box; use the arrows at the faded edges.' }], api: ['OverflowStrip'] },
  { id: 'status-bar', title: 'StatusBar', category: 'Editor chrome', summary: 'The bottom bar: document facts on the left, zoom on the right.', implements: '`KitCommon 1.0`: CM-S2 (ZoomControl with `menu`, at the right end of the status bar), CM-S3.', demos: [{ id: 'status-bar', title: 'Zoom' }, { id: 'zoom-menu', title: 'The percentage as a field with its menu', note: '`menu` makes the percentage a field: a typed value and Enter zooms to it (`150`, `150%`), Escape puts it back; its arrow opens Fit (with `onFit`), Fit Width (with `onFitWidth`), Actual Size (`onActualSize`, else 100%) and `presets`. The keys Mod+0, Mod+1, Mod+= and Mod+- are the editor frame’s. `min` and `max` (10% and 400% by default) bound zoom in, zoom out, the slider and a typed zoom, and the presets listed; `step` is how zoom in and zoom out go (`ratio` ×1.25, `tens`, or a function). A press on the percentage selects it, and the selection stays through that press’s mouseup (where WebKit would put the caret); a second click places the caret. After Enter in the percentage the field lets the keyboard go and `returnFocus` gives it back to the canvas. `testIds` names single parts (`out`, `in`, `slider`, `value`, `menu`). `sliderMin` and `sliderMax` give the slider ends of its own (10% to 400% on the slider while 1% to 6400% may be typed); `sliderWidth` its width.' }, { id: 'zoom-control', title: 'Zoom in steps of 10%, a menu on the percentage', note: '`step="tens"` goes to the next multiple of 10%; without `onFit` there is no Fit; `renderValue` draws the percentage (here a menu of presets); `testId` names each part. Zoom out and zoom in draw Tessera’s Minus and Plus icons (`icons` gives others).' }, { id: 'zoom-office', title: 'An office status bar’s zoom row', note: '`parts` says which parts show and in which order, with the kit’s own between them: here 1:1, Fit Page (`fitIcon` draws it as an icon), Fit Width, a percent field with its menu (`renderValue`), −, the slider (`sliderWidth`) and +.' }], api: ['StatusBar', 'StatusSpacer', 'ZoomControl'] },
  {
    id: 'find-bar',
    title: 'FindBar',
    category: 'Editor chrome',
    summary: 'Find and replace at the top right of the content: the find field, the match count, previous and next, Match Case and Whole Word, and a Replace row that opens on demand.',
    implements: '`KitCommon 1.0`: CM-S7 (the keys Mod+F, Mod+Alt+F and Ctrl+H are the editor frame’s).',
    when: ['A kit with text: the parameters of `edit.find` and `edit.replace` (`text`, `replacement`, `matchCase`, `wholeWord`, `all`) are its values.'],
    demos: [{ id: 'find-bar', title: 'Find and replace', note: 'Place it inside the content’s positioned box. With `onReplace` or `onReplaceAll` the bar has a toggle for its Replace row; `replaceOpen` holds it open (Mod+Alt+F). `count` and `current` say “3 of 12”, or “No results”.' },
      { id: 'find-bar-history', title: 'History, keys and focus for the caller', note: '`history` (oldest first, kept by the caller) is recalled with Up and Down in the find field. `onKeyDown` sees the keys of both fields first; a key it prevents is not the bar’s. `handleRef` gives `focus()` (the query selected, for Mod+F again) and `focusReplace()`; `inputRef` the find field; `selectOnFocus` selects the query whenever the field takes the keyboard. Enter while an input method composes does not step. The bar keeps no text of its own: a `query` the caller sets (empty, as it opens) is what the field shows.' },
    ],
    keyboard: [
      ['Enter', 'In the find field: the next match. In the Replace field: Replace.'],
      ['Shift+Enter', 'The previous match.'],
      ['Up, Down', 'In the find field, with `history`: an earlier or a later query.'],
      ['Alt+Enter', 'In the Replace field: Replace All.'],
      ['Escape', 'Closes the bar.'],
    ],
    api: ['FindBar'],
  },
  {
    id: 'comments-panel',
    title: 'CommentsPanel',
    category: 'Editor chrome',
    summary: 'The list of comment threads on the right: “Comments” and the count, a filter (open, resolved, all), previous and next, compact threads with the selected one whole, and an empty state with New Comment.',
    implements: '`KitCommon 1.0`: CM-C3 (the anchor), CM-C4 (a thread whose place is gone keeps its quote and label), CM-C10, CM-C11, CM-S9.',
    when: ['A kit’s comments, toggled by the editor frame’s comments button (`view.comments`); the kit runs the `comment.*` commands from its callbacks.'],
    demos: [
      { id: 'comments-panel', title: 'Threads', note: 'A thread pressed, Previous and Next call `onSelect`: the kit selects the thread and shows its anchor (`comment.goto`). `isOrphaned` marks a thread whose place was deleted. `newThread` shows a field for a thread at an anchor the kit chose. The panel lists all threads at first (`defaultFilter`), so a file whose threads are all resolved does not look empty. A thread selected from outside (its marker pressed, `comment.goto`) scrolls into view, and if the filter hides it the filter turns to All (`onFilterChange` hears it).' },
      { id: 'comments-panel-policy', title: 'Who may edit and delete, and the kit’s own actions', note: '`canEdit` and `canDelete` decide per comment (own comments only by default). `threadActions` draws the kit’s buttons in a thread’s action row after Resolve; `threadMenu` gives `MenuItem`s for a right-click on the thread and for its More button. `onActivate` runs on a double-click on a thread row (with the comment, on one of its comments) and on Enter while the row has the keyboard (it then takes Tab); without it a double-click does nothing. CommentThread takes the same props.' },
      { id: 'comments-panel-filters', title: 'Mine, Unread, a sort and a search', note: 'Off unless asked for, so a panel given none of them looks as before. `filters` names the filter buttons and their order (`open`, `resolved`, `all`, `mine`: the threads `me` wrote in, `unread`: those in `unreadIds`). `sort` shows a choice between the document’s order (as `threads` comes) and newest first, starting at its value; `onSortChange` lets the kit hold it. `searchable` adds a field over the comments’ text and their authors’ names.' },
      { id: 'comments-panel-empty', title: 'No comments yet' },
    ],
    api: ['CommentsPanel'],
  },
  {
    id: 'comment-thread',
    title: 'CommentThread and CommentComposer',
    category: 'Editor chrome',
    summary: 'A comment thread: each comment’s author, time and text, the replies and a reply field; reply, edit and delete the person’s own comments, resolve and reopen.',
    implements: '`KitCommon 1.0`: CM-C5 (the author’s name as the host gives it), CM-C9, CM-C11 (mentions and reactions only with `people`).',
    when: ['Beside a marker when it is pressed, and (compact) in CommentsPanel.'],
    demos: [{ id: 'comment-thread', title: 'A thread beside its marker', note: 'Enter breaks the line; Mod+Enter or the Send button sends; Escape cancels (and closes the thread). With `people`, `renderMentions` draws beside the reply field and `renderReactions` under each comment; `onActivate` runs on a double-click on the thread or a comment, and on Enter while the thread has the keyboard.' }],
    keyboard: [
      ['Enter', 'Breaks the line.'],
      ['Mod+Enter', 'Sends the reply (or saves an edit), as the Send button does.'],
      ['Escape', 'Closes the thread (`onClose`); in an edit, leaves the edit.'],
    ],
    api: ['CommentThread', 'CommentComposer'],
  },
  {
    id: 'comment-marker',
    title: 'CommentMarker',
    category: 'Editor chrome',
    summary: 'The mark of a comment on the content, by the anchor’s kind: a pin with an initial or a count, a tint with a flag for text, a corner triangle for a cell.',
    implements: '`KitCommon 1.0`: CM-C8 (and CM-C9: a press opens the thread).',
    whenNot: ['Markup a file format draws itself (a page archive’s highlight): it keeps its own look.', 'Resolved threads, unless the person chose to show them.'],
    demos: [
      { id: 'comment-marker', title: 'Pin, range and cell' },
      { id: 'comment-marker-thread', title: 'The thread beside a range over several lines', note: '`rects` (the kit’s rectangles, already in the coordinates of its overlay) draws one tint per line and the flag at the first one’s start, each placed absolutely in the nearest positioned box. `renderThread` opens the thread in a popover anchored beside the marker on a press (`close` closes it; `threadOpen` and `onThreadOpenChange` let the kit hold it), as well as calling `onPress`.' },
    ],
    api: ['CommentMarker'],
  },
  { id: 'reference-point-picker', title: 'ReferencePointPicker', category: 'Editor chrome', summary: 'Nine points of a box (corners, the middles of its sides, its centre) to place and transform from, one chosen.', when: ['Beside X, Y, W and H in a transform panel or a Move and Scale dialog: which point the numbers are of.'], whenNot: ['A choice of alignment that applies at once (align left, centre): use Segmented.'], keyboard: [['Left, Right, Up, Down', 'Choose the next point that way, within the box.'], ['Home, End', 'Choose the top left or the bottom right point.']], demos: [{ id: 'reference-point-picker', title: 'X and Y of the point chosen', note: 'A radio group: each point a `radio` (`aria-checked`), named by Tessera (“Top left”, “Center”) or `pointLabel`, its test id `${testId}-${point}`; points go row by row, 0 top left to 8 bottom right. `size` sets a point’s size, `tooltip="none"` leaves the tooltips to the kit.' }], api: ['ReferencePointPicker'] },
  { id: 'table-size-picker', title: 'TableSizePicker', category: 'Editor chrome', summary: 'Pick a table size by hovering a grid.', keyboard: [['Arrows (with keys)', 'Move between cells, lighting the cells up to the focused one.'], ['Enter, Space', 'Insert the table of the focused size.']], demos: [{ id: 'table-size-picker', title: 'Insert a table' }, { id: 'table-size-picker-keys', title: 'In a menu, by the keys', note: 'With `keys` the arrows move between cells and a focused cell lights the grid as the pointer does; `cellRole="menuitem"` names the cells as menu items; `testId` names the cells `${testId}-${row}x${column}`. Every cell carries `data-cell` (`3x4`).' }, { id: 'table-size-picker-lit', title: 'A named size label, lit cells, a cell size', note: '`labelTestId` and `labelClassName` name and style the size label; `cellMark="lit"` marks only the lit cells, with `data-lit` (in place of `data-on` on every cell); `cellSize` sets the cells’ size (16px by default).' }], api: ['TableSizePicker'] },
  {
    id: 'gallery',
    title: 'Gallery',
    category: 'Editor chrome',
    summary: 'A grid of cells to pick one from, each a character, an icon or a preview: a symbol table, a shape gallery, table styles or layout thumbnails.',
    when: ['A Symbol dialog’s characters, a special-character list as cells, a shapes gallery in a ribbon menu.', 'Style or layout thumbnails, with a corner action that deletes the kit’s own (`removable`) and a mark on the default one.'],
    whenNot: ['Rows of text to select: use ListBox.', 'Colours: use ColorGrid.', 'A table’s rows and columns: use TableSizePicker.'],
    keyboard: [
      ['Left, Right, Up, Down', 'Move between cells (across a row, and down a column of `columns`, or of what the grid drew); a disabled cell is passed over. With `group`, past the edge into the next or previous gallery of the group, at the same column.'],
      ['Escape (during a pointer drag)', 'Cancel the drag.'],
      ['Home, End', 'The first and the last cell.'],
      ['Enter, Space', 'Pick the cell.'],
      ['Delete, Backspace', 'Remove a `removable` cell (`onRemove`).'],
      ['Context Menu, Shift+F10', 'The kit’s menu for the cell (`onContextMenu`).'],
    ],
    demos: [
      { id: 'gallery', title: 'A symbol table', note: 'One tab stop, on the selected cell or the first; a click or Enter picks (`onPick`), a double-click inserts (`onActivate`), a right-click opens the kit’s menu, not the browser’s. Each cell is named by its `label` (also its tooltip, unless `title` or `tooltip="none"`), with its `testId` and `data-*`.' },
      { id: 'gallery-cards', title: 'Template cards with their own buttons, filling the row', note: '`cell="card"` makes each cell a focusable card whose content holds its own buttons: the item’s `body` under its preview, its `actions` over the preview while the card is hovered or holds the focus. A press on those buttons is theirs; a click, Enter or Space on the card picks it. `cellSize` and `gap` take CSS lengths (`height: \'auto\'` for cards as tall as their content), and `fill` stretches the cells to fill each row.' },
      { id: 'gallery-groups-drag', title: 'Shape groups as one grid, pages dragged into order', note: 'Galleries with the same `group` are one grid for the arrows. `selected` takes several keys (the kit picks with Shift and Ctrl/Cmd from `onPick`’s event). `pointerDrag` drags the selection (or the pressed cell) to a place before or after a cell, which `resolveDrop` and `canDrop` may change or refuse; `live` moves the other cells aside, `preview` draws a copy under the pointer and `scrollDelay` waits at an edge before it scrolls.' },
      { id: 'gallery-thumbnails', title: 'Table styles in a menu, one of the kit’s own to delete', note: '`preview` draws anything in a cell of `cellSize`; `cellRole="button"` makes cells toggle buttons (`aria-pressed`), `menuitem` menu rows. The corner action of a `removable` cell is its own button, which does not close the menu; a pick does.' },
      { id: 'gallery-clips', title: 'Clips of their own shape, dragged out', note: '`flow` gives each cell its item’s `width`; `onDragStart` makes the cells draggable with the platform’s drag and drop, carrying the selection.'},
      { id: 'gallery-windowed', title: 'Two thousand pages', note: '`virtual` draws only the rows in view: give the gallery a height, and a `cellSize` and `gap` in px.' }, { id: 'gallery-icon-view', title: 'A project panel’s icon view', note: '`keepFocus` picks on a press but leaves the keyboard where it was (with platform drags it is given back), `keys={false}` leaves the arrows to the editor, `cellDrop` makes cells drop targets of the platform’s drag and drop (`data-drop="inside"`), `onRangeChange` says which cells are drawn, and `handle.scrollTo` brings one into view. `onKeyDown` and `onNavigate` hear a cell’s keys first and the arrows’ moves; `pointerDrag.onMove` follows a drag outside the gallery; `resolveDrop` may answer `inside`.' },
    ],
    api: ['Gallery'],
  },
  { id: 'panel-parts', title: 'Panel parts', category: 'Editor chrome', summary: 'Pieces of list panels: visibility eyes, in-place rename, footers, thumbnails.', when: ['Layers, tracks, pages panels.'], whenNot: ['The list itself, its selection, keys and drops: use ListBox or TreeView (which rename with RenameField).'], demos: [{ id: 'panel-parts', title: 'A layer row' }, { id: 'panel-section', title: 'Buttons above a panel’s header, an inspector’s sections', note: 'Panel’s `top` draws content above its header (the buttons choosing what it shows) and `headerProps` puts attributes on the header. PanelSection is an inspector’s section: a 40px header with its title, `extra` beside it and icon `actions` at its end, over its fields; an `empty` section’s title is muted and a press on its header runs `onEmptyPress`.' }, { id: 'panel-actions', title: 'A panel with header actions, a search above its body and a footer', note: 'Panel takes `actions` at its header’s end, `before` and `after` outside its scrolling body (a search field, a footer), `bodyProps` on the body (a list’s `role`, `tabIndex`, handlers, `data-*`) and `bodyRef`; `className`, `aria-label`, `data-*` and `style` go on the panel itself; `width` takes any CSS width, and without `side` it draws no border.' }, { id: 'panel-parts-eyes', title: 'Eyes named as their hidden state, a sweep as one step', note: '`off="icon"` draws the crossed eye (and a lock’s open padlock under the pointer) while off; `role="switch"` with `checkedWhen="off"` names the eye as Hidden; `tooltip="none"`, `disabled`; `sweep.rows` finds the eye in the row under the pointer and `sweep.onEnd` hears the whole sweep once.' }], api: ['EyeButton', 'RenameField', 'PanelFooter', 'Thumbnail', 'Panel', 'PanelSection'] },

  // Workspace
  { id: 'workspace-layout', title: 'WorkspaceLayout', category: 'Workspace', summary: 'Split, tabbed, resizable panels in a tree, as video and photo editors lay out their workspaces.', demos: [{ id: 'workspace-layout', title: 'Editing workspace', note: 'Drag the gutters; drag tabs between groups.' }], api: ['WorkspaceLayout'] },
  { id: 'dock-area', title: 'DockArea', category: 'Workspace', summary: 'A column of collapsible, resizable panel groups, remembered per kit.', demos: [{ id: 'dock-area', title: 'Right dock' }, { id: 'dock-columns', title: 'Columns', note: 'Each group stands in its `column`; the handle between two columns resizes the column before it (drag, or Left and Right), remembered per kit.' }, { id: 'dock-strip', title: 'Folded from the strip', note: '`stripCollapses`: a click on a group’s open tab, or on the empty part of its strip, folds the group or opens it again.' }], api: ['DockArea'] },
  { id: 'floating-panels', title: 'FloatingPanels', category: 'Workspace', summary: 'Movable, resizable windows over the workspace, remembered per kit.', demos: [{ id: 'floating-panels', title: 'A floating bin' }], api: ['FloatingPanels'] },

  // Color
  { id: 'color-swatches', title: 'SwatchButton and ColorGrid', category: 'Color', summary: 'A button that is a colour sample and opens something to change it, and a grid of swatches to pick from, the chosen one marked.', when: ['A colour property in a panel that opens a ColorPicker (SwatchButton in a PopoverTrigger).', 'The colours of a colour menu (ColorGrid).'], whenNot: ['Editing the colour in place: use ColorPicker.', 'A ribbon button that applies a colour: use a RibbonButton with `swatch`, in a RibbonSplit, and a ColorMenu under its arrow.'], demos: [{ id: 'swatch-button', title: 'A colour well', note: 'Alone it is a square sample (give it an aria-label); with a label, the sample before the text; `null` draws no colour.' }, { id: 'swatch-toggle', title: 'Colours toggled on and off', note: 'With `pressed` the button is a toggle: filled while on, only its outline in the colour while off. `4xs` (16px) and `5xs` (14px) are boxes below the control scale.' }, { id: 'color-grid', title: 'Named swatches, the chosen one marked', note: 'Swatches given as `{ color, label, testId }`; `selected` marks the colour chosen now. A swatch may also carry `value`, what a pick of it gives (a theme colour by name, a tint), and `data` (its `data-*` attributes); `themeSwatches` lays a theme out with its tints and shades.' }, { id: 'color-grid-columns', title: 'Columns and swatch size', note: '`columns` sets the swatches a row (10 by default) and `swatchSize` their size (18px by default); `disabled` disables every swatch.' }, { id: 'swatch-paints', title: 'Translucent colours, gradients, images, mixed paints and strokes', note: '`alpha` draws the colour over a checkerboard (`alphaSample="split"`: opaque on the left half); `paint` takes any CSS image (a gradient’s ramp, an image) over it; `mark` draws an icon in the sample; `mixed` a question mark for a selection whose paints differ; `ring` a hollow sample for a stroke.' }, { id: 'color-grid-multi', title: 'Several swatches picked, options on a double-click', note: '`onPick` gets the click event after the value, so Shift or Ctrl/Cmd can add a swatch to a multiple pick (`selected` as a test of each swatch); `onActivate` hears a double-click (the swatch’s options).' }, { id: 'color-grid-marks', title: 'Swatch marks', note: 'A swatch takes `none` (the red slash), `mixed` (a question mark), `paint` (any CSS image) and a `mark`. `label` names the grid as a group; `onMouseDown` with `preventDefault` keeps the keyboard on the canvas.' }, { id: 'paint-pair', title: 'Fill and stroke', note: '`PaintPair`: the active paint in front; a press on the one behind brings it forward, a press on the one in front opens its picker (`onOpen`). The corners swap the paints and put the defaults back.' }, { id: 'paint-pair-proxy', title: 'A proxy that opens on a double-click', note: '`openOn="double-click"`: a click only brings a square forward; `swapDisabled` and `defaultDisabled` keep the corners, dimmed, in a read-only document.' }, { id: 'color-grid-fit', title: 'As many swatches a row as fit', note: '`columns="fit"` wraps the swatches at the grid’s width (drag its corner); a swatch’s `title` is its tooltip apart from its name (`null`: none), and `markAt` puts its mark in a corner.' }], api: ['SwatchButton', 'ColorGrid', 'PaintPair'] },
  {
    id: 'color-menu',
    title: 'ColorMenu',
    category: 'Color',
    summary: 'A colour menu as office editors draw it: Automatic or No Fill, theme and standard colours, recent colours, a hex field with Apply, and More Colors.',
    when: ['The arrow of a ribbon split button that applies a colour (Font Color, Fill Color, Highlight).', 'A colour well in a dialog, inside a Popover.'],
    whenNot: ['Editing a colour continuously beside the work: use ColorPicker.', 'A few fixed swatches: use ColorGrid.'],
    demos: [
      { id: 'color-menu', title: 'Font Color and Fill Color', note: 'In a MenuButton that a RibbonSplitArrow opens. A swatch, Apply or the none row picks and closes the menu; a bad hex (`#RGB` and `#RRGGBB` read) marks the field and keeps the menu open; More Colors shows a ColorPicker in the menu’s place (or calls the kit’s own when `more` is a function). The kit keeps the recent colours.' },
      { id: 'color-menu-theme', title: 'Theme references, one grid, the system colour well', note: 'Swatches from `themeSwatches` pick a theme reference (`accent1`, or a tint `{ scheme, lumMod, lumOff }`), so a fill follows a change of theme; `selected` marks the one chosen. `hexApply="valid"` disables Apply until the field holds a colour (with `markBadHex`, the field is also marked while it holds no colour); `onBadHex` lets the kit say what is wrong in its own words. `oneGrid` draws theme and standard colours as one grid, `more="native"` the system’s colour well beside the hex field, and `testIds` renames a part.' },
    ],
    api: ['ColorMenu'],
  },
  { id: 'color-picker', title: 'ColorPicker', category: 'Color', summary: 'Saturation and brightness square, hue strip, hex and RGB fields.', keyboard: [['Arrows (on the square)', 'Change saturation (Left, Right) and brightness (Up, Down); with Shift, in larger steps.'], ['Up, Down (on the hue strip)', 'Raise or lower the hue; with Shift, in larger steps.'], ['Enter, Escape (in the hex field)', 'Commit the typed colour, or put the old one back.']], demos: [{ id: 'color-picker', title: 'Pick a colour' }], api: ['ColorPicker'] },
  { id: 'color-wheel', title: 'ColorWheel', category: 'Color', summary: 'A grading wheel with a lightness slider, as colour correction panels use.', keyboard: [['Arrows', 'Move the puck by 0.01 of the radius; with Shift, by 0.1.'], ['Home', 'Put the puck back at the centre.']], demos: [{ id: 'color-wheel', title: 'Shadows wheel' }], api: ['ColorWheel'] },
  { id: 'gradient-stops', title: 'GradientStops', category: 'Color', summary: 'A gradient’s stop bar: the gradient drawn as a bar, its colour stops as markers under it and the midpoints between them over it; the kit holds the stops.', when: ['A fill or stroke gradient in a properties panel (stops, their places, midpoints).', 'A gradient map or a ramp an effect takes.'], whenNot: ['One value along a gradient (temperature, hue): use GradientSlider.', 'The colour of the chosen stop: put a SwatchButton or ColorPicker beside the bar.'], keyboard: [['Left, Right', 'Move the focused stop or midpoint by a hundredth (Shift: a tenth).'], ['Home, End', 'Move it to the start or the end.'], ['Delete, Backspace', 'Remove the focused stop (not below minStops).'], ['Enter', 'Open the stop (onActivate).'], ['Escape (dragging)', 'Cancel the drag (onCancel).']], demos: [{ id: 'gradient-stops', title: 'A fill’s gradient', note: 'A click on the bar adds a stop; a stop drags along, or off the bar (below it) to remove it; the diamonds over the bar are midpoints. `gradientCss` draws the same gradient for a swatch.' }, { id: 'gradient-stops-design', title: 'A design tool’s gradient bar', note: '`trackAdds`: a press under the bar adds a stop there (`onAdd` returns its key) and drags it on; `removeOff="away"` and `removeDistance` take a stop off above or below the bar; `midpointRange` keeps midpoints where the engine does; `barTitle`, `data` and `uiId` mark the bar.' }], api: ['GradientStops'] },
  { id: 'gradient-slider', title: 'GradientSlider', category: 'Color', summary: 'A slider drawn over its own gradient: temperature, tint, hue.', keyboard: [['Arrows', 'Change the value by a hundredth of the soft range (Right and Up raise it); with Shift, by ten of those.'], ['Home, End', 'Go to the low or the high end of the soft range.']], demos: [{ id: 'gradient-slider', title: 'White balance' }], api: ['GradientSlider'] },
  { id: 'curve-editor', title: 'CurveEditor', category: 'Color', summary: 'Tone curves: drag points, double-click to add, with a histogram under them.', keyboard: [['Arrows (on a point)', 'Move the point by 0.01 of the range; with Shift, by 0.1.'], ['Delete, Backspace', 'Remove the point.']], demos: [{ id: 'curve-editor', title: 'An RGB curve' }], api: ['CurveEditor'] },
  { id: 'histogram', title: 'Histogram', category: 'Color', summary: 'A smoothed histogram of an image’s tones.', demos: [{ id: 'histogram', title: 'Luminance' }], api: ['Histogram'] },

  // Media and time
  { id: 'timecode-transport', title: 'Timecode and transport', category: 'Media and time', summary: 'A timecode field you can type or scrub, and the transport buttons of a player.', keyboard: [['Enter, F2', 'Start typing a time into the timecode field.'], ['Enter (while typing)', 'Commit the typed time.'], ['Escape (while typing)', 'Stop typing and keep the time.']], demos: [{ id: 'timecode-transport', title: 'A player' }], api: ['TimecodeField', 'TransportBar'] },
  { id: 'level-meter', title: 'LevelMeter', category: 'Media and time', summary: 'Audio levels with peak hold, drawn on a canvas.', demos: [{ id: 'level-meter', title: 'Stereo' }, { id: 'level-meter-bare', title: 'Bare bars, a level per channel', note: '`bare` draws only the bars, filling the box (a mixer strip’s meter). `channels` puts an element over each bar with `data-db` (dB to one decimal) and an accessible name, both kept current by the handle’s `draw` without a React render.' }], api: ['LevelMeter'] },
  { id: 'keyframe-lane', title: 'KeyframeLane', category: 'Media and time', summary: 'Keyframes on a time lane: select, drag, and their interpolation shapes.', keyboard: [['Left, Right', 'Move the selected keyframes by one frame.'], ['Escape', 'While dragging: put the keyframes back where they were.']], demos: [{ id: 'keyframe-lane', title: 'Three keyframes' }], api: ['KeyframeLane'] },

  // Integration
  { id: 'providers', title: 'Strings and elements', category: 'Integration', summary: 'What components ask of the app around them: strings (StringsProvider) and element states (ElementsProvider). Without them, components draw in English with every element shown.', demos: [{ id: 'providers', title: 'Strings and element states of your own', note: 'zh-CN strings; one group disabled, one hidden by the host.' }], api: ['StringsProvider', 'ElementsProvider', 'Element'] },
]
