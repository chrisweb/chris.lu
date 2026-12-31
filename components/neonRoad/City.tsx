'use client'

import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Vector3 } from '@react-three/fiber'
import { BufferGeometry, Color, Float32BufferAttribute, ShaderMaterial } from 'three'
import type { IUniform } from 'three'
import { advanceTime } from './lib/helpers'

interface IProps {
    position: Vector3
    scale: Vector3
}

// the skyline from left to right, every entry is a building: [width, height]
// the total width is 512 and a height of 256 would reach the top
type Building = [width: number, height: number]

const BACK_BUILDINGS: Building[] = [
    [31, 152],
    [6, 140],
    [9, 121],
    [11, 113],
    [20, 148],
    [24, 79],
    [12, 108],
    [4, 162],
    [26, 169],
    [8, 63],
    [4, 93],
    [3, 103],
    [12, 144],
    [9, 105],
    [11, 95],
    [14, 137],
    [10, 173],
    [28, 177],
    [17, 136],
    [6, 106],
    [12, 73],
    [22, 194],
    [15, 182],
    [4, 124],
    [18, 74],
    [5, 110],
    [7, 141],
    [18, 163],
    [3, 179],
    [3, 189],
    [3, 179],
    [11, 163],
    [4, 124],
    [11, 104],
    [9, 86],
    [15, 170],
    [7, 148],
    [15, 158],
    [23, 84],
    [15, 156],
    [10, 165],
    [6, 132],
    [11, 100],
]

const FRONT_BUILDINGS: Building[] = [
    [4, 84],
    [13, 144],
    [12, 154],
    [8, 142],
    [9, 121],
    [10, 113],
    [9, 98],
    [43, 71],
    [22, 115],
    [43, 62],
    [6, 105],
    [14, 95],
    [28, 74],
    [44, 106],
    [28, 73],
    [25, 124],
    [18, 74],
    [23, 114],
    [19, 89],
    [23, 104],
    [28, 86],
    [16, 105],
    [28, 84],
    [28, 136],
    [11, 100],
]

const SKYLINE_WIDTH = 512
const SKYLINE_HEIGHT = 256

// on screen the whole city is only about 250 pixels wide, so a window is
// roughly two pixels, much smaller ones would be too dark to be seen
const WINDOW_WIDTH = 4
const WINDOW_HEIGHT = 5
const WINDOW_DISTANCE_X = 8
const WINDOW_DISTANCE_Y = 13

// the chance that there is a window at all, with too many lights the skyline is no longer recognizable
const WINDOW_CHANCE = 0.35

// mostly warm lights, with a few neon ones
const WINDOW_COLORS = ['#ffc857', '#ffc857', '#ffc857', '#ffe29a', '#ffe29a', '#ffe29a', '#ff9f45', '#ff9f45', '#ff71ce', '#01cdfe']

// after this many seconds every window has been lit once
const ALL_LIT_AFTER = 40

const vertexShader = /* glsl */`
    uniform float time;

    attribute vec3 light;
    attribute float switchOnAt;

    varying vec3 vColor;

    void main() {

        // after the light went on for the first time, it goes off for a while every now and then
        float age = time - switchOnAt;
        float period = 25.0 + 50.0 * fract(switchOnAt * 7.13);
        float inPeriod = mod(age, period);
        float isLit = step(0.0, age) * smoothstep(0.0, 0.4, inPeriod) * (1.0 - smoothstep(period * 0.8, period * 0.8 + 0.4, inPeriod));

        vColor = mix(color, light, isLit);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`

const fragmentShader = /* glsl */`
    varying vec3 vColor;

    void main() {
        gl_FragColor = vec4(vColor, 1.0);

        #include <colorspace_fragment>
    }
`

// the distance between the layers: back row, its windows, front row, its windows,
// at the same depth they would flicker
const LAYER_DISTANCE = 0.002

