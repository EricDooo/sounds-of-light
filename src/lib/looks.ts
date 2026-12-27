export type Texture =
  | 'plain'
  | 'bricks'
  | 'grain'
  | 'dots'
  | 'hatching'
  | 'grid'
  | 'scratches'
  | 'pixels'
  | 'bars'
  | 'stripes'
  | 'zigzag'
  | 'shards'
  | 'checks'
  | 'staves'
  | 'waves'

/** How the page and the map look in a genre. It is always night, or the lights wouldn't show. */
export interface Look {
  sea: string
  /** Bands around the land, the widest first: their width in pixels and their colour. */
  shallows: [width: number, colour: string][]
  land: string
  shore: string
  texture: Texture
  /** The lines or dots of the texture. */
  grain: string
  /** Behind the lists and buttons. */
  panel: string
  ink: string
  /** For words that matter less. */
  soft: string
  accent: string
  /** Words on the accent colour. */
  onAccent: string
  lettering: {
    family: string
    /** Typefaces of the same size can look very different in size. In pixels, for the title and in the menu. */
    title: number
    label: number
  }
}

/** The colours and the lettering as variables for the styles of the page. */
export function styleOf({ lettering, ...look }: Look): string {
  const { sea, land, shore, panel, ink, soft, accent, onAccent, grain } = look
  const colours = { sea, land, shore, panel, ink, soft, accent, 'on-accent': onAccent, grain }
  return [
    ...Object.entries(colours).map(([name, colour]) => `--${name}: ${colour}`),
    `--lettering: '${lettering.family}', 'Barlow Semi Condensed', sans-serif`,
    `--title-size: ${lettering.title}px`,
    `--label-size: ${lettering.label}px`,
  ].join('; ')
}
