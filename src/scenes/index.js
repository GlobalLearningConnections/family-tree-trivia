// The stops whose question is part of their painted set. Take a line out and that stop goes
// back to the plain card, with nothing else changed. `set` is the painting it's played in.
import PostOffice from './PostOffice.jsx'
import TreeFarm from './TreeFarm.jsx'
import ToyShop from './ToyShop.jsx'
import Bandstand from './Bandstand.jsx'
import PhotoStudio from './PhotoStudio.jsx'
import MarketStall from './MarketStall.jsx'
import TownSquare from './TownSquare.jsx'

export const SCENES = {
  letters: { Scene: PostOffice, set: 'letters-3' },
  trim: { Scene: TreeFarm, set: 'trim-2' },
  globe: { Scene: ToyShop, set: 'globe-3' },
  carols: { Scene: Bandstand, set: 'carols-3' },
  portraits: { Scene: PhotoStudio, set: 'portraits-3' },
  tales: { Scene: MarketStall, set: 'tales-3' },
  lightup: { Scene: TownSquare, set: 'lightup-2' },
}
