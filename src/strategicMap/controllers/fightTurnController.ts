import { MapEntitiesSpawner } from "../mapEntitiesSpawner";
import { MapManager } from "../mapManager";
import { BaseTurnController } from "./baseTurnController";

export class FightTurnController extends BaseTurnController {
    constructor(
        private readonly entitiesSpawner: MapEntitiesSpawner,
        private readonly mapManager: MapManager
    ) { super() }

    activate(_onComplete: () => void): void {
        super.activate(_onComplete)

        for (const node of this.mapManager.ContestedMapNodes) {
            this.entitiesSpawner.createStartFightButton(node);
        }
    }
}