import { vec } from "excalibur";
import { Faction } from "../../constants";
import { MapManager } from "../mapManager";
import { MapNode } from "../mapNode";
import { MapPawn } from "../mapPawn";

export class PawnsPositioningManager {
    private readonly defaultMapNodeOffset = vec(0, -45)
    private readonly selectedOffset = vec(0, -15)
    private readonly pawnSpacing = 30 // horizontal gap between pawns on one node, tune to your sprite width

    constructor(private readonly mapManager: MapManager) {
        this.mapManager.customEvents.on('pawnMovePlanned', ({ pawn }) => this.positionPawn(pawn))
        this.mapManager.customEvents.on('pawnMoveCancelled', ({ pawn }) => this.positionPawn(pawn))
    }

    public positionAllPawns() {
        for (const node of this.mapManager.mapNodes) {
            this.positionPawnsAt(node)
        }
        this.mapManager.PawnsOnTheMove.forEach(p => this.positionWalkingPawn(p))
    }

    public positionPawn(pawn: MapPawn) {
        if (pawn.getTargetNode()) {
            this.positionWalkingPawn(pawn)
        }
        // Re-spread whoever is still standing on the owner node
        this.positionPawnsAt(pawn.getOwnerNode())
    }

    private positionPawnsAt(node: MapNode) {
        // getPawnsAt already excludes walkers, so only standing pawns are here
        const standing = this.mapManager.getPawnsAt(node)
            .sort((a, b) => this.factionOrder(a) - this.factionOrder(b))

        const basePos = node.pos.add(this.defaultMapNodeOffset)
        const count = standing.length

        standing.forEach((pawn, i) => {
            const xOffset = (i - (count - 1) / 2) * this.pawnSpacing
            const slotPos = basePos.add(vec(xOffset, 0))
            pawn.pos = pawn.selected ? slotPos.add(this.selectedOffset) : slotPos
        })
    }

    private positionWalkingPawn(pawn: MapPawn) {
        const targetNode = pawn.getTargetNode()!
        const middlePoint = pawn.getOwnerNode().pos.add(targetNode.pos).scale(0.5)
        pawn.pos = middlePoint.add(this.selectedOffset)
    }

    private factionOrder(pawn: MapPawn) {
        return pawn.faction === Faction.Player ? 0 : 1
    }
}