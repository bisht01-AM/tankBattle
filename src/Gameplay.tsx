
import { useEffect, useRef, useState } from 'react'
import './Gameplay.css'

type GameplayProps = {
    playerName: string
    backgroundImage: string
    showTouchControls: boolean
    onReturnHome: () => void
    onGameOver: (name: string, time: number) => void
}

type Enemy = {
    id: number
    x: number
    y: number
    hits: number
    enlarged: boolean
}

type Projectile = {
    id: number
    x: number
    y: number
    velocityX: number
    velocityY: number
    owner: 'player' | 'enemy'
    targetId?: number
}

const INITIAL_PROJECTILE_TRAVEL_MS = 3000
const INITIAL_PLAYER_MOVE_TIME_MS = 7000
const MIN_PROJECTILE_TRAVEL_MS = 1500
const MAX_PLAYER_MOVE_TIME_MS = 8500
const DIFFICULTY_STEP_MS = 100
const SHOT_INTERVAL_MS = 2000

function createProjectile(id: number, startX: number, 
    startY: number, targetX: number, targetY: number, 
    owner: Projectile['owner'], travelTimeMs: number): Projectile {
    const distance = Math.hypot(targetX - startX, targetY - startY) || 1
    const speed = 100 / (travelTimeMs / 100)
    return {
        id,
        x: startX,
        y: startY,
        velocityX: ((targetX - startX) / distance) * speed,
        velocityY: ((targetY - startY) / distance) * speed,
        owner,
    }
}

