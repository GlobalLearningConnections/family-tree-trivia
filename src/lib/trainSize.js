// Sizes of the painted train, shared by the train and the screens that place it.
export const CAR_W = 200, ENG_W = 236, GAP = 2
export function trainWidth(n) { return ENG_W + GAP + n * (CAR_W + GAP) + 6 }
