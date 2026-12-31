// the steps of the loading screen, in the order in which they happen
export const LOADING_STEPS = [
    { id: 'code', message: 'Rewinding the tape' }, // download of the 3D code
    { id: 'trees', message: 'Planting trees' }, // download of the palm model
    { id: 'mountains', message: 'Procedurally generating mountains' },
    { id: 'road', message: 'Straightening the road lines' }, // shaders and first frames
] as const

export type LoadingStep = typeof LOADING_STEPS[number]['id'] | 'done'
