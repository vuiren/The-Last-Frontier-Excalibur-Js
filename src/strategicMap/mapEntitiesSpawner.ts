import { Scene, vec, Vector } from "excalibur";
import { Faction, MapNodeOwnership, UnitType } from "../constants";
import { MapNode } from "./mapNode";
import { MapManager } from "./mapManager";
import { EdgeActor } from "./edgeActor";
import { MapPawn } from "./mapPawn";
import { StartFightButton } from "./mapHud/startFightButton";

export class MapEntitiesSpawner {
    constructor(
        private readonly scene: Scene,
        private readonly mapManager: MapManager,
    ) { }

    createMapNode(pos: Vector, nodeId: string, owner: MapNodeOwnership) {
        const mapNode = new MapNode(pos, nodeId, owner)
        this.mapManager.addNode(mapNode)

        this.scene.add(mapNode);

        return mapNode;
    }

    createMapNodeConnection(node1: MapNode, node2: MapNode) {
        const connection = new EdgeActor(node1, node2)
        this.scene.add(connection)

        this.mapManager.connectMapNodes(node1, node2)

        return connection
    }

    createMapPawn(mapNode: MapNode, faction: Faction, unitType: UnitType) {
        const pawn = new MapPawn(mapNode, faction, unitType)
        this.scene.add(pawn)

        this.mapManager.placePawn(pawn, mapNode)
        //   this.mapHudLayer.createHudForPawn(pawn, mapNode)

        return pawn;
    }

    createStartFightButton(mapNode: MapNode) {
        const startFightFunc = (mapNode: MapNode) => {
            this.startFightFunc(mapNode)
        }

        const nodePos = mapNode.globalPos.add(vec(0, -72))
        const button = new StartFightButton(nodePos, mapNode, startFightFunc)
        this.scene.add(button)

        this.mapManager.registerStartFightButton(button, mapNode)
        return button
    }

    startFightFunc(mapNode: MapNode) {
        const pawns = this.mapManager.getPawnsAt(mapNode)
        const friendlyUnitTypes = pawns.filter(x => x.faction === Faction.Player).map(x => x.unitType)
        const enemyUnitTypes = pawns.filter(x => x.faction === Faction.Enemy).map(x => x.unitType)

        this.scene.engine.goToScene("flatFightLevel", { sceneActivationData: { friendlyUnitTypes, enemyUnitTypes, nodeId: mapNode.nodeId } })
    }
}