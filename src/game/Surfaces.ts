import * as T from 'three'

// Paint once at startup. Coordinates are in metres, including across adjacent lots.
export type Finish = 'grass' | 'soil' | 'river' | 'cliff' | 'square'
