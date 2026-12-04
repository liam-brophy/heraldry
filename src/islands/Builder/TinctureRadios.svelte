<script lang="ts">
  import { TINCTURES, TINCTURE_INFO, type Tincture } from '../../lib/heraldry/tinctures';

  interface Props {
    name: string;
    legend: string;
    value: Tincture;
    onchange: (t: Tincture) => void;
    /** Tinctures that would break the rule of tincture here (marked, not disabled). */
    clashes?: Set<Tincture>;
  }

  let { name, legend, value, onchange, clashes = new Set() }: Props = $props();
</script>

<fieldset class="tinctures">
  <legend class="caption caption-caps">{legend}</legend>
  <div class="row">
    {#each TINCTURES as t (t)}
      {@const info = TINCTURE_INFO[t]}
      <label class="tile" class:clash={clashes.has(t)}>
        <input
          type="radio"
          {name}
          value={t}
          checked={value === t}
          onchange={() => onchange(t)}
          aria-describedby={clashes.has(t) ? `${name}-clash` : undefined}
        />
        <span class="chip chip-{t}" aria-hidden="true"></span>
        <span class="label">{info.blazon}</span>
        <span class="plain caption">{info.plain.replace(/ \(.*\)/, '')}</span>
      </label>
    {/each}
  </div>
  {#if clashes.size}
    <p id="{name}-clash" class="visually-hidden">breaks the rule of tincture here</p>
  {/if}
</fieldset>

<style>
  .tinctures {
    border: 0;
    padding: 0;
    margin: 0;
    min-width: 0;
  }

  legend {
    padding: 0;
    margin-bottom: var(--space-2xs);
  }

  .row {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(4.25rem, 1fr));
    gap: var(--space-3xs);
  }

  .tile {
    position: relative;
    display: grid;
    justify-items: center;
    gap: 0.15rem;
    padding: var(--space-2xs) 0.15rem;
    border: 1px solid transparent;
    border-radius: var(--frame-radius-small);
    cursor: pointer;
    text-align: center;
  }

  .tile:hover {
    border-color: var(--ink-soft);
  }

  .tile:has(input:checked) {
    border-color: var(--ink);
    background: var(--paper-deep);
  }

  .tile:has(input:focus-visible) {
    outline: var(--focus-ring);
    outline-offset: 2px;
  }

  input {
    position: absolute;
    opacity: 0;
    inset: 0;
    margin: 0;
    cursor: pointer;
  }

  .chip {
    width: 1.75rem;
    height: 1.75rem;
    border-radius: 50%;
    border: var(--rule);
    background: var(--chip, var(--paper));
  }

  .chip-or { --chip: var(--or); }
  .chip-argent { --chip: var(--argent); }
  .chip-gules { --chip: var(--gules); }
  .chip-azure { --chip: var(--azure); }
  .chip-vert { --chip: var(--vert); }
  .chip-purpure { --chip: var(--purpure); }
  .chip-sable { --chip: var(--sable); }
  .chip-ermine {
    background:
      radial-gradient(circle at 30% 35%, var(--ink) 0 2px, transparent 2.5px),
      radial-gradient(circle at 70% 70%, var(--ink) 0 2px, transparent 2.5px),
      var(--argent);
  }
  .chip-vair {
    background: repeating-linear-gradient(90deg, var(--azure) 0 6px, var(--argent) 6px 12px);
  }

  .label {
    font-size: var(--step--1);
    line-height: 1.1;
  }

  .plain {
    color: var(--ink-soft);
    font-size: 0.625rem;
  }

  /* A clash is marked with a small diagonal slash, plus hidden text. */
  .clash .chip {
    background-image: linear-gradient(135deg, transparent 46%, var(--vermilion) 46% 54%, transparent 54%);
    background-color: var(--chip);
  }
</style>