function Gameplay({ playerName, backgroundImage, showTouchControls, 
    onReturnHome, onGameOver }: GameplayProps) {
    const [playerX, setPlayerX] = useState(8)
    const [playerY, setPlayerY] = useState(50)
    const [enemies, setEnemies] = useState<Enemy[]>([])
    const [projectiles, setProjectiles] = useState<Projectile[]>([])
    const [elapsedTime, setElapsedTime] = useState(0)
    const [gameOver, setGameOver] = useState(false)
    const [playerHits, setPlayerHits] = useState(0)
    const [playerEnlarged, setPlayerEnlarged] = useState(false)
    const [restartKey, setRestartKey] = useState(0)
    const keys = useRef(new Set<string>())
    const nextId = useRef(0)
    const playerPosition = useRef({ x: 8, y: 50 })
    const enemiesRef = useRef<Enemy[]>([])
    const projectilesRef = useRef<Projectile[]>([])
    const playerHitsRef = useRef(0)
    const gameOverRef = useRef(false)
    const mouseAim = useRef({ x: 90, y: 50 })
    const resultReported = useRef(false)
    const elapsedTimeRef = useRef(0)
    const playerNameRef = useRef(playerName)
    const onGameOverRef = useRef(onGameOver)
    const enemyArrowTravelTime = useRef(INITIAL_PROJECTILE_TRAVEL_MS)
    const playerMoveTime = useRef(INITIAL_PLAYER_MOVE_TIME_MS)

    useEffect(() => {
        playerNameRef.current = playerName
        onGameOverRef.current = onGameOver
    }, [onGameOver, playerName])

    useEffect(() => {
        const addEnemy = () => {
            const enemy: Enemy = {
                id: nextId.current++,
                x: 5 + Math.random() * 90,
                y: 10 + Math.random() * 80,
                hits: 0,
                enlarged: false,
            }
            enemiesRef.current = [...enemiesRef.current, enemy]
            setEnemies(enemiesRef.current)
        }

        const reset = () => {
            playerPosition.current = { x: 8, y: 50 }
            enemiesRef.current = []
            projectilesRef.current = []
            setPlayerX(8)
            setPlayerY(50)
            setEnemies([])
            setProjectiles([])
            setElapsedTime(0)
            elapsedTimeRef.current = 0
            playerHitsRef.current = 0
            setPlayerHits(0)
            setPlayerEnlarged(false)
            setGameOver(false)
            gameOverRef.current = false
            resultReported.current = false
            enemyArrowTravelTime.current = INITIAL_PROJECTILE_TRAVEL_MS
            playerMoveTime.current = INITIAL_PLAYER_MOVE_TIME_MS
        }

        reset()
        let enemyTimer = 0
        const scheduleEnemy = () => {
            addEnemy()
            enemyArrowTravelTime.current = Math.max(MIN_PROJECTILE_TRAVEL_MS, 
                enemyArrowTravelTime.current - DIFFICULTY_STEP_MS)
            playerMoveTime.current = Math.min(MAX_PLAYER_MOVE_TIME_MS, 
                playerMoveTime.current + DIFFICULTY_STEP_MS)
            enemyTimer = window.setTimeout(scheduleEnemy, 15000)
        }
        enemyTimer = window.setTimeout(scheduleEnemy, 5000)
        const clock = window.setInterval(() => {
            if (!gameOverRef.current) {
                setElapsedTime((time) => time + 1)
                elapsedTimeRef.current += 1
            }
        }, 1000)
        const shootTimer = window.setInterval(() => {
            if (gameOverRef.current) return
            const player = playerPosition.current
            const aim = mouseAim.current
            const playerHitIsAccurate = Math.random() < 0.8
            const playerTarget = playerHitIsAccurate
                ? aim
                : { x: aim.x + (Math.random() * 30 - 15), y: aim.y + (Math.random() * 30 - 15) }
            const playerShot = createProjectile(nextId.current++, player.x, player.y, 
                playerTarget.x, playerTarget.y, 'player', INITIAL_PROJECTILE_TRAVEL_MS)
            const aimedEnemy = enemiesRef.current.reduce<Enemy | undefined>((closest, enemy) => {
                if (!closest) return enemy
                const closestDistance = Math.hypot(closest.x - aim.x, closest.y - aim.y)
                const enemyDistance = Math.hypot(enemy.x - aim.x, enemy.y - aim.y)
                return enemyDistance < closestDistance ? enemy : closest
            }, undefined)
            playerShot.targetId = aimedEnemy && Math.hypot(aimedEnemy.x - aim.x, aimedEnemy.y - aim.y) < 10
                ? aimedEnemy.id : undefined
            const enemyShots = enemiesRef.current.map((enemy) => {
                const enemyHitIsAccurate = Math.random() < 0.4
                return createProjectile(
                    nextId.current++,
                    enemy.x,
                    enemy.y,
                    enemyHitIsAccurate ? player.x : player.x + (Math.random() * 30 - 15),
                    enemyHitIsAccurate ? player.y : player.y + (Math.random() * 30 - 15),
                    'enemy',
                    enemyArrowTravelTime.current,
                )
            })
            projectilesRef.current = [...projectilesRef.current, playerShot, ...enemyShots]
            setProjectiles(projectilesRef.current)
        }, SHOT_INTERVAL_MS)

        let animationFrame = 0
        let previousTime = performance.now()
        const move = (time: number) => {
            const delta = time - previousTime
            previousTime = time
            const movement = (delta / playerMoveTime.current) * 100
            const position = playerPosition.current
            if (keys.current.has('ArrowLeft')) position.x = Math.max(0, position.x - movement)
            if (keys.current.has('ArrowRight')) position.x = Math.min(96, position.x + movement)
            if (keys.current.has('ArrowUp')) position.y = Math.max(4, position.y - movement)
            if (keys.current.has('ArrowDown')) position.y = Math.min(96, position.y + movement)
            setPlayerX(position.x)
            setPlayerY(position.y)
            animationFrame = requestAnimationFrame(move)
        }
        animationFrame = requestAnimationFrame(move)

        return () => {
            window.clearTimeout(enemyTimer)
            window.clearInterval(clock)
            window.clearInterval(shootTimer)
            cancelAnimationFrame(animationFrame)
        }
    }, [restartKey])

    useEffect(() => {
        const keyDown = (event: KeyboardEvent) => {
            if (event.key.startsWith('Arrow')) {
                event.preventDefault()
                keys.current.add(event.key)
            }
        }
        const keyUp = (event: KeyboardEvent) => keys.current.delete(event.key)
        window.addEventListener('keydown', keyDown)
        window.addEventListener('keyup', keyUp)
        return () => {
            window.removeEventListener('keydown', keyDown)
            window.removeEventListener('keyup', keyUp)
        }
    }, [])

    useEffect(() => {
        const collisionTimer = window.setInterval(() => {
            const liveEnemies = enemiesRef.current
            const remainingProjectiles: Projectile[] = []
            let playerHit = false
            const updatedEnemies = liveEnemies.map((enemy) => ({ ...enemy }))

            projectilesRef.current.forEach((projectile) => {
                const target = projectile.owner === 'player'
                    ? updatedEnemies.find((enemy) => enemy.id === projectile.targetId)
                    : undefined
                const hitEnemy = projectile.owner === 'player' && target
                    && Math.abs(projectile.x - target.x) < 5 && Math.abs(projectile.y - target.y) < 7
                const hitPlayer = projectile.owner === 'enemy'
                    && Math.abs(projectile.x - playerPosition.current.x) < 5
                    && Math.abs(projectile.y - playerPosition.current.y) < 7

                if (hitEnemy) {
                    target.hits += 1
                    target.enlarged = true
                    window.setTimeout(() => {
                        enemiesRef.current = enemiesRef.current.map((enemy) => 
                            enemy.id === target.id ? { ...enemy, enlarged: false } : enemy)
                        setEnemies(enemiesRef.current)
                    }, 1000)
                } else if (hitPlayer) {
                    playerHit = true
                } else if (projectile.x > -5 && projectile.x < 105 && projectile.y > -5 && 
                    projectile.y < 105) {
                    remainingProjectiles.push({
                        ...projectile,
                        x: projectile.x + projectile.velocityX,
                        y: projectile.y + projectile.velocityY,
                    })
                }
            })

            const survivors = updatedEnemies.filter((enemy) => enemy.hits < 6)
            enemiesRef.current = survivors
            projectilesRef.current = remainingProjectiles
            setEnemies(survivors)
            setProjectiles(remainingProjectiles)
            if (playerHit) {
                playerHitsRef.current += 1
                setPlayerHits(playerHitsRef.current)
                setPlayerEnlarged(true)
                window.setTimeout(() => setPlayerEnlarged(false), 1000)
                if (playerHitsRef.current >= 6) {
                    gameOverRef.current = true
                    setGameOver(true)
                    if (!resultReported.current) {
                        resultReported.current = true
                        onGameOverRef.current(playerNameRef.current, elapsedTimeRef.current)
                    }
                }
            }
        }, 100)
        return () => window.clearInterval(collisionTimer)
    }, [])

    function restart() {
        setRestartKey((key) => key + 1)
    }

    const setMovementKey = (key: string, isPressed: boolean) => {
        if (isPressed) {
            keys.current.add(key)
            return
        }
        keys.current.delete(key)
    }

    const handleControlPointer = (event: React.PointerEvent<HTMLButtonElement>, 
        key: string, isPressed: boolean) => {
        event.preventDefault()
        event.stopPropagation()
        setMovementKey(key, isPressed)
    }

    return (
        <>
            <main
                id="gameplay"
                onMouseMove={(event) => {
                    const bounds = event.currentTarget.getBoundingClientRect()
                    mouseAim.current = {
                        x: ((event.clientX - bounds.left) / bounds.width) * 100,
                        y: ((event.clientY - bounds.top) / bounds.height) * 100,
                    }
                }}
                style={{ backgroundImage: `url(${backgroundImage})` }}
            >
                <div id="gameOn">
                    <h3>TANK BATTLE</h3>
                    <p>{playerName} welcome to your survival thriller
                       Time: {elapsedTime}s      Damage: {playerHits}/6</p>
                </div>
                <div className={`tank player-tank${gameOver ? 
                    ' defeated' : ''}${playerEnlarged ? ' enlarged' : ''}`} 
                    style={{ left: `${playerX}%`, top: `${playerY}%` }} />
                 {enemies.map((enemy) => <div className={`tank enemy-tank${enemy.enlarged ?
                     ' enlarged' : ''}`} key={enemy.id} 
                     style={{ left: `${enemy.x}%`, top: `${enemy.y}%` }} />)}
                 {projectiles.map((projectile) => <span className="arrow" 
                 key={projectile.id} style={{ left: `${projectile.x}%`, top: `${projectile.y}%`, 
                 transform: `translate(-50%, -50%) 
                 rotate(${Math.atan2(projectile.velocityY, projectile.velocityX) * 180 / Math.PI}deg)` }}>
                    ➜</span>)}
                 {gameOver && <div className="game-over">
                    <h2>GAME OVER</h2><p>Your tank was destroyed.</p>
                    <button type="button" onClick={restart}>
                        Restart</button>
                    <button type="button" onClick={onReturnHome}>Return home</button>
                </div>}
            </main>

            {showTouchControls && (
                <div className="touch-controls" aria-label="Tank controls">
                    <div className="touch-row touch-row-single">
                        <button
                            type="button"
                            className="touch-btn"
                            aria-label="Move up"
                            onPointerDown={(event) => handleControlPointer(event, 'ArrowUp', true)}
                            onPointerUp={(event) => handleControlPointer(event, 'ArrowUp', false)}
                            onPointerLeave={(event) => handleControlPointer(event, 'ArrowUp', false)}
                            onPointerCancel={(event) => handleControlPointer(event, 'ArrowUp', false)}
                            onPointerMove={(event) => event.stopPropagation()}
                        >
                            ↑
                        </button>
                    </div>
                    <div className="touch-row">
                        <button
                            type="button"
                            className="touch-btn"
                            aria-label="Move left"
                            onPointerDown={(event) => handleControlPointer(event, 'ArrowLeft', true)}
                            onPointerUp={(event) => handleControlPointer(event, 'ArrowLeft', false)}
                            onPointerLeave={(event) => handleControlPointer(event, 'ArrowLeft', false)}
                            onPointerCancel={(event) => handleControlPointer(event, 'ArrowLeft', false)}
                            onPointerMove={(event) => event.stopPropagation()}
                        >
                            ←
                        </button>
                        <button
                            type="button"
                            className="touch-btn"
                            aria-label="Move down"
                            onPointerDown={(event) => handleControlPointer(event, 'ArrowDown', true)}
                            onPointerUp={(event) => handleControlPointer(event, 'ArrowDown', false)}
                            onPointerLeave={(event) => handleControlPointer(event, 'ArrowDown', false)}
                            onPointerCancel={(event) => handleControlPointer(event, 'ArrowDown', false)}
                            onPointerMove={(event) => event.stopPropagation()}
                        >
                            ↓
                        </button>
                        <button
                            type="button"
                            className="touch-btn"
                            aria-label="Move right"
                            onPointerDown={(event) => handleControlPointer(event, 'ArrowRight', true)}
                            onPointerUp={(event) => handleControlPointer(event, 'ArrowRight', false)}
                            onPointerLeave={(event) => handleControlPointer(event, 'ArrowRight', false)}
                            onPointerCancel={(event) => handleControlPointer(event, 'ArrowRight', false)}
                            onPointerMove={(event) => event.stopPropagation()}
                        >
                            →
                        </button>
                    </div>
                </div>
            )}
        </>
    )
}

export default Gameplay