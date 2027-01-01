import type { IUniform, Object3D } from 'three'

// delta is huge after a pause (for example when switching tabs), without the limit everything would jump
const limitDelta = (delta: number): number => Math.min(delta, 0.1)

// moves the clock of a shader forward, it stands still while the animation is paused
const advanceTime = (time: IUniform<number>, delta: number): void => {
    time.value += limitDelta(delta)
}

type MoveFromAToBInLoopType<Objects_Refs> = (delta: number, objectsRefs: Objects_Refs[], cameraZPosition: number, distanceToNextObject: number) => void

const moveFromAToBInLoop: MoveFromAToBInLoopType<Object3D> = (delta, objectsRefs, cameraZPosition, distanceToNextObject) => {

    const objectsBehindCamera = []
    const speed = 0.05
    const newZPosition = limitDelta(delta) * speed

    // move all the objects by newZPosition
    for (const object of objectsRefs) {

        object.position.z += newZPosition

        // check if object is behind the camera
        // if cameraZPosition is at z = +1 and
        // if an object 1 unit long, then 0.5 is its center
        // so if object z > (camera pos + half object length)
        // object z > +1.5 then it is outside of the field of view
        // and gets removed
        const removeWhenAtZ = cameraZPosition + (distanceToNextObject / 2)

        if (object.position.z > removeWhenAtZ) {
            objectsBehindCamera.push(object)
        }

    }

    for (const nextObject of objectsBehindCamera) {

        // order objects by their z position
        // from highest z position to lowest
        objectsRefs.sort((a, b) => b.position.z - a.position.z)

        // get the last object (if there is one)
        // last object is the one closest to the sun
        // and hence furthest away from the camera
        const lastObject = objectsRefs[objectsRefs.length - 1]

        // if there are no visible objects (if deltatime is very big
        // it might happen that all objects are out of the field of view)
        // to fix that, we put the first objects, at where the camera is
        // minus the distance to the objects center
        if (objectsBehindCamera.length === objectsRefs.length) {
            nextObject.position.z = cameraZPosition - (distanceToNextObject / 2)
        } else {
            // if there at least one object in front of the camera
            // then the next object is placed behind the last object
            nextObject.position.z = lastObject.position.z - distanceToNextObject
        }

        objectsBehindCamera.pop()

    }

}

function randomDegrees() {
    const min = 0
    const max = 360
    return Math.floor(Math.random() * (max - min + 1) + min)
}

// since three.js 0.188 standard materials also reflect the ambient light, like a bright sky
// all around them, the one of this scene is so strong that the mountains would turn white
function removeAmbientReflection(fragmentShader: string): string {
    return fragmentShader.replace('#include <lights_fragment_end>', `
        radiance = vec3(0.0);
        #include <lights_fragment_end>
    `)
}

export { advanceTime, moveFromAToBInLoop, randomDegrees, removeAmbientReflection }
