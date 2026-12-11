<script lang="ts">
  import { SvelteMap } from 'svelte/reactivity';
  import TinctureRadios from './TinctureRadios.svelte';
  import {
    ARRANGEMENT_LABELS,
    DEFAULT_ARMS,
    DIVISIONS,
    DIVISION_LABELS,
    ORDINARIES,
    ORDINARY_LABELS,
    SHAPES,
    SHAPE_LABELS,
    allowedArrangements,
    allowedCounts,
    canBearCharges,
    normalize,
    type Arms,
  } from '../../lib/heraldry/model';
  import { blazon as toBlazon } from '../../lib/heraldry/blazon';
  import { RULE_EXPLANATION, tinctureWarnings } from '../../lib/heraldry/rules';
  import { renderArms } from '../../lib/heraldry/render';
  import { decodeArms, encodeArms, URL_PARAM } from '../../lib/heraldry/url-state';
  import { randomArms } from '../../lib/heraldry/random';
  import { chargeLookup, parseChargeSvg, type ChargeEntry, type ChargeSymbol } from '../../lib/heraldry/charges';
  import { download, exportCredits, exportSvg, filenameFor, svgToPng } from '../../lib/heraldry/export';
  import { cantingSuggestions, type CantingEntry } from '../../lib/heraldry/canting';
  import { TINCTURES, type Tincture } from '../../lib/heraldry/tinctures';

  interface Props {
    charges: ChargeEntry[];
    canting: CantingEntry[];
    base: string;
    /** Initial token (from the URL at build time this is empty; read on mount). */
    initial?: string;
  }

  let { charges, canting, base }: Props = $props();

  const visibleCharges = charges.filter((c) => !c.hidden);
  const lookup = chargeLookup(charges);
  const known = new Set(charges.map((c) => c.slug));
  const bySlug = new Map(charges.map((c) => [c.slug, c]));

  // ── State ──────────────────────────────────────────────
  let arms: Arms = $state(structuredClone(DEFAULT_ARMS));
  let unrestrictedOnly = $state(false);
  let cantingName = $state('');
  let status = $state('');
  let ready = $state(false);
  const symbols = new SvelteMap<string, ChargeSymbol>();

  /** Every edit goes through here, so the arms are always valid. */
  function set(edit: (draft: Arms) => void) {
    const draft = $state.snapshot(arms) as Arms;
    edit(draft);
    arms = normalize(draft);
  }

  // ── Derived ────────────────────────────────────────────
  const blazonText = $derived(toBlazon(arms, lookup));
  const warnings = $derived(tinctureWarnings(arms));
  const token = $derived(encodeArms(arms));
  const counts = $derived(allowedCounts(arms));
  const arrangements = $derived(allowedArrangements(arms));
  const credits = $derived(exportCredits(arms, charges));
  const svg = $derived(
    renderArms(arms, { idPrefix: 'live-', symbols, title: blazonText, className: 'live-shield' }),
  );
  const pickerCharges = $derived(unrestrictedOnly ? visibleCharges.filter((c) => c.unrestricted) : visibleCharges);
  const categories = $derived([...new Set(pickerCharges.map((c) => c.category))]);
  const hits = $derived(cantingSuggestions(cantingName, canting));

  function clashes(target: 'ordinary' | 'charge'): Set<Tincture> {
    const out = new Set<Tincture>();
    for (const t of TINCTURES) {
      const trial = $state.snapshot(arms) as Arms;
      if (target === 'ordinary' && trial.ordinary) trial.ordinary.tincture = t;
      else if (target === 'charge' && trial.charge) trial.charge.tincture = t;
      else continue;
      const w = tinctureWarnings(trial);
      const relevant = target === 'ordinary' ? w.slice(0, trial.ordinary ? 1 : 0) : w.slice(trial.ordinary ? 1 : 0);
      if (relevant.length) out.add(t);
    }
    return out;
  }

  // ── Effects ────────────────────────────────────────────
  // Read the URL once on mount.
  $effect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get(URL_PARAM);
    if (fromUrl) arms = decodeArms(fromUrl, known).arms;
    ready = true;
  });

  // Keep the URL in step (replaceState: no history entry per click).
  $effect(() => {
    if (!ready) return;
    const url = new URL(window.location.href);
    url.searchParams.set(URL_PARAM, token);
    history.replaceState(null, '', url);
  });

  // Fetch charge artwork when a new one is chosen.
  $effect(() => {
    const id = arms.charge?.id;
    if (!id || symbols.has(id)) return;
    const entry = bySlug.get(id);
    if (!entry) return;
    fetch(`${base}${entry.file}`)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(r.statusText))))
      .then((text) => symbols.set(id, parseChargeSvg(text)))
      .catch(() => (status = `Couldn't load the drawing for ${entry.name}.`));
  });

  // ── Actions ────────────────────────────────────────────
  function chooseCharge(slug: string | null) {
    set((a) => {
      if (!slug) a.charge = null;
      else if (a.charge) a.charge.id = slug;
      else a.charge = { id: slug, count: 1, tincture: 'or', placement: 'field', arrangement: 'default' };
    });
  }

  async function copy(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text);
      status = `${what} copied.`;
    } catch {
      status = `Couldn't copy. Select the text and copy it by hand.`;
    }
  }

  function exportFile(kind: 'svg' | 'png') {
    const used = new Map<string, ChargeSymbol>();
    if (arms.charge && symbols.has(arms.charge.id)) used.set(arms.charge.id, symbols.get(arms.charge.id)!);
    const file = exportSvg(arms, blazonText, used, credits, window.location.href);
    const name = filenameFor(blazonText);
    if (kind === 'svg') {
      download(new Blob([file], { type: 'image/svg+xml' }), `${name}.svg`);
      status = 'SVG downloaded.';
    } else {
      svgToPng(file)
        .then((png) => {
          download(png, `${name}.png`);
          status = 'PNG downloaded.';
        })
        .catch(() => (status = 'PNG export failed in this browser. Try the SVG.'));
    }
  }

  /** Draw from the charges currently in the picker, so the licence filter is respected. */
  function randomize() {
    arms = randomArms(pickerCharges.map((c) => c.slug));
    // The blazon is a live region and announces the new arms; clear any stale message.
    status = '';
  }

  function reset() {
    arms = structuredClone(DEFAULT_ARMS);
    status = 'Reset to the default arms.';
  }

  const mini = (a: Arms, prefix: string) => renderArms(a, { idPrefix: prefix }).replace('role="img"', 'aria-hidden="true" focusable="false"');
