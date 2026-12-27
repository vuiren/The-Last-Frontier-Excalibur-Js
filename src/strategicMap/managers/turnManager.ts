import { EventEmitter, Scene } from "excalibur";
import { Turn, Faction, MapNodeOwnership } from "../../constants";
import { EnemyTurnController } from "../controllers/enemyTurnController";
import { FightTurnController } from "../controllers/fightTurnController";
import { PlayerTurnController } from "../controllers/playerTurnController";
import { MapEntitiesSpawner } from "../mapEntitiesSpawner";
import { MapManager } from "../mapManager";
import { MapNode } from "../mapNode";
import { PawnsPositioningManager } from "./pawnsPositioningManager";
import { GameOverStateController } from "../controllers/gameOverStateController";

export interface TurnEndPayload {
    previousTurn: Turn;
    currentTurn: Turn;
}

export interface TurnController {
    activate(onComplete: () => void): void;
    deactivate(): void;
}

export class TurnManager {
    public customEvents = new EventEmitter<{
        turnChanged: TurnEndPayload;
    }>();

    public currentTurn: Turn;

    private activeController?: TurnController;
    private transitioning = false;

    private readonly playerTurnController: PlayerTurnController;
    private readonly enemyTurnController: EnemyTurnController;
    private readonly fightTurnController: FightTurnController;
    private readonly gameOverStateTurnController: GameOverStateController;

    private readonly turnControllers: Record<Turn, TurnController>;

    constructor(
        currentTurn: Turn,
        private readonly mapManager: MapManager,
        private readonly scene: Scene,
        entitiesSpawner: MapEntitiesSpawner,
        private readonly pawnsPositioningManager: PawnsPositioningManager
    ) {
        this.currentTurn = currentTurn;

        this.playerTurnController = new PlayerTurnController(pawnsPositioningManager, mapManager);
        this.enemyTurnController = new EnemyTurnController(mapManager);
        this.fightTurnController = new FightTurnController(entitiesSpawner, mapManager);
        this.gameOverStateTurnController = new GameOverStateController(scene, mapManager)

        this.turnControllers = {
            [Turn.Player]: this.playerTurnController,
            [Turn.Enemy]: this.enemyTurnController,
            [Turn.Fight]: this.fightTurnController,
            [Turn.GameOver]: this.gameOverStateTurnController
        };
    }

    public start(): void {
        this.startTurn();
    }

    public endPlayerTurn(): void {
        if (this.currentTurn !== Turn.Player) return;

        this.playerTurnController.endTurn();
    }

    public completeFight(node: MapNode): void {
        if (this.currentTurn !== Turn.Fight) return;

        this.recalculateMapState();
        this.pawnsPositioningManager.positionAllPawns();
        this.mapManager.getPawnsAt(node).forEach(x => x.inFight = false)

        if (this.mapManager.ContestedMapNodes.length > 0) return;

        this.finishTurn();
    }

    private startTurn(): void {
        const controller = this.turnControllers[this.currentTurn];

        this.activeController = controller;

        controller.activate(
            () => this.finishTurn()
        );
    }

    private finishTurn(): void {
        if (this.transitioning) return;
        this.transitioning = true;

        this.activeController?.deactivate();
        this.activeController = undefined;

        // Currently movement is executed whenever a phase finishes.
        this.mapManager.movePawns();
        this.pawnsPositioningManager.positionAllPawns();

        this.recalculateMapState();

        const previousTurn = this.currentTurn;
        this.currentTurn = this.getNextTurn(previousTurn);

        this.customEvents.emit("turnChanged", {
            previousTurn,
            currentTurn: this.currentTurn,
        });

        this.transitioning = false;
        this.startTurn();
    }

    private getNextTurn(previousTurn: Turn): Turn {
        if (this.mapManager.EnemyPawns.length === 0 || this.mapManager.PlayerPawns.length === 0) {
            return Turn.GameOver
        }

        if (this.mapManager.ContestedMapNodes.length > 0) {
            return Turn.Fight;
        }

        if (previousTurn === Turn.Player) {
            return Turn.Enemy;
        }

        return Turn.Player;
    }

    private recalculateMapState(): void {
        for (const node of this.mapManager.mapNodes) {
            const allPawns = this.mapManager.getPawnsAt(node);

            const playerPawns = allPawns.filter(
                pawn => pawn.faction === Faction.Player
            );
            const enemyPawns = allPawns.filter(
                pawn => pawn.faction === Faction.Enemy
            );

            if (playerPawns.length > 0 && enemyPawns.length > 0) {
                node.changeOwnership(MapNodeOwnership.Contested);

                playerPawns.forEach(pawn => pawn.inFight = true);
                enemyPawns.forEach(pawn => pawn.inFight = true);
            } else if (enemyPawns.length > 0) {
                node.changeOwnership(MapNodeOwnership.Enemy);
            } else if (playerPawns.length > 0) {
                node.changeOwnership(MapNodeOwnership.Player);
            }
        }
    }
}