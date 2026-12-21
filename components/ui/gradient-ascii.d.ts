// Types for gradient-ascii.jsx (React Bits, JavaScript + CSS variant). The props are the ones in its table,
// plus audio, hold and rain (marked "dk:" in the component).
import type { CSSProperties, HTMLAttributes, JSX } from "react"

export interface GradientASCIIProps extends Omit<HTMLAttributes<HTMLDivElement>, "style" | "className"> {
  colors?: string[]
  shape?: "horizon" | "pinch" | "rise" | "eclipse"
  characters?: string
  cellSize?: number
  density?: number
  glyphOpacity?: number
  gradientOpacity?: number
  glow?: number
  depthOfField?: number
  flicker?: number
  softness?: number
  scale?: number
  flow?: number
  speed?: number
  grain?: number
  variation?: number
  mouseInteraction?: boolean
  scrambleRadius?: number
  clickEffect?: "wave" | "burst" | "none"
  intro?: boolean
  lightMode?: boolean
  fontFamily?: string
  dpr?: number
  /** read every frame: the music, from 0 to 1 */
  audio?: { bass: number; mid: number; high: number } | null
  /** while true the intro waits */
  hold?: boolean
  /** the characters fall in columns, like the Matrix */
  rain?: boolean
  /** with rain: the colour of the trail, then of the head */
  rainColors?: [string, string]
  className?: string
  style?: CSSProperties
}

declare function GradientASCII(props: GradientASCIIProps): JSX.Element
export default GradientASCII
