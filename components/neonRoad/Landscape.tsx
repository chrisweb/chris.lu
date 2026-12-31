'use client'

import { useCallback, useEffect, useMemo, useRef, useState, memo, Suspense } from 'react'
import { useFrame } from '@react-three/fiber'
import Terrain from './Terrain'
import Palms from './Palm'
import type { Mesh } from 'three'
import type { LoadingStep } from './loading/steps'
import { moveFromAToBInLoop } from './lib/helpers'
import { RoadReflection } from './lib/RoadReflection'

// three tiles get moved in a loop to create an endless road
const terrainZPositions = [0.5, -0.5, -1.5]

interface IReadyProps {
    onReady: () => void
}

// calls back as soon as everything next to it (in the same suspense boundary) is there
const Ready: React.FC<IReadyProps> = ({ onReady }) => {

    useEffect(() => {
        onReady()
    }, [onReady])

    return null
}

interface IProps {
    onLoadingStep: (step: LoadingStep) => void
}

const Landscape: React.FC<IProps> = ({ onLoadingStep }) => {

    const terrainMeshesRef = useRef<Mesh[]>([])

    const [hasTreesState, setHasTreesState] = useState(false)

    const treesReadyCallback = useCallback(() => {
        setHasTreesState(true)
        onLoadingStep('mountains')
    }, [onLoadingStep])

    const mountainsReadyCallback = useCallback(() => {
        onLoadingStep('road')
    }, [onLoadingStep])

    const reflection = useMemo(() => new RoadReflection(), [])

    useEffect(() => {
        return () => {
            reflection.dispose()
        }
    }, [reflection])

    useFrame(({ gl, scene, camera }, delta) => {
        moveFromAToBInLoop(delta, terrainMeshesRef.current, 1, 1)
        reflection.render(gl, scene, camera)
    })

    return (
        <>
            <Suspense fallback={null}>
                <Palms />
                <Ready onReady={treesReadyCallback} />
            </Suspense>
            {hasTreesState && (
                <>
                    <Terrain zPositions={terrainZPositions} meshesRef={terrainMeshesRef} reflection={reflection} />
                    <Ready onReady={mountainsReadyCallback} />
                </>
            )}
        </>
    )
}

export default memo(Landscape)
