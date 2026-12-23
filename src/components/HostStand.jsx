import Character, { Pair } from './Character.jsx'
import { HOSTS } from '../lib/hosts.js'

// Each stop's character, standing by.
export const STANDS = {
  express: () => <Character who="express" art="orion/orion" className="host-char orion" label={HOSTS.express.name} />,
  letters: () => <Character who="letters" art="hoot/hoot" className="host-char hoot" label={HOSTS.letters.name} />,
  lightup: () => <Character who="lightup" art="wick/wick" className="host-char wick" label={HOSTS.lightup.name} />,
  trim: () => <Character who="trim" art="bristle/bristle" className="host-char bristle" label={HOSTS.trim.name} />,
  tales: () => <Character who="tales" art="crier/crier" className="crier" label={HOSTS.tales.name} />,
  jar: () => <Character who="jar" art="puff/puff" className="host-char" label={HOSTS.jar.name} />,
  portraits: () => <Character who="portraits" art="flashbulb/flashbulb" className="host-char flashbulb" label={HOSTS.portraits.name} />,
  globe: () => <Character who="globe" art="tilly/tilly" className="host-char tilly" label={HOSTS.globe.name} />,
  carols: () => <Character who="carols" art="figgy/figgy" className="host-char figgy" label={HOSTS.carols.name} />,
  snowball: () => <Pair art="flipflop/flipflop" pair={[['flip', 'flipflop/flip'], ['flop', 'flipflop/flop']]} className="host-char flipflop" label={HOSTS.snowball.name} />,
  mailbox: () => <Character who="pip" art="elf/pip" className="elf" label={HOSTS.mailbox.name} />,
  northpole: () => <Character who="pip" art="elf/pip" className="elf" label={HOSTS.mailbox.name} />,
}
