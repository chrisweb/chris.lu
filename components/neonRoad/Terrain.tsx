'use client'

import { useMemo, useEffect } from 'react'
import type { RefObject } from 'react'
import { MeshStandardMaterial, PlaneGeometry, DataTexture, RedFormat, LinearFilter, Color } from 'three'
import type { Mesh } from 'three'
import { createNoise2D } from 'simplex-noise'
import type { RoadReflection } from './lib/RoadReflection'
import { removeAmbientReflection } from './lib/helpers'

export interface ITerrainProps {
    zPositions: number[]
    // refs to the terrain meshes, used by the animation loop
    meshesRef: RefObject<Mesh[]>
    reflection: RoadReflection
}

// a hex color as glsl vector (three.js converts it to linear values)
function toGlsl(hexColor: string): string {
    const { r, g, b } = new Color(hexColor)
    return `vec3(${r.toFixed(5)}, ${g.toFixed(5)}, ${b.toFixed(5)})`
}

// the grid gets calculated for every pixel instead of being a texture, it is
// sharp at any distance and needs no memory (as textures the grid and its
// glow map used 340MB): 32 x 64 cells, the 12 in the middle are the road
const GRID_FRAGMENT = /* glsl */`
    vec2 cell = vUv * vec2(32.0, 64.0);
    vec2 pixel = fwidth(cell);
    vec2 distanceToLine = abs(fract(cell - 0.5) - 0.5);

    // a line is never thinner than a pixel, far away it fades instead,
    // or the lines close to the horizon would flicker
    const vec2 LINE_WIDTH = vec2(1.0 / 128.0);
    vec2 drawnWidth = clamp(LINE_WIDTH, pixel * 0.5, vec2(0.5));
    vec2 line = smoothstep(drawnWidth + pixel * 0.75, drawnWidth - pixel * 0.75, distanceToLine);
    line *= LINE_WIDTH / drawnWidth;
    line = mix(line, LINE_WIDTH * 2.0, clamp(pixel * 2.0 - 1.0, 0.0, 1.0));

    float gridLine = mix(line.x, 1.0, line.y);

    // the distance to the edge of the road, below zero are the mountains
    float roadEdge = 6.0 - abs(cell.x - 16.0);
    float road = smoothstep(pixel.x * -0.5, pixel.x * 0.5, roadEdge);

    // the lines on both edges belong to the road, including the half that is outside
    // of it, or that half would have the color of the mountains
    float outside = drawnWidth.x + pixel.x * 0.75;
    float roadLine = smoothstep(-outside - pixel.x * 0.5, -outside, roadEdge);

    vec3 surfaceColor = mix(${toGlsl('#03051c')}, ${toGlsl('#0a021b')}, road);
    vec3 lineColor = mix(${toGlsl('#00feff')}, ${toGlsl('#ff00aa')}, roadLine);

    diffuseColor.rgb = mix(surfaceColor, lineColor, gridLine);
`

// how much the road reflects: 0 is not at all, 1 is a mirror
const ROAD_REFLECTION = 0.75

// how much the reflection gets blurred (in the direction of the road, like on wet
// asphalt), with a lot more than this the single samples become visible
const ROAD_BLUR = 0.007

// where the light of the sun on the road ends (0 is the horizon, 0.5 the lower edge of the
// image), together with SUN_REFLECTION_HEIGHT it fills about a third of the road
const SUNLIGHT_END = 0.4

const REFLECTION_UNIFORMS_VERTEX = /* glsl */`
    uniform mat4 reflectionMatrix;
    varying vec4 vReflection;
`

const REFLECTION_VERTEX = /* glsl */`
    #include <project_vertex>
    vReflection = reflectionMatrix * modelMatrix * vec4(transformed, 1.0);
`

const REFLECTION_UNIFORMS_FRAGMENT = /* glsl */`
    uniform sampler2D reflectionMap;
    varying vec4 vReflection;
`

const REFLECTION_FRAGMENT = /* glsl */`
    vec2 mirrored = vReflection.xy / vReflection.w;
    vec3 reflection = vec3(0.0);

    // the weights of the 13 samples add up to 49
    for (int i = -6; i <= 6; i++) {
        float offset = float(i);
        reflection += texture2D(reflectionMap, mirrored + vec2(0.0, offset * ${ROAD_BLUR.toFixed(4)})).rgb * (7.0 - abs(offset)) / 49.0;
    }

    // the flatter the view, the more a surface reflects: strong far away, weak in front of the camera
    float fromAbove = dot(normalize(vViewPosition), (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    float reflectivity = pow(1.0 - clamp(fromAbove, 0.0, 1.0), 2.0) * ${ROAD_REFLECTION.toFixed(2)};

    // the light of the sun must not reach the camera
    outgoingLight -= totalSpecular * road * smoothstep(0.0, ${SUNLIGHT_END.toFixed(2)}, fromAbove);

    // reflect less on the lines, so they stay visible
    reflectivity *= road * (1.0 - gridLine * 0.6);

    // mostly add the reflection to the light on the road, or its warm glow would disappear
    outgoingLight = outgoingLight * (1.0 - reflectivity * 0.4) + reflection * reflectivity;

    #include <opaque_fragment>
`

