import { HalfFloatType, Matrix4, PerspectiveCamera, Vector2, Vector3, WebGLRenderTarget } from 'three'
import type { Camera, IUniform, Scene, Texture, WebGLRenderer } from 'three'

// compared to the resolution of the scene, the reflection is blurred anyway
const RESOLUTION_SCALE = 0.5

// from clip space (-1 to 1) to texture coordinates (0 to 1)
const TO_TEXTURE_COORDINATES = new Matrix4()
    .makeTranslation(0.5, 0.5, 0.5)
    .scale(new Vector3(0.5, 0.5, 0.5))

// draws what a mirror on the ground (y = 0) shows: the scene, seen by a camera
// that is as far below the ground as the real one is above it
export class RoadReflection {

    readonly map: IUniform<Texture | null> = { value: null }
    readonly matrix: IUniform<Matrix4> = { value: new Matrix4() }

    private readonly target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 })
    private readonly mirroredCamera = new PerspectiveCamera()
    private readonly size = new Vector2()

    render(gl: WebGLRenderer, scene: Scene, camera: Camera): void {

        gl.getDrawingBufferSize(this.size).multiplyScalar(RESOLUTION_SCALE).ceil()

        // does nothing if the size is still the same
        this.target.setSize(this.size.x, this.size.y)

        const { position, quaternion } = camera

        this.mirroredCamera.position.set(position.x, -position.y, position.z)
        this.mirroredCamera.quaternion.set(-quaternion.x, quaternion.y, -quaternion.z, quaternion.w)
        this.mirroredCamera.projectionMatrix.copy(camera.projectionMatrix)
        this.mirroredCamera.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
        this.mirroredCamera.updateMatrixWorld()

        this.matrix.value
            .copy(TO_TEXTURE_COORDINATES)
            .multiply(this.mirroredCamera.projectionMatrix)
            .multiply(this.mirroredCamera.matrixWorldInverse)

        // the road can not show the reflection while the reflection gets drawn
        this.map.value = null

        // the shadows of the last frame are good enough
        const { autoUpdate } = gl.shadowMap

        gl.shadowMap.autoUpdate = false
        gl.setRenderTarget(this.target)
        gl.render(scene, this.mirroredCamera)
        gl.setRenderTarget(null)
        gl.shadowMap.autoUpdate = autoUpdate

        this.map.value = this.target.texture

        // the loading screen counts the draw calls to know if the scene got drawn
        gl.info.reset()
    }

    dispose(): void {
        this.target.dispose()
    }
}
