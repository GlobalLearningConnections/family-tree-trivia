// How to get the computer onto the TV, as three little pictures. The same on the computer
// itself and on the host's phone.
const Pic = ({ children }) => <svg viewBox="0 0 64 48" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">{children}</svg>
const Switches = () => <Pic><rect x="6" y="6" width="52" height="36" rx="6" /><rect x="16" y="14" width="32" height="8" rx="4" /><rect x="16" y="27" width="32" height="8" rx="4" /><circle cx="44" cy="18" r="4" fill="currentColor" /><circle cx="20" cy="31" r="4" fill="currentColor" /></Pic>
const Screens = () => <Pic><rect x="6" y="6" width="36" height="25" rx="4" /><rect x="22" y="17" width="36" height="25" rx="4" fill="#fff6e0" /></Pic>
const Television = () => <Pic><rect x="5" y="5" width="54" height="31" rx="4" /><path d="M22 43h20" /><path d="M32 12l2 5 5 1-4 4 1 5-4-3-4 3 1-5-4-4 5-1z" fill="currentColor" strokeWidth="1" /></Pic>
const Keys = () => <Pic><rect x="4" y="12" width="25" height="25" rx="5" /><rect x="35" y="12" width="25" height="25" rx="5" /><path d="M11 19h4v4h-4zM18 19h4v4h-4zM11 26h4v4h-4zM18 26h4v4h-4z" fill="currentColor" stroke="none" /><path d="M43 19v12M43 26l7-7M46 24l5 7" /></Pic>

const HOW = {
  mac: [[Switches, 'At the top right of the computer, click the two little switches'], [Screens, 'Click Screen Mirroring'], [Television, 'Click your TV']],
  win: [[Keys, 'On the computer, press the Windows key and K together'], [Television, 'Click your TV']],
}
export default function Mirror({ os }) {
  return (
    <div className="mirror">
      <ol>{(HOW[os] ?? HOW.mac).map(([Art, words]) => <li key={words}><Art /><span>{words}</span></li>)}</ol>
      <p>Have a TV cable? Just plug it in.</p>
    </div>
  )
}