// all buildings and their windows in one geometry, which is a single draw call
function createSkyline(): BufferGeometry {

    const positions: number[] = []
    const colors: number[] = []
    const lights: number[] = []
    const switchOnTimes: number[] = []
    const indices: number[] = []

    // a building has no light
    const addRectangle = (left: number, bottom: number, width: number, height: number, layer: number, color: Color, light = color, switchOnAt = 0) => {

        const firstVertex = positions.length / 3
        const x1 = (left / SKYLINE_WIDTH) - 0.5
        const x2 = ((left + width) / SKYLINE_WIDTH) - 0.5
        const y1 = (bottom / SKYLINE_HEIGHT) - 0.5
        const y2 = ((bottom + height) / SKYLINE_HEIGHT) - 0.5
        const z = layer * LAYER_DISTANCE

        positions.push(x1, y1, z, x2, y1, z, x2, y2, z, x1, y2, z)
        indices.push(firstVertex, firstVertex + 1, firstVertex + 2, firstVertex, firstVertex + 2, firstVertex + 3)

        for (let i = 0; i < 4; i++) {
            colors.push(color.r, color.g, color.b)
            lights.push(light.r, light.g, light.b)
            switchOnTimes.push(switchOnAt)
        }
    }

    const addWindows = (left: number, width: number, height: number, lowestWindow: number, layer: number, wallColor: Color) => {

        const columns = Math.floor((width - WINDOW_WIDTH) / WINDOW_DISTANCE_X) + 1
        const margin = (width - WINDOW_WIDTH - ((columns - 1) * WINDOW_DISTANCE_X)) / 2

        for (let y = height - (WINDOW_HEIGHT * 2); y > lowestWindow; y -= WINDOW_DISTANCE_Y) {
            for (let column = 0; column < columns; column++) {

                if (Math.random() > WINDOW_CHANCE) continue

                // brighter than white, which makes it glow (bloom effect)
                const light = new Color(WINDOW_COLORS[Math.floor(Math.random() * WINDOW_COLORS.length)]).multiplyScalar(2)

                addRectangle(left + margin + (column * WINDOW_DISTANCE_X), y, WINDOW_WIDTH, WINDOW_HEIGHT, layer, wallColor, light, Math.random() * ALL_LIT_AFTER)
            }
        }
    }

    const addRow = (buildings: Building[], hexColor: string, lowestWindow: number, layer: number) => {

        const color = new Color(hexColor)
        let x = 0

        for (const [width, height] of buildings) {

            addRectangle(x, 0, width, height, layer, color)

            // the narrow ones are antennas and parts of sloped roofs
            if (width >= WINDOW_WIDTH * 2) {
                addWindows(x, width, height, lowestWindow, layer + 1, color)
            }

            x += width
        }
    }

    // no windows where the front row, or the road, hides them
    addRow(BACK_BUILDINGS, '#660066', 85, 0)
    addRow(FRONT_BUILDINGS, '#330066', 35, 2)

    const geometry = new BufferGeometry()

    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
    geometry.setAttribute('light', new Float32BufferAttribute(lights, 3))
    geometry.setAttribute('switchOnAt', new Float32BufferAttribute(switchOnTimes, 1))
    geometry.setIndex(indices)

    return geometry
}

const City: React.FC<IProps> = (props) => {

    const geometry = useMemo(() => createSkyline(), [])

    const { material, time } = useMemo(() => {

        const timeUniform: IUniform<number> = { value: 0 }

        return {
            time: timeUniform,
            material: new ShaderMaterial({
                uniforms: { time: timeUniform },
                vertexShader,
                fragmentShader,
                vertexColors: true,
                toneMapped: false,
            }),
        }
    }, [])

    useEffect(() => {
        return () => {
            geometry.dispose()
            material.dispose()
        }
    }, [geometry, material])

    useFrame((_, delta) => {
        advanceTime(time, delta)
    })

    return (
        <mesh
            position={props.position}
            scale={props.scale}
            geometry={geometry}
            material={material}
        />
    )
}

export default City
