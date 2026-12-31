'use client'

import { useEffect } from 'react'
import { catchError } from 'next/error'
import type { ErrorInfo } from 'next/error'
import styles from './screen.module.css'

// an error in the 3D animation (no WebGL, a failed download, ...) must not
// take down the page, the static header image stays visible behind the message
function AnimationError(_props: object, { error }: ErrorInfo) {

    useEffect(() => {
        console.error(error)
    }, [error])

    return (
        <div className={styles.loadingContainer}>
            <span className={styles.loadingText} role="status">Sorry, the 3D animation can not be displayed</span>
        </div>
    )
}

export default catchError(AnimationError)
