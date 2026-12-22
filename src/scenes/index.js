// The stops whose question is part of their painted set. Take a line out and that stop goes
// back to the plain card, with nothing else changed. `set` is the painting it's played in.
import PostOffice from './PostOffice.jsx'
import TreeFarm from './TreeFarm.jsx'

export const SCENES = {
  letters: { Scene: PostOffice, set: 'letters-3' },
  trim: { Scene: TreeFarm, set: 'trim-2' },
}
