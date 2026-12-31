'use client'

import { useEffect, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { ResolutionScaler } from './lib/ResolutionScaler'

interface IProps {
    onPixelRatioChange: (pixelRatio: number) => void
}

export const MAX_PIXEL_RATIO = 1.5

// more pixels than this are not worth the memory and the time (a header on a 4K screen has 3.3 million)
const MAX_PIXELS = 3.6e6

const Resolution: React.FC<IProps> = ({ onPixelRatioChange }) => {

    const width = useThree(state => state.size.width)
    const height = useThree(state => state.size.height)

    const [scaleState, setScaleState] = useState(1)
    const scalerRef = useRef<ResolutionScaler>(null)

    useEffect(() => {

        const updatePixelRatio = () => {
            const screenRatio = Math.min(Math.max(window.devicePixelRatio, 1), MAX_PIXEL_RATIO)
            const highestRatio = Math.sqrt(MAX_PIXELS / (width * height))
            onPixelRatioChange(Math.min(screenRatio, highestRatio) * scaleState)
        }

        updatePixelRatio()

        // the pixel ratio changes with the browser zoom, which also resizes the window
        window.addEventListener('resize', updatePixelRatio)

        return () => {
            window.removeEventListener('resize', updatePixelRatio)
        }

    }, [width, height, scaleState, onPixelRatioChange])

    useFrame((_, delta) => {
        scalerRef.current ??= new ResolutionScaler(setScaleState)
        scalerRef.current.update(delta)
    })

    return null
}

export default Resolution
