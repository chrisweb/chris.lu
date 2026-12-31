'use client'

import type { Vector3 } from '@react-three/fiber'

interface IProps {
    position: Vector3
    scale: Vector3
}

// 1 shows the plain colors, less is darker, this also changes its reflection on the road
const SUN_BRIGHTNESS = 0.8

// how much of the sun the road reflects, from the horizon (0.25) to the top of the sun (1),
// the higher the value the further the reflection reaches towards the viewer
const SUN_REFLECTION_HEIGHT = 0.65

const vertexShader = /* glsl */`
    varying vec2 vUv;

    void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`

const fragmentShader = /* glsl */`
    varying vec2 vUv;

    // the gaps between the stripes: center and half of the height,
    // measured from the top (0.0) to the bottom (1.0) of the sun
    const vec2 GAPS[9] = vec2[9](
        vec2(0.3895, 0.0056),
        vec2(0.4556, 0.0101),
        vec2(0.5196, 0.0107),
        vec2(0.5851, 0.0123),
        vec2(0.6484, 0.0145),
        vec2(0.7147, 0.0137),
        vec2(0.7804, 0.0161),
        vec2(0.8547, 0.0189),
        vec2(0.9394, 0.0216)
    );

    void main() {

        float fromTop = 1.0 - vUv.y;
        float pixel = fwidth(fromTop);

        float radius = length(vUv - 0.5);
        float alpha = 1.0 - smoothstep(0.5 - fwidth(radius), 0.5, radius);

        for (int i = 0; i < 9; i++) {
            alpha *= smoothstep(GAPS[i].y - pixel * 0.5, GAPS[i].y + pixel * 0.5, abs(fromTop - GAPS[i].x));
        }

        // the reflection is what a camera below the ground sees (see RoadReflection)
        if (cameraPosition.y < 0.0) {
            alpha *= 1.0 - smoothstep(0.25, ${SUN_REFLECTION_HEIGHT.toFixed(2)}, vUv.y);
        }

        // yellow, orange, pink
        vec3 color = mix(vec3(1.0, 0.914, 0.082), vec3(1.0, 0.816, 0.122), clamp(fromTop * 10.0, 0.0, 1.0));
        color = mix(color, vec3(0.988, 0.655, 0.098), clamp(fromTop * 10.0 - 1.0, 0.0, 1.0));
        color = mix(color, vec3(0.976, 0.443, 0.098), clamp(fromTop * 10.0 - 2.0, 0.0, 1.0));
        color = mix(color, vec3(0.976, 0.333, 0.188), clamp(fromTop * 10.0 - 3.0, 0.0, 1.0));
        color = mix(color, vec3(0.961, 0.239, 0.365), clamp(fromTop * 10.0 - 4.0, 0.0, 1.0));
        color = mix(color, vec3(1.0, 0.0, 0.667), clamp(fromTop * 2.0 - 1.0, 0.0, 1.0));

        // the colors above are sRGB values, three.js calculates with linear ones
        gl_FragColor = sRGBTransferEOTF(vec4(color, alpha));
        gl_FragColor.rgb *= ${SUN_BRIGHTNESS.toFixed(2)};

        #include <colorspace_fragment>
    }
`

const Sun: React.FC<IProps> = (props) => {

    return (
        <mesh
            position={props.position}
            scale={props.scale}
        >
            <planeGeometry />
            <shaderMaterial
                vertexShader={vertexShader}
                fragmentShader={fragmentShader}
                transparent={true}
                depthWrite={false}
                toneMapped={false}
            />
        </mesh>
    )
}

export default Sun
