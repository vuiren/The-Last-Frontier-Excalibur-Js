import { Vector, Engine, Color, Query } from "excalibur";
import { ICombatant } from "../../combatant";
import { HorizontalDirection } from "../../../constants";
import { Group } from "../../group";
import { UnitMoveMarker } from "../../unitMoveMarker";
import { Unit, UnitActivity } from "../unit";
import { EntitySpawner } from "../../entitySpawner";
import { GroupsManager } from "../../managers/groupsManager";
import { UnitConfig } from "../unitConfigs";
import { ResourcesManager } from "../../managers/resourcesManager";
import { CombatantComponent } from "../../components/components";


export class PlayerUnit extends Unit {
    protected isSelected = false;
    protected moveMarker!: UnitMoveMarker;
    protected hasSightedEnemy = false;
    protected hasActiveOrder = false;
    protected bestEnemy: ICombatant | null = null;

    constructor(
        posX: number,
        allCombatants: Query<typeof CombatantComponent>,
        config: UnitConfig,
        protected readonly groupsManager: GroupsManager,
        protected readonly entitySpawner: EntitySpawner,
        protected readonly resourcesManager: ResourcesManager
    ) {
        super(posX, config, allCombatants);
    }

    override onInitialize(engine: Engine): void {
        super.onInitialize(engine);
        this.moveMarker = this.entitySpawner.spawnUnitMoveMarker(this, this.globalPos);
        this.moveMarker.onHoverStart = () => this.select();
        this.moveMarker.onHoverEnd = () => this.deselect();
        this.moveMarker.onDragEnd = (destination) => this.moveTo(destination);
        this.moveMarker.onDragStart = () => this.extractFromGroupIfFollower();

        this.pointer.useGraphicsBounds = true;
        this.resourcesManager.usedFood += this.config.cost.food
    }

    override onPointerEnter() {
        super.onPointerEnter();
        this.toggleFollowerMarkers(true);

    }

    override onPointerLeave() {
        super.onPointerLeave();
        this.toggleFollowerMarkers(false);
    }
    // ------------------------------------------------------------------ //
    //  Group split                                                         //
    // ------------------------------------------------------------------ //

    protected toggleFollowerMarkers(set: boolean): void {
        if (!this.groupRef || this.groupRef.leader.id === this.id) return;
        this.moveMarker.setFollowerMode(set);
    }

    protected extractFromGroupIfFollower(): void {
        if (!this.groupRef || this.groupRef.leader.id === this.id) return;
        this.groupsManager.removeFromAnyGroup(this);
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
    }

    protected tryPerformAttack(enemy: ICombatant): void {
        if (!enemy) return;
        if (this.attackCooldown <= 0) {
            this.performAttack(enemy);
            this.attackCooldown = this.config.attackCooldown;
        }
    }

    // ------------------------------------------------------------------ //
    //  Movement                                                            //
    // ------------------------------------------------------------------ //

    override moveTo(destination: Vector): void {
        super.moveTo(destination);
        if (this.hasSightedEnemy) {
            this.hasActiveOrder = true;
        }
    }

    // ------------------------------------------------------------------ //
    //  Selection                                                           //
    // ------------------------------------------------------------------ //

    select(selectColor = Color.Red): void {
        if (this.isSelected) return;
        this.isSelected = true;
        this.setTint(selectColor);
        this.propagateToGroupMembers(m => m.select());
    }

    deselect(): void {
        if (!this.isSelected) return;
        this.isSelected = false;
        this.setTint(Color.White);
        this.propagateToGroupMembers(m => m.deselect());
    }

    protected propagateToGroupMembers(action: (member: PlayerUnit) => void): void {
        if (!this.groupRef || this.groupRef.leader.id !== this.id) return;
        for (const member of this.groupRef.members) {
            if (member.id !== this.id && member instanceof PlayerUnit) {
                action(member);
            }
        }
    }

    // ------------------------------------------------------------------ //
    //  Group membership                                                    //
    // ------------------------------------------------------------------ //

    override joinGroup(group: Group): void {
        super.joinGroup(group);
        // Followers hide their own leader-style marker; it reappears as a
        // small follower handle when the group is hovered.
        if (this.id !== group.leader.id) this.moveMarker.setVisible(false);
    }

    override leaveGroup(): void {
        super.leaveGroup();
        this.moveMarker.setVisible(true);
    }

    override onRoleInGroupChanged(): void {
        if (this.groupRef) {
            this.moveMarker.setVisible(this.id === this.groupRef.leader.id);
        }
    }

    protected override cleanUpOnDeath(): void {
        super.cleanUpOnDeath();
        this.deselect();
        this.moveMarker.kill();

        this.entitySpawner.spawnDeadSoldier(this.pos.x);
        this.resourcesManager.usedFood -= this.config.cost.food
    }
}