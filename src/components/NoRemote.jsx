// What a phone sees when it opens the remote without the key.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAccount, canLogIn } from '../lib/account.js'
import { LoginForm } from './Groups.jsx'
import Garland from './Garland.jsx'

export default function NoRemote({ code }) {
  const { status } = useAccount()
  const [login, setLogin] = useState(false)
  return (
    <div className="scene">
      <div className="lights" aria-hidden="true"><Garland count={44} strip /></div>
      <div className="wrap"><div className="home-col">
        <div className="paper no-remote">
          <h2>This phone isn't the remote yet</h2>
          {status === 'in' && <p>Your login doesn't run this village.</p>}
          <p>On the laptop, open <strong>Settings</strong>, then <strong>Your phone is the remote</strong>.</p>
          <div className="row">
            {canLogIn && status === 'out' && !login && <button type="button" className="btn gold" onClick={() => setLogin(true)}>Log in</button>}
            <Link className="btn ghost" to={`/play/${code}`}>I'm a player</Link>
          </div>
        </div>
        {/* Logging in brings this village's key, and the page turns into the remote. */}
        {login && status === 'out' && <LoginForm />}
      </div></div>
    </div>
  )
}
