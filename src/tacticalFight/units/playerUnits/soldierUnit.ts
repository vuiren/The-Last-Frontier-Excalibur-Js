import { Color, Engine, Query, vec } from "excalibur";
import { HorizontalDirection } from "../../../constants";
import { UnitActivity } from "../unit";
import { EntitySpawner } from "../../entitySpawner";
import { GroupsManager } from "../../managers/groupsManager";
import { UnitConfig } from "../unitConfigs";
import { ResourcesManager } from "../../managers/resourcesManager";
import { CombatantComponent } from "../../components/components";
import { Barricade } from "../../buildings/barricade";
import { PlayerUnit } from "./playerUnit";
import { ProgressBar } from "../../../progressBar";

const Barricade_Build_Time = 10;

export class SoldierUnit extends PlayerUnit {
    private barricade!: Barricade

    private barricadeBuildIncrease: number = 0.001
    private barricadeBuildProgress: number = 0
    private barricadeBuildProgressBar!: ProgressBar

    constructor(
        posX: number,
        allCombatants: Query<typeof CombatantComponent>,
        config: UnitConfig,
        groupsManager: GroupsManager,
        entitySpawner: EntitySpawner,
        resourcesManager: ResourcesManager
    ) {
        super(posX, allCombatants, config, groupsManager, entitySpawner, resourcesManager);
    }

    override onInitialize(engine: Engine): void {
        super.onInitialize(engine);

        this.barricade = this.entitySpawner.spawnSoldierBarricade(-100)
        this.barricade.hide()

        this.barricadeBuildProgressBar = new ProgressBar(vec(-8, -40), 16, 4, 0, this.barricadeBuildProgress, Color.White);
        this.addChild(this.barricadeBuildProgressBar)
    }

    // ------------------------------------------------------------------ //
    //  Activity selection                                                  //
    // ------------------------------------------------------------------ //

    protected override selectActivity(): UnitActivity {
        if (this.isDead) return "dead";

        if (this.groupRef !== null && this.groupRef.leader.id === this.id) {
            this.groupRef.spreadNow();
        }

        this.bestEnemy = this.findBestEnemy();
        const isOutOfDistanceFromDestination = this.globalPos.distance(this.orderedDestination) > 5;

        if (this.bestEnemy) this.hasSightedEnemy = true;

        if (!isOutOfDistanceFromDestination) {
            this.hasActiveOrder = false;
        }

        const gotEnemy = this.bestEnemy && this.isInAttackRange(this.bestEnemy)

        switch (this.activity) {
            case "moving":
                if (!this.hasActiveOrder && gotEnemy) {
                    return "attacking";
                }
                if (isOutOfDistanceFromDestination) return "moving";
                return "idle";

            case "attacking":
                if (isOutOfDistanceFromDestination) return "moving";
                if (gotEnemy) return "attacking";
                return "idle";

            case "buildingBarricade":
                if (gotEnemy) return "attacking"
                if (isOutOfDistanceFromDestination) return "moving";
                if (this.barricade.graphics.isVisible) return "idle"
                else return "buildingBarricade"

            case "idle":
                if (gotEnemy) return "attacking";

                if (this.barricade.isKilled() || !this.barricade.graphics.isVisible) {
                    return "buildingBarricade"
                }
        }

        if (gotEnemy) return "attacking";
        if (isOutOfDistanceFromDestination) return "moving";
        if (this.isUnitHovered) return "greeting";
        return "idle";
    }

    protected override onEnterActivity(activity: UnitActivity, _from: UnitActivity): void {
        switch (activity) {
            case "attacking":
                this.orderedDestination = this.globalPos;
                this.lookDirection = this.bestEnemy!.globalPos.x < this.globalPos.x
                    ? HorizontalDirection.Left
                    : HorizontalDirection.Right;
                if (!this.moveMarker.isDragging) {
                    this.moveMarker.snapToUnit();
                }
                break;
            case "buildingBarricade":
                if (this.barricade.isKilled()) {
                    this.barricade = this.entitySpawner.spawnSoldierBarricade(-100)
                    this.barricade.hide()
                }
            case "moving":
            case "chasing":
                if (!this.barricade.isKilled())
                    this.barricade.hide()
                this.barricadeBuildProgress = 0
        }
    }

    protected override onExitActivity(_activity: UnitActivity): void {
        switch (_activity) {
            case "buildingBarricade":
                this.barricadeBuildProgressBar.hide(0)
        }
    }

    protected override onUpdateActivity(activity: UnitActivity, _elapsedMs: number): void {
        switch (activity) {
            case "attacking":
                if (!this.bestEnemy) return
                this.vel.setTo(0, 0);
                this.tryPerformAttack(this.bestEnemy!);
                this.lookAtTarget(this.bestEnemy!.globalPos.x)
                break;
            case "moving":
                this.moveTowardDestination();
                break;
            case "idle":
                this.vel.setTo(0, 0);
                break;
            case "buildingBarricade":
                this.barricadeBuildProgress += _elapsedMs * this.barricadeBuildIncrease
                this.barricadeBuildProgressBar.setValue(this.barricadeBuildProgress, Barricade_Build_Time, 1000)
                if (!this.barricade.graphics.isVisible && this.barricadeBuildProgress >= Barricade_Build_Time) {
                    this.barricade.show(this.pos.x + 5)
                }
                break
        }
    }

    protected override cleanUpOnDeath() {
        super.cleanUpOnDeath()
        if (!this.barricade.isKilled())
            this.barricade.kill();
        this.barricadeBuildProgressBar.kill()
    }
}