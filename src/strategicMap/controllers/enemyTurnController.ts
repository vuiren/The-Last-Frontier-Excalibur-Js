import { MapManager } from "../mapManager";
import { MapNode } from "../mapNode";
import { BaseTurnController } from "./baseTurnController";

export class EnemyTurnController extends BaseTurnController {
    public selectedMapNode: MapNode | null = null

    constructor(
        private readonly mapManager: MapManager
    ) { super() }

    activate(onComplete: () => void): void {
        super.activate(onComplete)

        const enemyMapPawns = this.mapManager.EnemyPawns;

        for (const pawn of enemyMapPawns) {
            const pawnNode = this.mapManager.getPawnNode(pawn);
            if (!pawnNode) continue;

            const neighbours = this.mapManager.getNeigbours(pawnNode);
            if (neighbours.length === 0) continue;

            this.mapManager.planPawnMove(pawn, neighbours[0]);
        }

        setTimeout(onComplete, 300);
    }
}