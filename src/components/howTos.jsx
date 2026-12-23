import { mascotsFor, mascotArt } from '../lib/mascots.js'

// What each "? How to" button shows. A step is one short line (say) and a little
// looping picture: draw(frame) is called with each entry of frames in turn.
const Box = ({ label, spot, children, hot, cls = '' }) => <div className={`hd-field ${cls}`}>{label && <b>{label}</b>}<span data-spot={spot} className={`hd-box${hot ? ' hot' : ''}`}>{children}</span></div>
const Btn = ({ spot, kind = '', children }) => <span data-spot={spot} className={`hd-btn ${kind}`}>{children}</span>
const Card = ({ on, icon, name, children }) => <div className={`hd-card${on ? ' on' : ''}`}><strong>{icon} {name}</strong><span>{children}</span></div>
const Who = ({ spot, on, children }) => <span data-spot={spot} className={`hd-chip${on ? ' on' : ''}`}>{children}</span>
const Team = ({ spot, name, on, children }) => <div data-spot={spot} className={`hd-team${on ? ' on' : ''}`}><strong>{name}</strong><div>{children}</div></div>
const MASCOTS = mascotsFor(null)
const Mascot = ({ i, k = 0 }) => <img src={mascotArt(MASCOTS[i], k)} alt="" />

