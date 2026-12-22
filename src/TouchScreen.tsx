
import { useRef, useState, type PointerEvent } from 'react'

type TouchScreenProps = Readonly<{
    onMovementChange: (movementKeys: string[]) => void
}>

function TouchScreen({ onMovementChange }: TouchScreenProps) {
    const [position, setPosition] = useState({ x: 0, y: 0 })
    const activePointer = useRef<number | null>(null)

    const updateMovement = (event: PointerEvent<HTMLDivElement>) => {
        const bounds = event.currentTarget.getBoundingClientRect()
        const radius = bounds.width * 0.34
        const x = Math.max(-1, Math.min(1, (event.clientX - (bounds.left + bounds.width / 2)) / radius))
        const y = Math.max(-1, Math.min(1, (event.clientY - (bounds.top + bounds.height / 2)) / radius))
        setPosition({ x, y })
        onMovementChange([
            ...(y < -0.35 ? ['ArrowUp'] : []),
            ...(y > 0.35 ? ['ArrowDown'] : []),
            ...(x < -0.35 ? ['ArrowLeft'] : []),
            ...(x > 0.35 ? ['ArrowRight'] : []),
        ])
    }

    const releaseMovement = () => {
        activePointer.current = null
        setPosition({ x: 0, y: 0 })
        onMovementChange([])
    }

    return (
        <div className="touch-controls">
            <div
                className="joystick"
                aria-label="Tank movement joystick"
                onPointerDown={(event) => {
                    event.preventDefault()
                    activePointer.current = event.pointerId
                    event.currentTarget.setPointerCapture(event.pointerId)
                    updateMovement(event)
                }}
                onPointerMove={(event) => {
                    if (event.pointerId === activePointer.current) updateMovement(event)
                }}
                onPointerUp={releaseMovement}
                onPointerCancel={releaseMovement}
                onLostPointerCapture={releaseMovement}
            >
                <span className="joystick-knob" style={{
                    left: `${50 + position.x * 34}%`,
                    top: `${50 + position.y * 34}%`,
                }} />
            </div>
        </div>
    )
}
export default TouchScreen