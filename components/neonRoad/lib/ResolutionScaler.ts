interface IOptions {
    min?: number // lowest scale
    slowMs?: number // frames that take longer than this are too slow
    goodMs?: number // frames that are faster than this leave room for more pixels
}

interface IBefore {
    scale: number
    ms: number
}

// lowers the resolution when the frame rate is too low and raises it again
// when there is room, if a lower resolution does not help then the pixels are
// not the problem and it goes back to the resolution it had before
export class ResolutionScaler {

    private readonly min: number
    private readonly slowMs: number
    private readonly goodMs: number

    private scale = 1
    private average = 0 // smoothed frame time in ms
    private slowFor = 0 // seconds
    private goodFor = 0 // seconds
    private before: IBefore | null = null // state before the current series of drops
    private raiseAfter = 5 // good seconds needed before trying a higher scale
    private sinceRaise = Infinity
    private pause = 0
    private nextPause = 60

    constructor(private readonly apply: (scale: number) => void, options: IOptions = {}) {
        this.min = options.min ?? 0.5
        this.slowMs = options.slowMs ?? 20
        this.goodMs = options.goodMs ?? 17.5
    }

    // once per frame, delta in seconds
    update(delta: number): void {

        // switched tab, or the animation was paused
        if (delta > 0.2) return

        const ms = delta * 1000

        this.average = this.average ? this.average + (ms - this.average) * 0.06 : ms
        this.sinceRaise += delta

        if (this.pause > 0) {
            this.pause -= delta
            return
        }

        if (this.average > this.slowMs) {
            this.goodFor = 0
            this.slowFor += delta
            if (this.slowFor >= 1.2) {
                this.lower()
            }
        } else if (this.average < this.goodMs) {
            this.slowFor = 0
            this.before = null
            this.goodFor += delta
            if (this.goodFor > this.raiseAfter && this.scale < 1) {
                this.sinceRaise = 0
                this.setScale(this.scale + 0.05)
            }
        } else {
            this.slowFor = 0
            this.goodFor = 0
        }
    }

    private lower(): void {

        this.before ??= { scale: this.scale, ms: this.average }

        if (this.scale > this.min) {
            // a raise that failed quickly: wait longer before the next try
            if (this.sinceRaise < 10) {
                this.raiseAfter = Math.min(60, this.raiseAfter * 2)
            }
            this.setScale(this.scale - 0.1)
        } else if (this.average > this.before.ms * 0.9) {
            // even the lowest scale did not help
            this.setScale(this.before.scale)
            this.before = null
            this.pause = this.nextPause
            this.nextPause *= 4
        }
    }

    private setScale(scale: number): void {
        this.scale = Math.round(Math.min(1, Math.max(this.min, scale)) * 20) / 20
        this.slowFor = 0
        this.goodFor = 0
        this.average = 0
        this.apply(this.scale)
    }
}