</script>

<div class="builder">
  <!-- ── Preview: shield, blazon, warnings, export ───────── -->
  <section class="preview" aria-labelledby="preview-h">
    <h2 id="preview-h" class="visually-hidden">Your arms</h2>
    <figure class="frame shield-frame">
      <p class="corner corner-tl caption">{SHAPE_LABELS[arms.shape]}</p>
      <p class="corner corner-tr caption">Live</p>
      <div class="shield">{@html svg}</div>
    </figure>

    <div class="blazon-box">
      <p class="caption caption-caps muted" id="blazon-label">Blazon</p>
      <p class="blazon" aria-live="polite" aria-labelledby="blazon-label">
        <span class="visually-hidden">Blazon: </span><span class="blazon-text">{blazonText}</span>
      </p>
      <div class="actions">
        <button type="button" class="button button--solid" onclick={randomize}>Randomize</button>
        <button type="button" class="button" onclick={() => copy(blazonText, 'Blazon')}>Copy blazon</button>
        <button type="button" class="button" onclick={() => copy(window.location.href, 'Link')}>Copy link</button>
        <button type="button" class="button" onclick={reset}>Reset</button>
      </div>
    </div>

    {#if warnings.length}
      <div class="warning" role="status">
        <p class="caption caption-caps">Rule of tincture</p>
        {#each warnings as w (w.message)}
          <p>{w.message}</p>
        {/each}
        <p class="caption muted">{RULE_EXPLANATION}</p>
      </div>
    {/if}

    <div class="export">
      <p class="caption caption-caps muted">Export</p>
      <div class="actions">
        <button type="button" class="button button--solid" onclick={() => exportFile('svg')}>Download SVG</button>
        <button type="button" class="button" onclick={() => exportFile('png')}>Download PNG</button>
      </div>
      <div class="attribution caption" class:sa={credits.shareAlike}>
        {#each credits.lines as line (line)}
          <p>{line}</p>
        {/each}
      </div>
    </div>

    <p class="status caption" role="status" aria-live="polite">{status}</p>
  </section>

  <!-- ── Controls: a specimen sheet of choices ──────────── -->
  <div class="controls">
    <fieldset class="group">
      <legend class="labeled-rule caption caption-caps">1. Shield shape</legend>
      <div class="tiles">
        {#each SHAPES as s (s)}
          <label class="tile">
            <input type="radio" name="shape" value={s} checked={arms.shape === s} onchange={() => set((a) => (a.shape = s))} />
            <span class="thumb">{@html mini({ ...DEFAULT_ARMS, shape: s, field: { division: 'plain', tinctures: ['argent', 'argent'] }, ordinary: null }, `shape-${s}-`)}</span>
            <span class="caption">{SHAPE_LABELS[s]}</span>
          </label>
        {/each}
      </div>
    </fieldset>

    <fieldset class="group">
      <legend class="labeled-rule caption caption-caps">2. Field</legend>
      <div class="tiles">
        {#each DIVISIONS as d (d)}
          <label class="tile">
            <input
              type="radio"
              name="division"
              value={d}
              checked={arms.field.division === d}
              onchange={() => set((a) => (a.field.division = d))}
            />
            <span class="thumb">{@html mini({ ...DEFAULT_ARMS, field: { division: d, tinctures: arms.field.tinctures }, ordinary: null }, `div-${d}-`)}</span>
            <span class="caption">{DIVISION_LABELS[d]}</span>
          </label>
        {/each}
      </div>
      <TinctureRadios
        name="field-1"
        legend={arms.field.division === 'plain' ? 'Tincture' : 'First tincture (dexter / chief)'}
        value={arms.field.tinctures[0]}
        onchange={(t) => set((a) => (a.field.tinctures[0] = t))}
      />
      {#if arms.field.division !== 'plain'}
        <TinctureRadios
          name="field-2"
          legend="Second tincture"
          value={arms.field.tinctures[1]}
          onchange={(t) => set((a) => (a.field.tinctures[1] = t))}
        />
      {/if}
    </fieldset>

    <fieldset class="group">
      <legend class="labeled-rule caption caption-caps">3. Ordinary</legend>
      <div class="tiles">
        <label class="tile">
          <input type="radio" name="ordinary" value="none" checked={!arms.ordinary} onchange={() => set((a) => (a.ordinary = null))} />
          <span class="thumb">{@html mini({ ...DEFAULT_ARMS, field: arms.field, ordinary: null }, 'ord-none-')}</span>
          <span class="caption">None</span>
        </label>
        {#each ORDINARIES as o (o)}
          <label class="tile">
            <input
              type="radio"
              name="ordinary"
              value={o}
              checked={arms.ordinary?.kind === o}
              onchange={() => set((a) => (a.ordinary = { kind: o, tincture: a.ordinary?.tincture ?? 'or' }))}
            />
            <span class="thumb">{@html mini({ ...DEFAULT_ARMS, field: arms.field, ordinary: { kind: o, tincture: arms.ordinary?.tincture ?? 'or' } }, `ord-${o}-`)}</span>
            <span class="caption">{ORDINARY_LABELS[o]}</span>
          </label>
        {/each}
      </div>
      {#if arms.ordinary}
        <TinctureRadios
          name="ordinary-tincture"
          legend="Tincture of the {ORDINARY_LABELS[arms.ordinary.kind].toLowerCase()}"
          value={arms.ordinary.tincture}
          clashes={clashes('ordinary')}
          onchange={(t) => set((a) => a.ordinary && (a.ordinary.tincture = t))}
        />
      {/if}
    </fieldset>

    <fieldset class="group">
      <legend class="labeled-rule caption caption-caps">4. Charges</legend>
      <label class="check caption">
        <input type="checkbox" bind:checked={unrestrictedOnly} />
        Only drawings with no conditions (public domain or CC0)
      </label>
      {#if unrestrictedOnly && arms.charge && !bySlug.get(arms.charge.id)?.unrestricted}
        <p class="caption note">The charge you're using has licence conditions; it stays until you pick another.</p>
      {/if}

      <fieldset class="charge-sheet">
        <legend class="visually-hidden">Charge</legend>
        <label class="tile tile--none">
          <input type="radio" name="charge" value="none" checked={!arms.charge} onchange={() => chooseCharge(null)} />
          <span class="caption">None</span>
        </label>
        {#each categories as cat (cat)}
          <div class="category">
            <p class="labeled-rule labeled-rule--under caption" aria-hidden="true">{cat}</p>
            <div class="tiles">
              {#each pickerCharges.filter((c) => c.category === cat) as c (c.slug)}
                <label class="tile">
                  <input type="radio" name="charge" value={c.slug} checked={arms.charge?.id === c.slug} onchange={() => chooseCharge(c.slug)} />
                  <img class="thumb charge-thumb" src="{base}{c.file}" alt="" width="48" height="48" loading="lazy" />
                  <span class="caption">{c.name}</span>
                </label>
              {/each}
            </div>
          </div>
        {/each}
      </fieldset>

      {#if arms.charge}
        <div class="charge-options">
          <fieldset class="inline">
            <legend class="caption caption-caps">How many</legend>
            {#each [1, 2, 3, 4] as n (n)}
              {#if n < 4 || counts.includes(4)}
                <label class="pill">
                  <input
                    type="radio"
                    name="count"
                    value={n}
                    checked={arms.charge.count === n}
                    disabled={!counts.includes(n)}
                    onchange={() => set((a) => a.charge && (a.charge.count = n))}
                  />
                  <span>{n}</span>
                </label>
              {/if}
            {/each}
          </fieldset>

          {#if arms.ordinary && canBearCharges(arms.ordinary.kind)}
            <fieldset class="inline">
              <legend class="caption caption-caps">Where</legend>
              <label class="pill">
                <input type="radio" name="placement" value="field" checked={arms.charge.placement === 'field'} onchange={() => set((a) => a.charge && (a.charge.placement = 'field'))} />
                <span>{['chief', 'bordure'].includes(arms.ordinary.kind) ? 'On the field' : `Either side of the ${ORDINARY_LABELS[arms.ordinary.kind].toLowerCase()}`}</span>
              </label>
              <label class="pill">
                <input type="radio" name="placement" value="on-ordinary" checked={arms.charge.placement === 'on-ordinary'} onchange={() => set((a) => a.charge && (a.charge.placement = 'on-ordinary'))} />
                <span>On the {ORDINARY_LABELS[arms.ordinary.kind].toLowerCase()}</span>
              </label>
            </fieldset>
          {/if}

          {#if arrangements.length > 1}
            <fieldset class="inline">
              <legend class="caption caption-caps">Arrangement</legend>
              {#each arrangements as arr (arr)}
                <label class="pill">
                  <input type="radio" name="arrangement" value={arr} checked={arms.charge.arrangement === arr} onchange={() => set((a) => a.charge && (a.charge.arrangement = arr))} />
                  <span>{arr === 'default' ? 'Two and one' : ARRANGEMENT_LABELS[arr]}</span>
                </label>
              {/each}
            </fieldset>
          {/if}

          <TinctureRadios
            name="charge-tincture"
            legend="Tincture of the charges"
            value={arms.charge.tincture}
            clashes={clashes('charge')}
            onchange={(t) => set((a) => a.charge && (a.charge.tincture = t))}
          />
        </div>
      {/if}
    </fieldset>

    <section class="group canting" aria-labelledby="canting-h">
      <h3 id="canting-h" class="labeled-rule caption caption-caps">5. Canting helper</h3>
      <p class="muted help">Canting arms pun on a name. Type yours to see what it suggests.</p>
      <label class="field-label caption" for="canting-name">Your name</label>
      <input id="canting-name" class="text-input" type="text" autocomplete="off" spellcheck="false" bind:value={cantingName} />
      {#if cantingName.trim().length >= 2}
        {#if hits.length}
          <ul class="hits" aria-live="polite">
            {#each hits as hit (hit.entry.pun)}
              <li>
                <span>{hit.entry.pun} <span class="caption muted">(“{hit.found}”)</span></span>
                {#if hit.entry.charge && bySlug.has(hit.entry.charge)}
                  <button type="button" class="button" onclick={() => chooseCharge(hit.entry.charge!)}>
                    Use {bySlug.get(hit.entry.charge)!.name.toLowerCase()}
                  </button>
                {:else}
                  <span class="caption muted">No drawing yet</span>
                {/if}
              </li>
            {/each}
          </ul>
        {:else}
          <p class="caption muted" aria-live="polite">No puns found. Heraldry has made do with less.</p>
        {/if}
      {/if}
    </section>
  </div>
</div>

<style>
  .builder {
    display: grid;
    gap: var(--space-xl) var(--space-l);
  }

  @media (min-width: 64rem) {
    .builder {
      grid-template-columns: minmax(20rem, 5fr) 7fr;
      align-items: start;
    }

    .preview {
      position: sticky;
      top: var(--space-m);
      max-height: calc(100vh - var(--space-l));
      overflow-y: auto;
    }
  }

  .preview > * + * {
    margin-top: var(--space-m);
  }

  .shield-frame {
    margin: 0;
    padding: var(--space-xl) var(--space-l) var(--space-l);
  }

  .shield {
    width: min(100%, 18rem);
    margin-inline: auto;
  }

  .shield :global(svg) {
    width: 100%;
    height: auto;
  }

  .blazon {
    margin-top: var(--space-2xs);
    font-size: var(--step-1);
    line-height: 1.3;
    font-style: italic;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2xs);
    margin-top: var(--space-s);
  }

  .warning {
    padding: var(--space-s);
    border: 1px solid var(--vermilion-text);
    border-radius: var(--frame-radius-small);
  }

  .warning > * + * {
    margin-top: var(--space-3xs);
  }

  .warning p:first-child {
    color: var(--vermilion-text);
  }

  .attribution {
    margin-top: var(--space-s);
    padding: var(--space-xs) var(--space-s);
    border-inline-start: var(--rule);
  }

  .attribution.sa {
    border-inline-start: 3px solid var(--vermilion-text);
  }

  .attribution > * + * {
    margin-top: var(--space-3xs);
  }

  .status {
    min-height: 1.4em;
  }

  /* Controls */
  .controls > * + * {
    margin-top: var(--space-xl);
  }

  .group {
    border: 0;
    padding: 0;
    margin-inline: 0;
    margin-bottom: 0;
    min-width: 0;
  }

  .group > :global(* + *) {
    margin-top: var(--space-m);
  }

  legend.labeled-rule {
    display: flex;
    width: 100%;
    padding: 0;
  }

  .tiles {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(5.5rem, 1fr));
    gap: var(--space-3xs);
  }

  .tile {
    position: relative;
    display: grid;
    justify-items: center;
    align-content: start;
    gap: var(--space-3xs);
    padding: var(--space-2xs) var(--space-3xs);
    border: 1px solid transparent;
    border-radius: var(--frame-radius-small);
    text-align: center;
    cursor: pointer;
  }

  .tile:hover {
    border-color: var(--ink-soft);
  }

  .tile:has(input:checked) {
    border-color: var(--ink);
    background: var(--paper-deep);
  }

  .tile:has(input:focus-visible),
  .pill:has(input:focus-visible),
  .check:has(input:focus-visible) {
    outline: var(--focus-ring);
    outline-offset: 2px;
  }

  .tile input,
  .pill input {
    position: absolute;
    inset: 0;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }

  .thumb {
    display: block;
    width: 3rem;
  }

  .thumb :global(svg) {
    width: 100%;
    height: auto;
  }

  .charge-thumb {
    height: 3rem;
    object-fit: contain;
  }

  .tile--none {
    justify-items: start;
    width: max-content;
    padding-inline: var(--space-s);
  }

  .charge-sheet {
    border: 0;
    padding: 0;
    margin-inline: 0;
    min-width: 0;
  }

  .category {
    margin-top: var(--space-s);
  }

  .category .tiles {
    margin-top: var(--space-2xs);
  }

  .charge-options {
    display: grid;
    gap: var(--space-m);
    padding: var(--space-m);
    border: var(--rule);
    border-radius: var(--frame-radius);
  }

  .inline {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2xs);
    border: 0;
    padding: 0;
    margin: 0;
  }

  .inline legend {
    width: 100%;
    padding: 0;
    margin-bottom: var(--space-2xs);
  }

  .pill {
    position: relative;
    display: inline-flex;
    align-items: center;
    min-height: 2.25rem;
    padding: 0.3rem 0.9rem;
    border: var(--rule);
    border-radius: 999px;
    font-family: var(--font-text);
    font-size: var(--step--1);
    cursor: pointer;
  }

  .pill:has(input:checked) {
    background: var(--ink);
    color: var(--paper);
  }

  .pill:has(input:disabled) {
    opacity: 0.35;
    cursor: not-allowed;
  }

  .check {
    display: flex;
    gap: var(--space-2xs);
    align-items: center;
    width: fit-content;
  }

  .check input {
    accent-color: var(--ink);
    width: 1rem;
    height: 1rem;
  }

  .note {
    color: var(--vermilion-text);
  }

  .help {
    font-size: var(--step--1);
  }

  .field-label {
    display: block;
  }

  .text-input {
    display: block;
    width: min(100%, 22rem);
    margin-top: var(--space-3xs) !important;
    padding: 0.5rem 0.75rem;
    border: var(--rule);
    border-radius: var(--frame-radius-small);
    background: var(--paper);
    color: var(--ink);
    font: inherit;
  }

  .hits {
    list-style: none;
    padding: 0;
  }

  .hits li {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-2xs) var(--space-s);
    padding-block: var(--space-2xs);
    border-bottom: 1px dotted var(--ink-soft);
  }
</style>
