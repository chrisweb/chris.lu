import { MeshDepthMaterial } from 'three'
import type { IUniform, Material, MeshStandardMaterial } from 'three'
import { removeAmbientReflection } from './helpers'

export interface IWindOptions {
    time: IUniform<number>
    isLeaves: boolean
}

export interface ILineStyle {
    color: string
    brightness: number // 1 is the plain color, more makes it glow
}

const WIND_UNIFORMS = /* glsl */`
    uniform float windTime;

    #ifdef IS_LEAVES
        // the same for all vertices of a leaf
        attribute float leafPhase;
    #endif
`

// moves the vertices of a palm, y is up and all leaves are attached to the top of the trunk
const WIND_VERTEX = /* glsl */`
    #include <begin_vertex>

    const float TRUNK_HEIGHT = 13.3;
    const float TRUNK_STRENGTH = 0.5; // how far the top of the trunk moves
    const float LEAVES_STRENGTH = 0.015; // how much the leaves move on their own

    vec3 palmPosition = instanceMatrix[3].xyz;

    // depends on the position, so the wind travels along the road
    // from palm to palm instead of moving all of them the same way
    float windPhase = windTime * 1.2 + palmPosition.z * 4.0 + palmPosition.x * 5.0;
    float gust = 0.65 + 0.35 * sin(windTime * 0.37 + palmPosition.z * 2.0);
    float sway = (sin(windPhase) + 0.2 * sin(windPhase * 2.3 + 1.0)) * gust * TRUNK_STRENGTH;

    // every palm is rotated differently, but the wind blows across the road for all of them
    vec3 windDirection = normalize(transpose(mat3(instanceMatrix)) * vec3(1.0, 0.0, 0.3));

    #ifdef IS_LEAVES
        // palm leaves are stiff, so they do not bend: the crown follows the top of
        // the trunk and tilts with it, the leaves on one side go down and on the other up
        vec3 fromCrown = position - vec3(0.0, TRUNK_HEIGHT, 0.0);
        float tilt = sway * 2.0 / TRUNK_HEIGHT;

        transformed += windDirection * (sway + fromCrown.y * tilt);
        transformed.y -= dot(fromCrown, windDirection) * tilt;

        // and every leaf bobs a little where it is attached
        transformed.y += sin(windTime * 1.7 + leafPhase) * length(fromCrown.xz) * gust * LEAVES_STRENGTH;
    #else
        // the trunk bends more at the top, the roots do not move
        float height = position.y / TRUNK_HEIGHT;
        transformed += windDirection * sway * height * height;
    #endif
`

// the green of the lines in the texture (as linear value)
const TEXTURE_LINE_GREEN = '0.708'

// the texture has green lines on black, for another color only their brightness gets used
const EMISSIVE_FRAGMENT = /* glsl */`
    #ifdef HAS_LINE_COLOR
        totalEmissiveRadiance *= texture2D(emissiveMap, vEmissiveMapUv).g / ${TEXTURE_LINE_GREEN};
    #else
        #include <emissivemap_fragment>
    #endif
`

function addWind<T extends Material>(material: T, options: IWindOptions): T {

    if (options.isLeaves) {
        material.defines = { ...material.defines, IS_LEAVES: '' }
    }

    material.onBeforeCompile = (shader) => {
        shader.uniforms.windTime = options.time
        shader.vertexShader = WIND_UNIFORMS + shader.vertexShader.replace('#include <begin_vertex>', WIND_VERTEX)
        shader.fragmentShader = removeAmbientReflection(shader.fragmentShader)
            .replace('#include <emissivemap_fragment>', EMISSIVE_FRAGMENT)
    }

    return material
}

// a copy of the material, because drei caches the ones of the model
export function createPalmMaterial(original: MeshStandardMaterial, options: IWindOptions, lineStyle?: ILineStyle): MeshStandardMaterial {

    const material = original.clone()

    if (lineStyle) {
        material.emissive.set(lineStyle.color)
        material.emissiveIntensity = lineStyle.brightness
        material.defines = { ...material.defines, HAS_LINE_COLOR: '' }
    }

    return addWind(material, options)
}

// shadows get drawn with their own material, without the wind they would stand still
export function createPalmShadowMaterial(options: IWindOptions): MeshDepthMaterial {
    return addWind(new MeshDepthMaterial(), options)
}
