import { Scene, Timer } from "excalibur";
import { MapNodeOwnership } from "../../constants";
import { MapManager } from "../mapManager";
import { BaseTurnController } from "./baseTurnController";

export class GameOverStateController extends BaseTurnController {
    constructor(
        private readonly scene: Scene,
        private readonly mapManager: MapManager,
    ) { super() }

    activate(onComplete: () => void): void {
        super.activate(onComplete)

        let ownership: MapNodeOwnership | null = null;

        if (this.mapManager.EnemyPawns.length === 0) {
            ownership = MapNodeOwnership.Player;
        }
        else if (this.mapManager.PlayerPawns.length === 0) {
            ownership = MapNodeOwnership.Enemy;
        }

        if (ownership === null) {
            onComplete();
            return;
        }

        const nodes = [...this.mapManager.AllMapNodes];
        let index = 0;

        const timer = new Timer({
            interval: 300,
            repeats: true,
            action: () => {
                if (index >= nodes.length) {
                    timer.cancel();
                    onComplete();
                    return;
                }

                nodes[index].changeOwnership(ownership);
                index++;
            }
        });

        this.scene.add(timer);
        timer.start();
    }
}