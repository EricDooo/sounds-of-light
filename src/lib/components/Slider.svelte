<script lang="ts">
  import { explain } from '../explaining.svelte.ts'

  interface Props {
    name: string
    /** For screen readers, if the name alone isn't clear. */
    fullName?: string
    explanation: string
    value: number
    min: number
    max: number
    step?: number
    /** The slider only stops at these. Any number between `min` and `max` can still be typed. */
    stops?: number[]
    unit?: string
    disabled?: boolean
    onchange: (value: number) => void
  }

  let {
    name,
    fullName = name,
    explanation,
    value,
    min,
    max,
    step = 1,
    stops,
    unit = '',
    disabled = false,
    onchange,
  }: Props = $props()

  const id = $props.id()
  const withUnit = (number: number) => (unit ? `${number} ${unit}` : String(number))

  function slide(event: Event & { currentTarget: HTMLInputElement }) {
    const position = event.currentTarget.valueAsNumber
    onchange(stops ? stops[position]! : position)
  }

  /** Someone typed a number and pressed Enter or went somewhere else. */
  function type({ currentTarget: field }: Event & { currentTarget: HTMLInputElement }) {
    const typed = Math.round(field.valueAsNumber)
    if (!Number.isNaN(typed)) onchange(Math.min(max, Math.max(min, typed)))
    field.value = String(value) // it may show something that was out of range, or nothing
  }

  function pressKey(event: KeyboardEvent & { currentTarget: HTMLInputElement }) {
    if (event.key === 'Escape') event.currentTarget.value = String(value)
    if (event.key === 'Escape' || event.key === 'Enter') event.currentTarget.blur()
  }
</script>

<div class:disabled {@attach explain(`${explanation} From ${min} to ${withUnit(max)}.`)}>
  <label for={id}>{name}</label>
  <input
    {id}
    type="range"
    aria-label={fullName}
    aria-valuetext={withUnit(value)}
    {disabled}
    min={stops ? 0 : min}
    max={stops ? stops.length - 1 : max}
    step={stops ? 1 : step}
    value={stops ? stops.findIndex((stop) => stop >= value) : value}
    oninput={slide}
  />
  <span>
    <input
      type="number"
      inputmode="numeric"
      aria-label="{fullName} as a number"
      style:width="calc({String(max).length}ch + 10px)"
      {disabled}
      {min}
      {max}
      {value}
      onfocus={(event) => event.currentTarget.select()}
      onchange={type}
      onkeydown={pressKey}
    />{unit}
  </span>
</div>

<style>
  /* Wherever it is used, --columns gives the widths of the name, the line and the number. */
  div {
    display: grid;
    grid-template-columns: var(--columns);
    gap: 8px;
    align-items: center;
    white-space: nowrap;
  }

  .disabled {
    opacity: 0.4;
  }

  [type='range'] {
    width: 100%;
  }

  span {
    justify-self: end;
    color: var(--soft);
  }

  [type='number'] {
    min-height: 28px;
    padding: 0 5px;
    color: var(--soft);
    background: transparent;
    border: 0;
    border-bottom: 1px solid color-mix(in srgb, var(--soft) 55%, transparent);
    border-radius: 0;
    font: inherit;
    font-variant-numeric: tabular-nums;
    text-align: right;
    appearance: textfield;
    cursor: text;
  }

  [type='number']:not(:disabled):is(:hover, :focus) {
    color: var(--ink);
    background: color-mix(in srgb, var(--ink) 14%, transparent);
    border-color: var(--accent);
  }

  [type='number']::-webkit-inner-spin-button {
    display: none;
  }

  @media (pointer: coarse) {
    [type='number'] {
      min-height: 38px;
    }
  }
</style>
