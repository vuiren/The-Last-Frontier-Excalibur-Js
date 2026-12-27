import { Engine, Scene, SceneActivationContext, vec } from "excalibur";
import { MapEntitiesSpawner } from "./mapEntitiesSpawner";
import { MapManager } from "./mapManager";
import { Faction, FightResultSceneData, MapNodeOwnership, Turn, TURN_LABEL, UnitType } from "../constants";
import { NodePanel } from "./nodePanel";
import { TurnManager } from "./managers/turnManager";
import { PawnsPositioningManager as PawnsPositioningManager } from "./managers/pawnsPositioningManager";

export class StrategicMap extends Scene {
    private readonly mapManager: MapManager = new MapManager();
    private readonly nodePanel: NodePanel = new NodePanel();
    private turnManager!: TurnManager;
    private pawnsPositioningManager!: PawnsPositioningManager;
    private entitiesSpawner!: MapEntitiesSpawner;

    override onInitialize(engine: Engine): void {
        this.entitiesSpawner = new MapEntitiesSpawner(this, this.mapManager)
        this.pawnsPositioningManager = new PawnsPositioningManager(this.mapManager)
        this.turnManager = new TurnManager(Turn.Player, this.mapManager, this, this.entitiesSpawner, this.pawnsPositioningManager);

        this.wireUI()

        this.mapManager.customEvents.on('nodeHovered', (x) => {
            this.nodePanel.show(x.mapNode)
        })

        this.createLevel()
        this.camera.pos = vec(0, 500);
        this.entitiesSpawner.createMapPawn(this.mapManager.mapNodes[0], Faction.Player, UnitType.Soldier)
        this.entitiesSpawner.createMapPawn(this.mapManager.mapNodes[0], Faction.Player, UnitType.Soldier)
        this.entitiesSpawner.createMapPawn(this.mapManager.mapNodes[3], Faction.Enemy, UnitType.Zombie)
        this.entitiesSpawner.createMapPawn(this.mapManager.mapNodes[4], Faction.Enemy, UnitType.Zombie)

        this.pawnsPositioningManager.positionAllPawns()
        this.turnManager.start();
    }

    override onActivate(context: SceneActivationContext<FightResultSceneData, undefined>): void {
        const tacticalMapUi = document.getElementById("tactical-map-ui") as HTMLElement
        tacticalMapUi.hidden = true

        const strategicMapUi = document.getElementById("strategic-map-ui") as HTMLElement
        strategicMapUi.hidden = false

        const result = context.data;

        if (!result) return;

        const node = this.mapManager.mapNodes.find(
            x => x.nodeId === result.nodeId
        );

        if (!node) return;
        const nodePawns = this.mapManager.getPawnsAt(node)

        if (result.outcome === 'draw') {
            node.owner = MapNodeOwnership.Neutral;
            nodePawns.forEach(x => {
                this.mapManager.removePawn(x)
                x.kill()
            })
        }

        if (result.outcome === 'won') {
            node.owner = MapNodeOwnership.Player;
            nodePawns.filter(x => x.faction === Faction.Enemy).forEach(x => {
                this.mapManager.removePawn(x)
                x.kill()
            })
        }

        if (result.outcome === "lost") {
            node.owner = MapNodeOwnership.Enemy
            nodePawns.filter(x => x.faction === Faction.Player).forEach(x => {
                this.mapManager.removePawn(x)
                x.kill()
            })
        }

        this.mapManager.removeStartFightButton(node);
        this.turnManager.completeFight(node)
    }

    override onDeactivate(context: SceneActivationContext) {
        const tacticalMapUi = document.getElementById("tactical-map-ui") as HTMLElement
        tacticalMapUi.hidden = false

        const strategicMapUi = document.getElementById("strategic-map-ui") as HTMLElement
        strategicMapUi.hidden = true
    }

    private wireUI() {
        const endTurnButton = document.getElementById("end-turn-button") as HTMLButtonElement
        endTurnButton.addEventListener('click', () => {
            this.turnManager.endPlayerTurn();
        })

        const fightButton = document.getElementById("fight-button") as HTMLButtonElement
        fightButton.addEventListener('click', () => {
            this.engine.goToScene('fight');
        })

        const currentTurnText = document.getElementById("current-turn-text") as HTMLSpanElement
        this.turnManager.customEvents.on('turnChanged', (turnData) => {
            const ownerText = TURN_LABEL[turnData.currentTurn]
            currentTurnText.textContent = "Current turn: " + ownerText

            endTurnButton.disabled = turnData.currentTurn !== Turn.Player
        })
    }

    private createLevel() {
        const node0 = this.entitiesSpawner.createMapNode(vec(-500, 500), "node0", MapNodeOwnership.Player)

        const node1 = this.entitiesSpawner.createMapNode(vec(-400, 400), "node1", MapNodeOwnership.Neutral)
        const node2 = this.entitiesSpawner.createMapNode(vec(-400, 600), "node2", MapNodeOwnership.Neutral)

        this.entitiesSpawner.createMapNodeConnection(node0, node1)
        this.entitiesSpawner.createMapNodeConnection(node0, node2)

        const node3 = this.entitiesSpawner.createMapNode(vec(-300, 300), "node3", MapNodeOwnership.Neutral)
        const node4 = this.entitiesSpawner.createMapNode(vec(-300, 700), "node4", MapNodeOwnership.Neutral)

        this.entitiesSpawner.createMapNodeConnection(node1, node3)
        this.entitiesSpawner.createMapNodeConnection(node2, node4)

        const node5 = this.entitiesSpawner.createMapNode(vec(-200, 500), "node5", MapNodeOwnership.Neutral)
        this.entitiesSpawner.createMapNodeConnection(node5, node3)
        this.entitiesSpawner.createMapNodeConnection(node5, node4)

        const node6 = this.entitiesSpawner.createMapNode(vec(0, 300), "node6", MapNodeOwnership.Neutral)
        const node7 = this.entitiesSpawner.createMapNode(vec(0, 700), "node7", MapNodeOwnership.Neutral)

        this.entitiesSpawner.createMapNodeConnection(node5, node6)
        this.entitiesSpawner.createMapNodeConnection(node5, node7)

        const node8 = this.entitiesSpawner.createMapNode(vec(100, 500), "node8", MapNodeOwnership.Enemy)

        this.entitiesSpawner.createMapNodeConnection(node6, node8)
        this.entitiesSpawner.createMapNodeConnection(node7, node8)

        const node9 = this.entitiesSpawner.createMapNode(vec(250, 500), "node9", MapNodeOwnership.Enemy)
        this.entitiesSpawner.createMapNodeConnection(node8, node9)
    }
}