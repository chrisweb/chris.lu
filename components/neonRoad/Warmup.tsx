'use client'

import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { WebGLRenderTarget } from 'three'

// in milliseconds, usually it takes less than half of it, but on a busy device (for example
// when other tabs draw too) the browser may report very late, or never, that the shaders are
// ready, what is not compiled by then gets compiled by the first frame
const COMPILE_TIME_LIMIT = 1000

interface ICompileShadersProps {
    onCompiled: () => void
}

// compiles the shaders before the first frame gets drawn, the browser can do that
// in the background, while during the first frame it would block the page
export const CompileShaders: React.FC<ICompileShadersProps> = ({ onCompiled }) => {

    const gl = useThree(state => state.gl)
    const scene = useThree(state => state.scene)
    const camera = useThree(state => state.camera)

    useEffect(() => {

        let isCancelled = false
        let startTimeoutId: ReturnType<typeof setTimeout> | undefined
        let limitTimeoutId: ReturnType<typeof setTimeout> | undefined

        const compile = async () => {

            // the effect composer draws into a render target, which needs other
            // shaders than drawing to the screen, so compile them for a target
            const renderTarget = new WebGLRenderTarget(1, 1)

            gl.setRenderTarget(renderTarget)
            const compilation = gl.compileAsync(scene, camera)
            gl.setRenderTarget(null)

            const timeLimit = new Promise((resolve) => {
                limitTimeoutId = setTimeout(resolve, COMPILE_TIME_LIMIT)
            })

            await Promise.race([compilation, timeLimit])
            renderTarget.dispose()
        }

        // wait for the next paint, so that the loading screen can show this step
        const frameId = requestAnimationFrame(() => {
            startTimeoutId = setTimeout(() => {
                compile()
                    .catch((error: unknown) => {
                        // not fatal, what is missing gets compiled by the first frame
                        console.warn('compiling the shaders failed: ', error)
                    })
                    .finally(() => {
                        if (!isCancelled) {
                            onCompiled()
                        }
                    })
            })
        })

        return () => {
            isCancelled = true
            cancelAnimationFrame(frameId)
            clearTimeout(startTimeoutId)
            clearTimeout(limitTimeoutId)
        }

    }, [gl, scene, camera, onCompiled])

    return null
}

interface IFirstFramesProps {
    onDrawn: () => void
}

const FRAMES_TO_DRAW = 2

// the first frames upload the textures and are slow, so they get drawn while the scene is still hidden
export const FirstFrames: React.FC<IFirstFramesProps> = ({ onDrawn }) => {

    const drawnFramesRef = useRef(0)

    // priority 2 is after the effect composer, which has priority 1
    useFrame(({ gl }) => {

        // zero as long as the effect composer is not ready
        if (gl.info.render.calls === 0) return

        drawnFramesRef.current++

        if (drawnFramesRef.current === FRAMES_TO_DRAW) {
            onDrawn()
        }
    }, 2)

    return null
}
