import { Color, Engine, vec } from "excalibur";
import { Faction, FrontGroundYLevel, zLabels } from "../../constants";
import { Resources } from "../../resources";
import { Building } from "./building";
import { ProgressBar } from "../../progressBar";
import { EntitySpawner } from "../entitySpawner";
import { ActiveOrdersManager } from "../managers/activeOrdersManager";

export class InfectedBuilding extends Building {
    private progressBar: ProgressBar;
    private entitySpawner: EntitySpawner;
    private spawnProgressIncreaseRate: number = 0.1;
    private spawnProgress: number = 0;
    private spawnDelay = 5000;

    constructor(xPos: number, entitySpawner: EntitySpawner, activeOrders: ActiveOrdersManager) {
        const startPosition = vec(xPos, FrontGroundYLevel);
        const config = { name: 'InfectedBuilding', pos: startPosition, width: 16, height: 8, z: zLabels.Buildings, anchor: vec(0.5, 1) }
        super(config, activeOrders, Resources.InfectedFarmHouse, Faction.Enemy, 100);

        this.entitySpawner = entitySpawner;

        this.progressBar = new ProgressBar(vec(-8, -40), 16, 4, 0, this.spawnDelay, Color.Red);
        this.addChild(this.progressBar)
    }

    override onInitialize(engine: Engine): void {
        super.onInitialize(engine);
        engine.currentScene.add(this.progressBar);
    }

    override onPreUpdate(engine: Engine, delta: number): void {
        this.spawnProgress += this.spawnProgressIncreaseRate * delta;
        this.progressBar.setValue(this.spawnProgress, this.spawnDelay, 1000);

        if (this.spawnProgress >= this.spawnDelay) {
            this.spawnProgress = 0;
            this.entitySpawner.spawnEnemyUnit(this.pos.x, "enemyZombie");
        }
    }
}