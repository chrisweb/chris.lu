'use client'

import styles from './screen.module.css'
import { LOADING_STEPS } from './steps'
import type { LoadingStep } from './steps'

interface IProps {
    step: LoadingStep
}

const LoadingScreen: React.FC<IProps> = (props) => {

    const currentIndex = LOADING_STEPS.findIndex(({ id }) => id === props.step)

    // all steps are done
    if (currentIndex === -1) return null

    const message = LOADING_STEPS[currentIndex].message + '...'

    return (
        <div className={styles.loadingContainer}>
            <span className={styles.loadingText}>{message}</span>
            <div
                className={styles.progressBar}
                role="progressbar"
                aria-label="Loading the 3D animation"
                aria-valuemin={0}
                aria-valuemax={LOADING_STEPS.length}
                aria-valuenow={currentIndex}
                aria-valuetext={message}
            >
                {LOADING_STEPS.map(({ id }, index) => (
                    <span
                        key={id}
                        className={`${styles.progressStep} ${index < currentIndex ? styles.stepDone : ''} ${index === currentIndex ? styles.stepActive : ''}`}
                    />
                ))}
            </div>
        </div>
    )
}

export default LoadingScreen
