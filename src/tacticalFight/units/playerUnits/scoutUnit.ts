import { Engine, Query } from "excalibur";
import { HorizontalDirection } from "../../../constants";
import { UnitActivity } from "../unit";
import { EntitySpawner } from "../../entitySpawner";
import { GroupsManager } from "../../managers/groupsManager";
import { UnitConfig } from "../unitConfigs";
import { ResourcesManager } from "../../managers/resourcesManager";
import { CombatantComponent } from "../../components/components";
import { PlayerUnit } from "./playerUnit";

export class ScoutUnit extends PlayerUnit {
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
        }
    }

    protected override onUpdateActivity(activity: UnitActivity, _elapsedMs: number): void {
        switch (activity) {
            case "attacking":
                this.vel.setTo(0, 0);
                this.tryPerformAttack(this.bestEnemy!);
                break;
            case "moving":
                this.moveTowardDestination();
                break;
            case "idle":
                this.vel.setTo(0, 0);
                break;
        }
    }
}