export const HOW_TOS = {
  people: {
    title: 'Adding your people',
    steps: [
      {
        say: 'Type or paste names, one per line or with commas between them. Then press Add to the village.',
        frames: [{ t: '', at: 'box' }, { t: 'Grandma Jean' }, { t: 'Grandma Jean\nUncle Bob' }, { t: 'Grandma Jean\nUncle Bob', at: 'add', tap: true }, { t: '', done: true }],
        draw: f => <><Box spot="box" cls="tall">{f.t || ' '}</Box><div className="hd-row"><Btn spot="add">Add to the village</Btn>{f.done && <><Who on>Grandma Jean</Who><Who on>Uncle Bob</Who></>}</div></>,
      },
      {
        say: 'Ages, birthdays, phones and emails are all optional. People can add their own from their invite. A red age box just means no age yet.',
        frames: [{ age: '' }, { age: '', at: 'age', tap: true }, { age: '7' }, { age: '72' }],
        draw: f => <div className="hd-row even"><Box label="Name">Grandma Jean</Box><Box label="Age" spot="age" hot={!f.age} cls="slim">{f.age || '?'}</Box><Box label="Phone"><i>Phone</i></Box></div>,
      },
      {
        say: 'Each person has a role. Their age suggests one, and you can change it any time.',
        frames: [{ on: 0, hold: 2600 }, { on: 1, hold: 2600 }, { on: 2, hold: 2600 }, { on: 3, hold: 2600 }],
        draw: f => (
          <div className="hd-cards">
            <Card on={f.on === 0} icon="🎄" name="Player">On a team and counts fully.</Card>
            <Card on={f.on === 1} icon="🌱" name="Player in training">Ages 4 to 9. Counts too, spread out between teams.</Card>
            <Card on={f.on === 2} icon="✨" name="Just for fun">Under 4, or going at their own pace. A bonus on the team. Babies stay with a parent.</Card>
            <Card on={f.on === 3} icon="🎩" name="Game master">Runs the night, so not on a team.</Card>
          </div>
        ),
      },
      {
        say: 'Tick “No phone?” for little kids or anyone without a smartphone. They still play, and every team gets phones to answer on.',
        frames: [{}, { at: 'tick' }, { at: 'tick', tap: true, on: true }, { on: true }],
        draw: f => <div className="hd-row even"><Box label="Name">Max</Box><Box label="Age" cls="slim">6</Box><Box label="No phone?" spot="tick" cls="slim">{f.on ? '☑' : '☐'} 📵</Box></div>,
      },
      {
        say: 'Add everyone who’s invited. If someone can’t come, change “Coming” to “Can’t come” and they’re not counted or put on a team. They can say so on their own page too.',
        frames: [{}, { at: 'go' }, { at: 'go', tap: true, on: true }, { on: true }],
        draw: f => <div className="hd-row even"><Box label="Name">Uncle Bob</Box><Box label="Game night" spot="go" hot={f.on}>{f.on ? 'Can’t come' : 'Coming'}</Box></div>,
      },
      {
        say: 'For a loved one who has passed, press “In memory of”. They stay in the family tree and get questions in their honour, but aren’t on a team.',
        frames: [{}, { at: 'mem' }, { at: 'mem', tap: true, on: true }, { on: true }],
        draw: f => <div className={`hd-row hd-line${f.on ? ' mem' : ''}`}><strong>{f.on && '✦ '}Grandpa Bill</strong><Btn spot="mem" kind={f.on ? 'mem' : 'ghost'}>✦ In memory of</Btn></div>,
      },
    ],
  },

  connections: {
    title: 'Connecting the family',
    steps: [
      {
        say: 'Choose a person, how they’re connected, and the other person. Then press Connect. It’s all optional.',
        frames: [{ n: 0, at: 'a', tap: true }, { n: 1, at: 'is', tap: true }, { n: 2, at: 'b', tap: true }, { n: 3, at: 'go', tap: true }, { n: 3, done: true }],
        draw: f => <><div className="hd-row even"><Box label="Person" spot="a">{f.n > 0 ? 'Becky' : 'Choose…'}</Box><Box label="is" spot="is">{f.n > 1 ? 'married to' : 'Choose…'}</Box><Box label="Person" spot="b">{f.n > 2 ? 'Tom' : 'Choose…'}</Box></div><div className="hd-row"><Btn spot="go">Connect</Btn>{f.done && <Who on>Becky ♥ Tom</Who>}</div></>,
      },
      {
        say: 'Use + to do several people at once, like both parents and all their kids.',
        frames: [{ a: 1, b: 1, at: 'pa', tap: true }, { a: 2, b: 1 }, { a: 2, b: 1, at: 'pb', tap: true }, { a: 2, b: 2 }, { a: 2, b: 2, at: 'go', tap: true }],
        draw: f => <><div className="hd-row even top"><div><Box>Becky</Box>{f.a > 1 && <Box>Tom</Box>}<Btn spot="pa" kind="ghost">+ Add another person</Btn></div><Box>parent of</Box><div><Box>Max</Box>{f.b > 1 && <Box>Lily</Box>}<Btn spot="pb" kind="ghost">+ Add another person</Btn></div></div><div className="hd-row"><Btn spot="go">Connect{f.a * f.b > 1 && ` all ${f.a * f.b}`}</Btn></div></>,
      },
      {
        say: 'Why bother? Teams split up couples and households, and parents can fill in for their kids under 13.',
        frames: [{}, { split: true }],
        draw: f => <div className="hd-row even"><Team name="Team 1"><Who on>Becky</Who>{!f.split && <Who on>Tom</Who>}</Team><Team name="Team 2">{f.split && <Who on>Tom</Who>}</Team></div>,
      },
    ],
  },

  invites: {
    title: 'Sending invites',
    steps: [
      {
        say: 'Press Text or Email. Your messages open with the invite already written, and you just press Send.',
        frames: [{}, { at: 'text', tap: true }, { open: true }, { open: true, at: 'send', tap: true }, { open: true, sent: true }],
        draw: f => <><div className="hd-row hd-line"><strong>Aunt Becky</strong><span className="hd-row"><Btn spot="text">Text</Btn><Btn kind="ghost">Email</Btn></span></div>{f.open && <div className="hd-row hd-msg"><span>Hi Aunt Becky! Our Christmas Village needs your memories…</span><Btn spot="send" kind="gold">{f.sent ? '✓ Sent' : 'Send'}</Btn></div>}</>,
      },
      {
        say: 'Each person’s own link lets them make a profile and send facts. Their row turns from red to green once a fact arrives.',
        frames: [{}, { on: true }],
        draw: f => <><div className={`hd-row hd-line ${f.on ? 'in' : 'waiting'}`}><strong>Aunt Becky</strong><span>{f.on ? '2 facts sent' : '0 facts sent'}</span></div><div className="hd-row hd-line waiting"><strong>Uncle Bob</strong><span>0 facts sent</span></div></>,
      },
      {
        say: 'Kids under 13 with a parent connected don’t need an invite. Their parent fills in for them.',
        frames: [{}, { on: true }],
        draw: f => <div className="hd-row hd-line"><strong>Aunt Becky</strong>{f.on && <Who on>+ Max, Lily</Who>}</div>,
      },
    ],
  },

  questions: {
    title: 'Checking what came in',
    steps: [
      {
        say: 'Everything here goes in the game. Press Skip to leave one out, and Use it to bring it back.',
        frames: [{}, { at: 'skip', tap: true }, { off: true }, { off: true, at: 'skip', tap: true }, {}],
        draw: f => <div className={`hd-row hd-line${f.off ? ' faded' : ''}`}><span>“I once drove to the wrong airport.”</span><Btn spot="skip" kind="ghost">{f.off ? 'Use it' : 'Skip'}</Btn></div>,
      },
      {
        say: 'Quick-fire and Put in Order questions make themselves from people’s profiles when the game starts.',
        frames: [{}, { on: true }],
        draw: f => <div className="hd-row"><Who>🎂 Birthdays</Who><Who>🎵 Favourites</Who><span>→</span>{f.on && <Who on>✨ New questions</Who>}</div>,
      },
    ],
  },

  mascots: {
    title: 'Meeting the mascots',
    steps: [
      {
        say: 'Each team rides as one of these characters. Tap a name to change it.',
        frames: [{ t: MASCOTS[0].name, at: 'name', tap: true }, { t: 'The Ginger' }, { t: 'The Gingersnaps' }],
        draw: f => <div className="hd-mascot"><Mascot i={0} /><Box spot="name">{f.t}</Box></div>,
      },
      {
        say: 'Press + and − to see what a whole team of them looks like, up to 10.',
        frames: [{ n: 1, at: 'plus', tap: true }, { n: 2, at: 'plus', tap: true }, { n: 3, at: 'plus', tap: true }, { n: 4 }],
        draw: f => <div className="hd-mascot"><div>{Array.from({ length: f.n }, (_, k) => <Mascot key={k} i={6} k={k} />)}</div><div className="hd-row"><Btn kind="ghost">−</Btn><strong>{f.n} on the team</strong><Btn spot="plus" kind="ghost">+</Btn></div></div>,
      },
      {
        say: 'On game night, each captain picks their team’s mascot on their phone.',
        frames: [{}, { at: 'm1' }, { at: 'm1', tap: true, on: true }, { on: true }],
        draw: f => <div className="hd-row hd-picks">{[2, 6, 9].map((m, i) => <div key={m} data-spot={'m' + i} className={f.on && i === 1 ? 'on' : ''}><Mascot i={m} /></div>)}</div>,
      },
    ],
  },

  gameMasters: {
    title: 'Picking game masters',
    steps: [
      {
        say: 'Tap whoever is running the night, usually one or two people. Tap again to undo.',
        frames: [{}, { at: 'a', tap: true }, { on: true }],
        draw: f => <div className="hd-row"><Who spot="a" on={f.on}>{f.on && '🎩 '}Aunt Becky</Who><Who>Uncle Bob</Who><Who>Grandma Jean</Who></div>,
      },
      {
        say: 'They run the TV and the game, so they aren’t on a team or counted. Their fun facts still come up as questions. You can also set this under Role in People.',
        frames: [{}, { on: true }],
        draw: f => <><div className="hd-row even"><Team name="🎩 Game master" on><Who on>Becky</Who></Team><Team name="Team 1"><Who>Bob</Who><Who>Jean</Who></Team></div><div className="hd-row">{f.on && <Who on>Which of these is true about Becky?</Who>}</div></>,
      },
    ],
  },

  teamCount: {
    title: 'Choosing how many teams',
    steps: [
      {
        say: 'Press + or − and see how many players land on each team.',
        frames: [{ n: 4, at: 'plus', tap: true }, { n: 5, at: 'plus', tap: true }, { n: 6 }],
        draw: f => <><div className="hd-row"><Btn kind="ghost">−</Btn><strong className="hd-big">{f.n}</strong><Btn spot="plus" kind="ghost">+</Btn></div><div className="hd-row">{{ 4: '7–8', 5: '6', 6: '5' }[f.n]} players on each team</div></>,
      },
      {
        say: 'Players in training and the 65+ crowd count, and are spread evenly. Just-for-fun extras ride along without counting, with babies on a parent’s team. Change roles in People.',
        frames: [{}],
        draw: () => <div className="hd-row even"><Team name="Counted"><Who on>🎄 Players</Who><Who on>🌱 In training</Who><Who on>👵 65+</Who></Team><Team name="Extras"><Who>✨ Just for fun</Who></Team></div>,
      },
    ],
  },

  mascotPicks: {
    title: 'Choosing the mascots',
    steps: [
      {
        say: 'Tap a mascot to leave it out, and tap again to put it back.',
        frames: [{}, { at: 'm1', tap: true }, { off: true }, { off: true, at: 'm1', tap: true }, {}],
        draw: f => <div className="hd-row hd-picks">{[2, 6, 9].map((m, i) => <div key={m} data-spot={'m' + i} className={f.off && i === 1 ? 'off' : 'on'}><Mascot i={m} /></div>)}</div>,
      },
      {
        say: 'On game night each captain picks one. Once a team has it, nobody else can.',
        frames: [{}, { at: 'm0', tap: true }, { on: true }],
        draw: f => <div className="hd-row hd-picks">{[2, 6, 9].map((m, i) => <div key={m} data-spot={'m' + i} className={f.on && i === 0 ? 'off' : ''}><Mascot i={m} />{f.on && i === 0 && <strong>Taken!</strong>}</div>)}</div>,
      },
    ],
  },

  captains: {
    title: 'Picking captains',
    steps: [
      {
        say: 'Press Suggest captains, or choose your own. Captains need a phone, so anyone marked 📵 isn’t listed.',
        frames: [{}, { at: 'go', tap: true }, { on: true }],
        draw: f => <><div className="hd-row"><Btn spot="go">✨ Suggest captains</Btn></div><div className="hd-row even"><Box label="Team 1">{f.on ? '⭐ Becky' : 'Pick a captain…'}</Box><Box label="Team 2">{f.on ? '⭐ Bob' : 'Pick a captain…'}</Box></div></>,
      },
      {
        say: 'Text each captain their boarding link. When Conductor Orion calls their name at the station, they tap it to board their team.',
        frames: [{}, { at: 'text', tap: true }, { on: true }],
        draw: f => <><div className="hd-row hd-line"><strong>⭐ Becky</strong><Btn spot="text">💬 Text Becky</Btn></div>{f.on && <div className="hd-row hd-msg"><span>You’re a team captain! When Conductor Orion calls your name, tap this link…</span></div>}</>,
      },
    ],
  },

  teamPeople: {
    title: 'Putting people on teams',
    steps: [
      {
        say: 'Press Suggest and everyone is shared out fairly: ages, 🌱 in training, 👵 65+ and ✨ extras spread evenly, couples and households split up, and babies with a parent.',
        frames: [{}, { at: 'go', tap: true }, { on: true }],
        draw: f => <><div className="hd-row"><Btn spot="go">✨ Suggest teams</Btn></div><div className="hd-row even"><Team name="Team 1">{f.on && <><Who on>Becky</Who><Who on>Max 🌱</Who></>}</Team><Team name="Team 2">{f.on && <><Who on>Tom</Who><Who on>Jean 👵</Who></>}</Team></div></>,
      },
      {
        say: 'To move someone, drag them onto a team. Or tap their name, then tap the team.',
        frames: [{ at: 'who' }, { at: 'who', tap: true, pick: true }, { at: 'two', pick: true }, { at: 'two', tap: true, on: true }, { on: true }],
        draw: f => <div className="hd-row even"><Team name="Team 1"><Who on>Becky</Who>{!f.on && <Who spot="who" on={f.pick}>Bob</Who>}</Team><Team spot="two" name="Team 2" on={f.pick}><Who on>Tom</Who>{f.on && <Who on>Bob 📌</Who>}</Team></div>,
      },
      {
        say: 'A 📌 means you placed them by hand. They stay put when you press Suggest again.',
        frames: [{}, { at: 'go', tap: true }, { on: true }],
        draw: f => <><div className="hd-row"><Btn spot="go">✨ Suggest again</Btn></div><div className="hd-row even"><Team name="Team 1"><Who>{f.on ? 'Tom' : 'Becky'}</Who></Team><Team name="Team 2"><Who on>Bob 📌</Who><Who>{f.on ? 'Becky' : 'Tom'}</Who></Team></div></>,
      },
    ],
  },

  remote: {
    title: 'Your phone is the remote',
    steps: [
      {
        say: 'Text the link to yourself and open it once on your own phone.',
        frames: [{}, { at: 'go', tap: true }, { on: true }],
        draw: f => <><div className="hd-row"><Btn spot="go">Text it to myself</Btn></div>{f.on && <div className="hd-row hd-msg"><span>My game master remote: 🔗</span></div>}</>,
      },
      {
        say: 'Once the TV starts, your phone runs everything: Next, Pause, Skip and the Carol-oke Play button.',
        frames: [{ n: 1 }, { n: 1, at: 'next', tap: true }, { n: 2 }],
        draw: f => <div className="hd-row even"><div className="hd-tv">📺<strong>Question {f.n}</strong></div><div className="hd-phone"><Btn spot="next" kind="gold">Next</Btn><Btn kind="ghost">Pause</Btn><Btn kind="ghost">Skip</Btn></div></div>,
      },
    ],
  },

  secondGm: {
    title: 'Adding a second game master',
    steps: [
      {
        say: 'Send this link only to someone running the night with you. They can see all the answers, so keep it out of the family chat.',
        frames: [{}, { at: 'go', tap: true }, { on: true }],
        draw: f => <><div className="hd-row"><Btn spot="go" kind="ghost">Text it</Btn></div>{f.on && <div className="hd-row hd-msg"><span>You’re a game master for our Christmas Village! 🔗</span></div>}</>,
      },
      {
        say: 'They can watch the answers and scores. To let their phone move the game too, turn on “Let the second game master drive”.',
        frames: [{}, { at: 'tick', tap: true }, { on: true }],
        draw: f => <div className="hd-row"><Box spot="tick">{f.on ? '☑' : '☐'} Let the second game master drive</Box></div>,
      },
    ],
  },

  songs: {
    title: 'Setting up the songs',
    steps: [
      {
        say: 'Quickest way: add a song pack. Pick the .zip, or the folder if your Mac already opened it.',
        frames: [{}, { at: 'go', tap: true }, { on: true }],
        draw: f => <><div className="hd-row"><Btn spot="go" kind="gold">📦 Add a song pack</Btn></div>{f.on && <div className="hd-row"><Who on>✓ Jingle Bells is ready</Who></div>}</>,
      },
      {
        say: 'Or press Studio on a song and add two recordings of the same track: one with the singer, one with just the band. Karaoke sites sell both together.',
        frames: [{ n: 0 }, { n: 1 }, { n: 2 }],
        draw: f => <div className="hd-row even"><Box label="🎤 With the singer">{f.n > 0 ? '✓ song.mp3' : 'Choose file'}</Box><Box label="🎺 Band only">{f.n > 1 ? '✓ band.mp3' : 'Choose file'}</Box></div>,
      },
      {
        say: 'Paste the lyrics and tap along as each line starts. Then pick the line the team sings.',
        frames: [{ n: 0, at: 'tap', tap: true }, { n: 1, at: 'tap', tap: true }, { n: 2, at: 'line' }, { n: 2, at: 'line', tap: true, on: true }, { n: 2, on: true }],
        draw: f => <><div className="hd-row hd-line"><span>{f.n > 0 ? '0:04' : '–'} Dashing through the snow</span></div><div className={`hd-row hd-line${f.on ? ' in' : ''}`}><span>{f.n > 1 ? '0:07' : '–'} In a one-horse open sleigh</span><Btn spot="line" kind="ghost">{f.on ? '🎤 Team sings this' : 'Team sings this'}</Btn></div><div className="hd-row"><Btn spot="tap" kind="gold">Tap</Btn></div></>,
      },
      {
        say: 'On the TV the words light up in time, then the singer fades out and the band plays on while the team sings.',
        frames: [{}, { on: true }],
        draw: f => <div className="hd-tv wide">{f.on ? '🎺 The band plays on' : '🎤 The singer sings'}<strong>{f.on ? 'Your turn! In a one-horse open sleigh' : 'Dashing through the snow'}</strong></div>,
      },
      {
        say: 'The files and lyrics stay in this browser and are never uploaded, so do this on the laptop that runs the TV.',
        frames: [{}],
        draw: () => <div className="hd-row even"><Team name="💻 TV laptop" on><Who on>🎵 Songs live here</Who></Team><Team name="Other computers"><Who>Nothing</Who></Team></div>,
      },
      {
        say: 'No files? With YouTube, paste the official video’s link and use Find pause to choose where it stops. Other music apps open the song, and you pause it yourself, then press Sing.',
        frames: [{}, { at: 'link', tap: true }, { a: true }, { a: true, at: 'pause', tap: true }, { a: true, b: true }],
        draw: f => <div className="hd-row even"><Box spot="link" label="YouTube link">{f.a ? 'youtube.com/…' : 'Paste link'}</Box><Box label="Pause at">{f.b ? '1:05' : '–'}</Box><Btn spot="pause" kind="ghost">Find pause</Btn></div>,
      },
    ],
  },

  train: {
    title: 'How the train works',
    steps: [
      {
        say: 'There’s one car per team. After every round the train reshuffles: the leaders ride behind the engine as the Conductor, and last place is the Caboose.',
        frames: [{ o: [0, 1, 2] }, { o: [2, 0, 1] }],
        draw: f => <><div className="hd-row hd-train"><span className="hd-engine">🚂</span>{f.o.map((m, i) => <div key={m} style={{ order: i }}><Mascot i={[2, 6, 9][m]} /><strong>{['Conductor', '2nd', 'Caboose'][i]}</strong></div>)}</div></>,
      },
    ],
  },

  profile: {
    title: 'Filling in a profile',
    steps: [
      {
        say: 'Fill in as much or as little as you like. It saves as you type.',
        frames: [{ t: '' , at: 'song', tap: true }, { t: 'Jingle' }, { t: 'Jingle Bells', on: true }],
        draw: f => <><Box label="Favourite Christmas song" spot="song">{f.t || ' '}</Box><div className="hd-row">{f.on && <Who on>✓ Saved</Who>}</div></>,
      },
      {
        say: 'Your snow globe photo hides inside a snowy globe while the family guesses who it is, so make sure it’s only the one person.',
        frames: [{ b: 14, hold: 1300 }, { b: 7 }, { b: 0 }],
        draw: f => <div className="hd-globe"><span style={{ filter: `blur(${f.b}px)` }}><Mascot i={2} /></span></div>,
      },
      {
        say: 'Favourites become quick true or false questions. Questions about you are never shown on your own phone during the game.',
        frames: [{}, { on: true }],
        draw: f => <><div className="hd-row hd-line"><strong>Becky’s favourite movie is Elf.</strong></div><div className="hd-row"><Btn kind={f.on ? 'gold' : 'ghost'}>{f.on && '✓ '}True</Btn><Btn kind="ghost">False</Btn></div></>,
      },
    ],
  },

  facts: {
    title: 'Sending in fun facts',
    steps: [
      {
        say: 'Type a fact and it saves by itself. Send as many or as few as you like.',
        frames: [{ t: '', at: 'box', tap: true }, { t: 'I once drove to' }, { t: 'I once drove to the wrong airport.', on: true }],
        draw: f => <><Box label="Unsigned Letter" spot="box">{f.t || ' '}</Box><div className="hd-row">{f.on && <Who on>✓ Saved</Who>}</div></>,
      },
      {
        say: 'For Yule Never Believe It, write two true things and one made-up thing, then mark the fib.',
        frames: [{}, { at: 'fib', tap: true }, { on: true }],
        draw: f => <>{['I met a movie star.', 'I can juggle.', 'I have a pet llama.'].map((t, i) => <div key={t} className="hd-row hd-line"><span>{t}</span><span data-spot={i === 2 ? 'fib' : undefined}>{f.on && i === 2 ? '◉' : '○'} The fib</span></div>)}</>,
      },
      {
        say: 'Each fact becomes a question at a different stop in the village on game night.',
        frames: [{}, { on: true }],
        draw: f => <div className="hd-tv wide">📺<strong>“I once drove to the wrong airport.”</strong><span className="hd-row"><Who>Bob</Who><Who on={f.on}>{f.on && '✓ '}Becky</Who><Who>Jean</Who></span></div>,
      },
    ],
  },
}
