'use client'

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Canvas } from '@react-three/fiber'
import type { GLProps, RootState } from '@react-three/fiber'
import { PerspectiveCamera /*, OrbitControls, useDetectGPU, StatsGl*/ } from '@react-three/drei'
import { MathUtils } from 'three'
import NightSky from './NightSky'
import Sun from './Sun'
import SunLight from './SunLight'
import City from './City'
import Landscape from './Landscape'
import Resolution, { MAX_PIXEL_RATIO } from './Resolution'
import { CompileShaders, FirstFrames } from './Warmup'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import type { LoadingStep } from './loading/steps'
import styles from './container.module.css'

interface IProps {
    containerRef?: React.RefObject<HTMLDivElement | null>
    loadingStep: LoadingStep
    onLoadingStep: (step: LoadingStep) => void
}

// waiting: still loading, nothing gets drawn
// hidden: the first frames get drawn but are not visible yet
type SceneStatus = 'waiting' | 'hidden' | 'visible'

// on smaller screens the camera zooms in, to show the sun and the city bigger,
// the static image does the same: always change both (see container.module.css)
const ZOOM_MEDIA_QUERY = '(max-width: 1300px)'
const SMALL_SCREEN_ZOOM = 1.25

const getCameraZoom = (): number => window.matchMedia(ZOOM_MEDIA_QUERY).matches ? SMALL_SCREEN_ZOOM : 1

// for example when a phone gets rotated
const onCameraZoomChange = (callback: () => void) => {
    const mediaQuery = window.matchMedia(ZOOM_MEDIA_QUERY)
    mediaQuery.addEventListener('change', callback)
    return () => {
        mediaQuery.removeEventListener('change', callback)
    }
}

const NeonRoadCanvas: React.FC<IProps> = (props) => {

    // uncomment if you want to see what useDetectGPU returns
    //const gpuInfo = useDetectGPU()
    //if (process.env.NODE_ENV === 'development') {
    //console.log('useDetectGPU: ', gpuInfo)
    //}

    const { loadingStep, onLoadingStep } = props

    const sceneRef = useRef<HTMLDivElement>(null)

    const [statusState, setStatusState] = useState<SceneStatus>('waiting')
    const [isInViewState, setIsInViewState] = useState(true)
    const [isGpuLostState, setIsGpuLostState] = useState(false)
    const [pixelRatioState, setPixelRatioState] = useState<number | [number, number]>([1, MAX_PIXEL_RATIO])

    // the code is loaded as soon as this component is mounted
    useEffect(() => {
        onLoadingStep('trees')
    }, [onLoadingStep])

    // stop drawing when the header is scrolled out of view
    useEffect(() => {

        if (!sceneRef.current) return

        const observer = new IntersectionObserver((entries) => {
            setIsInViewState(entries[entries.length - 1].isIntersecting)
        }, { rootMargin: '100px' })

        observer.observe(sceneRef.current)

        return () => {
            observer.disconnect()
        }

    }, [])

    const compiledCallback = useCallback(() => {
        setStatusState('hidden')
    }, [])

    const drawnCallback = useCallback(() => {
        setStatusState('visible')
        onLoadingStep('done')
    }, [onLoadingStep])

    // the browser can take the GPU away at any time (driver update, too many tabs, ...),
    // show the static image until it comes back
    const canvasCreatedCallback = useCallback((state: RootState) => {
        state.gl.domElement.addEventListener('webglcontextlost', () => {
            setIsGpuLostState(true)
            // draw the first frames again before the scene gets visible again
            setStatusState(status => status === 'visible' ? 'hidden' : status)
        })
        state.gl.domElement.addEventListener('webglcontextrestored', () => {
            setIsGpuLostState(false)
        })
    }, [])

    const cameraZoom = useSyncExternalStore(onCameraZoomChange, getCameraZoom)

    const isDrawing = !isGpuLostState && (statusState === 'hidden' || (statusState === 'visible' && isInViewState))

    const aspect = (props.containerRef?.current?.clientWidth)
        ? props.containerRef.current.clientWidth / props.containerRef.current.clientHeight
        : 2

    // Optimize renderer properties
    const glProps: GLProps = {
        powerPreference: 'high-performance',
        // the effect composer has its own depth buffer and antialiasing (multisampling)
        depth: false,
        antialias: false,
        //unpackColorSpace: 'srgb',
        //drawingBufferColorSpace: 'display-p3',
        //unpackColorSpace: 'display-p3',
    }

    // hidden from screen readers, they get the alt text of the static image
    return (
        <div
            ref={sceneRef}
            className={`${styles.scene} ${statusState === 'visible' ? styles.sceneVisible : ''}`}
            aria-hidden="true"
        >
            <Canvas
                dpr={pixelRatioState}
                frameloop={isDrawing ? 'always' : 'never'}
                // https://docs.pmnd.rs/react-three-fiber/api/canvas#render-defaults
                // since three.js r182 PCFShadowMap is soft (Vogel disk + hardware PCF),
                // PCFSoftShadowMap ("soft") is deprecated and drei's <SoftShadows /> (PCSS
                // shader patch) produces invalid GLSL, so "percentage" (PCFShadowMap) it is
                shadows="percentage"
                gl={glProps}
                onCreated={canvasCreatedCallback}
            >
                <Resolution onPixelRatioChange={setPixelRatioState} />
                <PerspectiveCamera
                    makeDefault={true}
                    fov={68}
                    zoom={cameraZoom}
                    near={0.01}
                    far={3}
                    position={[0, 0.06, 1]}
                    // looks up a little (3 degrees), for more city and less road
                    rotation={[MathUtils.degToRad(3), 0, 0]}
                    aspect={aspect}
                />
                <color attach="background" args={['#2f0f30']} />
                <ambientLight color="#ecd7e2" intensity={15} />
                <NightSky
                    position={[0, 1, -2.1]}
                    scale={[20, 3, 1]}
                />
                <Sun
                    position={[0, 0.5, -1.6]}
                    scale={[2, 2, 0]}
                />
                <SunLight
                    position={[0, 0.5, -1.4]}
                    intensity={5}
                />
                <City
                    position={[0, 0.3, -1]}
                    scale={[1.76, 0.66, 1]}
                />
                <Landscape onLoadingStep={onLoadingStep} />
                {loadingStep === 'road' && statusState === 'waiting' && <CompileShaders onCompiled={compiledCallback} />}
                {statusState === 'hidden' && !isGpuLostState && <FirstFrames onDrawn={drawnCallback} />}
                {/* multisampling default is 8, 4 looks the same here and uses less memory */}
                <EffectComposer multisampling={4}>
                    <Bloom
                        luminanceThreshold={0.1}
                        intensity={0.6}
                        luminanceSmoothing={0.025}
                        // mipmap blur for better performance
                        mipmapBlur
                    />
                </EffectComposer>
                {/* the following components can be useful in development */}
                {/*<axesHelper />*/}
                {/*<OrbitControls camera={cameraRef.current} />*/}
                {/*<StatsGl />*/}
                {/* GUI: https://github.com/pmndrs/leva */}
            </Canvas>
        </div>
    )
}

NeonRoadCanvas.displayName = 'NeonRoadCanvas'

export default NeonRoadCanvas