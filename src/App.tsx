

import { useEffect, useState } from 'react'
import Gameplay from './Gameplay'
import Records, { type RecordEntry } from './Records'
import desertImage from './assets/Desert.png'
import grasslandImage from './assets/Grassland.png'
import heroImage from './assets/hero.jpg'
import mountainsImage from './assets/Mountains.png'

const RECORDS_STORAGE = 'tank-battle-records'
const initialRecords: RecordEntry[] = [
  { name: 'Ur King', time: 53 },
  { name: 'Gyal Bomber', time: 49 },
  { name: 'Guny Em', time: 47 },
  { name: 'Mr. Try', time: 40 },
  { name: 'Zirro', time: 38 },
  ...Array.from({ length: 15 }, () => ({ name: '', time: null })),
]

function createEmptyRecords(): RecordEntry[] {
  return Array.from({ length: 20 }, () => ({ name: '', time: null }))
}

function getStoredRecords(): RecordEntry[] {
  const storedRecords = localStorage.getItem(RECORDS_STORAGE)
  if (!storedRecords) return initialRecords

  try {
    const parsedRecords = JSON.parse(storedRecords) as RecordEntry[]
    if (!Array.isArray(parsedRecords)) return initialRecords
    return [...parsedRecords, ...createEmptyRecords()].slice(0, 20)
  } catch {
    return initialRecords
  }
}

function App() {  
  const [records, setRecords] = useState<RecordEntry[]>(getStoredRecords)
  const [playerName, setPlayerName] = useState('')
  const [hasStarted, setHasStarted] = useState(false)
  const [selectedMap, setSelectedMap] = useState<string | null>(null)
  const [showRecords, setShowRecords] = useState(false)
  const [showTouchControls, setShowTouchControls] = useState(false)

  useEffect(() => {
    localStorage.setItem(RECORDS_STORAGE, JSON.stringify(records))
  }, [records])

  function started(){
    if (!playerName.trim()) {
      return
    }

    setHasStarted(true)
  }

  function chooseWinner(name: string) {
    setPlayerName(name)
    setHasStarted(true)
  }

  function chooseMap(image: string) {
    setSelectedMap(image)
  }

  function returnHome() {
    setSelectedMap(null)
    setHasStarted(false)
  }

  function saveRecord(name: string, time: number) {
    setRecords((currentRecords) => {
      const filledRecords = currentRecords.filter((record) =>
         record.name && record.time !== null)
      const sortedRecords = [...filledRecords, 
        { name, time }].sort((first, second) => 
          (second.time ?? -1) - (first.time ?? -1))
      return [...sortedRecords, ...Array.from({ length: 20 }, () => 
        ({ name: '', time: null as number | null }))].slice(0, 20)
    })
  }

  function resetRecords() {
    setRecords(initialRecords)
  }

  const sortedRecords = [...records].sort((first, second) => 
    (second.time ?? -1) - (first.time ?? -1))

  if (selectedMap) {
    return <Gameplay playerName={playerName} backgroundImage=
    {selectedMap} showTouchControls={showTouchControls} onReturnHome=
    {returnHome} onGameOver={saveRecord} />
  }

  if (showRecords) {
    return <Records records={records} onBack={() => 
      setShowRecords(false)} onReset={resetRecords} />
  }
  
  return (
  <>
  {!hasStarted && <div id="home">
     <h1>TANK BATTLE</h1>
     <p>This is a simulation game of a tankbattle with incredible survival
     strategy and fast reaction time. You ready to face your worst 
     survival challenge yet? Hop on and EXPLODE!!!</p>
     <h3>Player initials</h3>
     <input
       type="text"
       placeholder="Enter your name"
       id="name"
       value={playerName}
       onChange={(event) => setPlayerName(event.target.value)}
       required
     />
     <button type='button' id="started" onClick={started}>START</button>
     <p>Or Are You Among The;</p>
     <h2>TOP FIVE TANK MASTERS</h2><p>Welcome back</p>
    <table border={1} id="winners">
      <thead><tr><th>Player Name</th><th>Survival time(seconds)</th></tr></thead>
          <tbody>{sortedRecords.slice(0, 5).map((record, index) => 
            <tr id="champ" key={`${record.name}-${index}`} onClick={() => 
            record.name && chooseWinner(record.name)}><td>{record.name}</td>
            <td>{record.time}</td></tr>)}</tbody>
    </table>
    <button type="button" onClick={() => setShowRecords(true)}>View records</button>
     <p>Good luck soldier</p>
  </div>}

  {hasStarted && <div id="begin">
    <h1>TANK BATTLE</h1>
    <p id='game1'><b>{playerName}</b> welcome to your survival thriller
      <br/>Instructions<hr/>Point at enemy<br/>Use arrow keys to move
      <br/>Dodge enemy attacks<hr/>
    </p>

    <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', margin: '1rem 0' }}>
      <button
        type="button"
        onClick={() => setShowTouchControls(false)}
        aria-pressed={!showTouchControls}
        style={{
          background: !showTouchControls ? '#facc15' : '#e5e7eb',
          border: 'none',
          borderRadius: '8px',
          color: '#111827',
          fontWeight: 700,
          padding: '0.75rem 1.25rem',
          cursor: 'pointer',
        }}
      >
        Use keyboard
      </button>
      <button
        type="button"
        onClick={() => setShowTouchControls(true)}
        aria-pressed={showTouchControls}
        style={{
          background: showTouchControls ? '#facc15' : '#e5e7eb',
          border: 'none',
          borderRadius: '8px',
          color: '#111827',
          fontWeight: 700,
          padding: '0.75rem 1.25rem',
          cursor: 'pointer',
        }}
      >
        Show buttons
      </button>
    </div>

    <h3>Game maps</h3>
    <table>
      <tr><th colSpan={2}>Choose your destiny</th></tr>
      <tr>
        <td><img src={heroImage} alt="city limits" onClick={() => chooseMap(heroImage)} /></td>
        <td><img src={desertImage} alt="Dirt and wind" onClick={() => chooseMap(desertImage)} /></td>
      </tr>
      <tr>
        <td><img src={grasslandImage} alt="Savannah" onClick={() => chooseMap(grasslandImage)} /></td>
        <td><img src={mountainsImage} alt="Highlands" onClick={() => chooseMap(mountainsImage)} /></td>
      </tr>
    </table>
  </div>}  
  
  </>
  )
}
export default App