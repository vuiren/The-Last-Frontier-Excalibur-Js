import { PawnsPositioningManager as PawnsPositioningManager } from "../managers/pawnsPositioningManager";
import { MapManager } from "../mapManager";
import { MapNode } from "../mapNode";
import { MapPawn } from "../mapPawn";
import { BaseTurnController } from "./baseTurnController";

export class PlayerTurnController extends BaseTurnController {
    public selectedMapNode: MapNode | null = null
    private selectedPawns: MapPawn[] = []

    constructor(
        private readonly pawnsPositioningManager: PawnsPositioningManager,
        private readonly mapManager: MapManager
    ) {
        super()

        mapManager.customEvents.on('nodeClicked', x => {
            if (!this.isActive) return
            this.selectStartNode(x.mapNode)
        })
    }

    override deactivate(): void {
        super.deactivate()

        this.clearSelection();

        this.selectedPawns.forEach(pawn => {
            pawn.selected = false;
            // use your positioner here, if needed
        });
        this.selectedPawns.length = 0;
    }

    endTurn(): void {
        if (!this.isActive) return;

        const complete = this.onComplete;
        this.onComplete = undefined;
        complete?.();
    }

    private selectStartNode(mapNode: MapNode) {
        const newNodePawns = [...this.mapManager.getPawnsAt(mapNode)]

        if (mapNode === this.selectedMapNode) {
            if (newNodePawns.length === this.selectedPawns.length) return
            const nextPawn = newNodePawns[this.selectedPawns.length]
            nextPawn.selected = true
            this.pawnsPositioningManager.positionPawn(nextPawn)
            this.selectedPawns.push(nextPawn)
        } else {
            const neighbourClicked = this.selectedMapNode !== null && this.mapManager.areNeighbours(this.selectedMapNode, mapNode)

            this.selectedPawns.forEach(x => {
                if (neighbourClicked)
                    this.mapManager.planPawnMove(x, mapNode)
                x.selected = false;
                this.pawnsPositioningManager.positionPawn(x)
            })

            this.clearSelection()

            this.selectedPawns.length = 0

            if (!neighbourClicked) {
                this.selectedMapNode = mapNode;
                mapNode.selected = true;

                if (newNodePawns.length > 0) {
                    this.selectedPawns.push(newNodePawns[0])
                    newNodePawns[0].selected = true
                    this.pawnsPositioningManager.positionPawn(newNodePawns[0])
                }
            }
        }
    }

    private clearSelection() {
        if (this.selectedMapNode) this.selectedMapNode.selected = false;
        this.selectedMapNode = null;
    }
}