import { HashRouter, Routes, Route } from 'react-router-dom'
import Home from './pages/Home.jsx'
import Host from './pages/Host.jsx'
import Me from './pages/Me.jsx'

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/host/:code/*" element={<Host />} />
        <Route path="/me/:token" element={<Me />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </HashRouter>
  )
}
