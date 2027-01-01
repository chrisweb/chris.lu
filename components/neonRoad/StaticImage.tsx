import Image from 'next/image'
import fallback from '@/public/assets/images/neonroad/fallback.png'
import styles from './container.module.css'

interface IProps {
    altText: string
}

const StaticImage: React.FC<IProps> = (props) => {

    const { altText } = props

    return (
        <div className={styles.staticImage}>
            <Image
                src={fallback}
                alt={altText}
                fill
                style={{
                    objectFit: 'cover',
                    objectPosition: 'center',
                }}
                sizes="100vw"
                quality={90}
                fetchPriority="high"
                loading="eager"
                placeholder="blur"
            />
        </div>
    )
}

export default StaticImage