function createTerrainMaterial(displacementMap: DataTexture, reflection: RoadReflection): MeshStandardMaterial {

    const material = new MeshStandardMaterial({
        displacementMap: displacementMap,
        displacementScale: 0.5,
        emissive: '#11166c',
        emissiveIntensity: 0.02,
        toneMapped: false,
        roughness: 0.75,
        metalness: 0.7,
    })

    // without a color texture three.js does not pass the uv to the shader
    material.defines = { ...material.defines, USE_UV: '' }

    material.onBeforeCompile = (shader) => {

        shader.uniforms.reflectionMap = reflection.map
        shader.uniforms.reflectionMatrix = reflection.matrix

        shader.vertexShader = REFLECTION_UNIFORMS_VERTEX + shader.vertexShader
            .replace('#include <project_vertex>', REFLECTION_VERTEX)

        shader.fragmentShader = REFLECTION_UNIFORMS_FRAGMENT + removeAmbientReflection(shader.fragmentShader)
            .replace('#include <map_fragment>', GRID_FRAGMENT)
            // only the lines glow
            .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= gridLine;')
            .replace('#include <opaque_fragment>', REFLECTION_FRAGMENT)
    }

    return material
}

// displacement map resolution (x = across the road, y = along the road)
const WIDTH = 32
const HEIGHT = 64

const inRange = (value: number, range: [number, number]) =>
    value >= range[0] && value <= range[1]

// procedurally generate a grayscale heightmap, one byte per pixel
function generateDisplacementData(): Uint8Array {

    const noise2D = createNoise2D()
    const data = new Uint8Array(WIDTH * HEIGHT)

    for (let x = 0; x < WIDTH; x++) {
        const nx = x / WIDTH

        for (let y = 0; y < HEIGHT; y++) {
            const ny = y / HEIGHT

            let frequency = 0
            let amplitude = 0
            let seaLevelModifier = 0
            let limitHeightSteps = 0

            if (x <= 4 || x >= 27) {
                // outer mountains
                frequency = 10
                amplitude = 1
                seaLevelModifier = 0.4
                limitHeightSteps = 6
            } else if (inRange(x, [4, 6]) || inRange(x, [25, 27])) {
                // hills
                frequency = 8
                amplitude = 0.4
                seaLevelModifier = 0.5
                limitHeightSteps = 12
            } else if (inRange(x, [6, 9]) || inRange(x, [22, 25])) {
                // road edge
                frequency = 6
                amplitude = 0.15
                seaLevelModifier = 0.5
                limitHeightSteps = 24
            }

            let elevation: number

            if (inRange(x, [9, 22])) {
                // road (flat)
                elevation = 0
            } else if (y < 2 || y > HEIGHT - 2) {
                // top/bottom flat seam for continuity
                elevation = x <= 4 || x >= 27 ? 0.2 : 0.05
            } else {
                // value2d in [-1, 1)
                const value2d = noise2D(nx * frequency, ny * frequency) * amplitude
                elevation = (value2d + 1) / 2 // -> [0, 1)
                elevation = elevation - seaLevelModifier // lower sea level
                elevation = Math.round(elevation * limitHeightSteps) / limitHeightSteps // quantize
            }

            // rows are stored bottom-up (texture v axis), so flip y
            data[(HEIGHT - 1 - y) * WIDTH + x] = Math.round(Math.min(Math.max(elevation, 0), 1) * 255)
        }
    }

    return data
}

const Terrain: React.FC<ITerrainProps> = (props) => {

    const { reflection } = props

    // single channel data texture, shared by all terrain tiles
    const displacementMap = useMemo(() => {
        const texture = new DataTexture(generateDisplacementData(), WIDTH, HEIGHT, RedFormat)
        // sample smoothly like the canvas texture this replaced
        texture.magFilter = LinearFilter
        texture.minFilter = LinearFilter
        texture.needsUpdate = true
        return texture
    }, [])

    // one geometry and one material shared by all terrain tiles
    const geometry = useMemo(() => new PlaneGeometry(1, 1, 16, 32), [])

    const material = useMemo(() => createTerrainMaterial(displacementMap, reflection), [displacementMap, reflection])

    // dispose the resources created here
    useEffect(() => {
        return () => {
            geometry.dispose()
            material.dispose()
            displacementMap.dispose()
        }
    }, [geometry, material, displacementMap])

    return (
        <>
            {props.zPositions.map((zPosition, index) => (
                <mesh
                    key={zPosition}
                    geometry={geometry}
                    material={material}
                    rotation={[-Math.PI * 0.5, 0, 0]}
                    position={[0, 0, zPosition]}
                    receiveShadow={true}
                    ref={(terrainMesh: Mesh | null) => {
                        if (terrainMesh) {
                            props.meshesRef.current[index] = terrainMesh
                        }
                    }}
                />
            ))}
        </>
    )
}

Terrain.displayName = 'TerrainMeshComponent'

export default Terrain
