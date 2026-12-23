import { HashRouter, Routes, Route } from 'react-router-dom'
import Preview from './pages/Preview.jsx'
import Board from './pages/Board.jsx'
import Home, { Login, NewGroup } from './pages/Home.jsx'
import Family from './pages/Family.jsx'
import Village from './pages/Village.jsx'
import Host from './pages/Host.jsx'
import Me from './pages/Me.jsx'
import Scan from './pages/Scan.jsx'
import Tv from './pages/Tv.jsx'
import Play from './pages/Play.jsx'
import Gm from './pages/Gm.jsx'
import Desk from './pages/Desk.jsx'
import StartRemote from './opening/StartRemote.jsx'
import SealMenu from './components/SealMenu.jsx'

export default function App() {
  return (
    <HashRouter>
      <SealMenu />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/family" element={<Family />} />
        <Route path="/family/:find" element={<Family />} />
        <Route path="/new" element={<NewGroup />} />
        <Route path="/village/:code" element={<Village />} />
        <Route path="/host/:code/*" element={<Host />} />
        <Route path="/me/:token" element={<Me />} />
        <Route path="/scan/:ref" element={<Scan />} />
        <Route path="/tv/:code" element={<Tv />} />
        <Route path="/play/:code" element={<Play />} />
        <Route path="/gm/:code" element={<Gm />} />
        <Route path="/desk/:code" element={<Desk />} />
        <Route path="/start/:code/:ticket" element={<StartRemote />} />
        <Route path="/preview/:code/:stop" element={<Preview />} />
        <Route path="/board/:code" element={<Board />} />
        <Route path="/board/:code/:team" element={<Board />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </HashRouter>
  )
}
