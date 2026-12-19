import { Scene } from "excalibur";

export class CameraManager {
    scene: Scene;

    constructor(scene: Scene) {
        this.scene = scene
    }

    public moveCamera(movingCameraRight: boolean, movingCameraLeft: boolean, elapsed: number) {
        if (movingCameraRight) {
            const speed = 0.1;
            this.scene.camera.pos.x += speed * elapsed;
        }

        if (movingCameraLeft) {
            const speed = 0.1;
            this.scene.camera.pos.x -= speed * elapsed;
        }
    }
}