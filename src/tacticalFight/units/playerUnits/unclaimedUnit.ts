import { Engine, Query } from "excalibur";
import { HorizontalDirection, isHostile } from "../../../constants";
import { UnitActivity } from "../unit";
import { EntitySpawner } from "../../entitySpawner";
import { GroupsManager } from "../../managers/groupsManager";
import { UnitConfig } from "../unitConfigs";
import { ResourcesManager } from "../../managers/resourcesManager";
import { CombatantComponent } from "../../components/components";
import { PlayerUnit } from "./playerUnit";
import { ICombatant } from "../../combatant";
import { queryNearby } from "../../proximityQuery";

const CLAIM_DISTANCE = 5
export class UnclaimedUnit extends PlayerUnit {
    private claimed: boolean = false;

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
        this.pointer.useGraphicsBounds = true;
        this.playAnimation("Idle");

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

            case "idle":
                if (gotEnemy) return "attacking";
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
                break;
        }
    }

    protected override onExitActivity(_activity: UnitActivity): void {
        switch (_activity) {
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
        }

        const closest = this.findClosestPlayerUnit()
        if (closest) {
            this.claimed = true;
            this.cleanUpOnDeath()
            this.kill()
        }
    }

    protected findClosestPlayerUnit(): ICombatant | null {
        let best: ICombatant | null = null;
        let closestDistance = Infinity;

        const candidates = queryNearby(this.allCombatants, {
            origin: this.pos,
            radius: this.config.detectionRange,
            excludeSelf: this,
        }).filter(c => !isHostile(this.faction, c.faction) && !c.isDead);

        for (const c of candidates) {
            const d = c.globalPos.distance(this.pos);
            if (d < closestDistance) {
                best = c;
                closestDistance = d;
            }
        }

        return closestDistance <= CLAIM_DISTANCE ? best : null;
    }

    protected override cleanUpOnDeath(): void {
        if (this.claimed)
            this.entitySpawner.spawnSoldierUnit(this.pos.x)
        else
            this.entitySpawner.spawnDeadSoldier(this.pos.x);
    }
}