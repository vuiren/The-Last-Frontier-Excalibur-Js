import { Query, vec, Vector } from "excalibur";
import { HorizontalDirection } from "../../constants";
import { Unit, UnitActivity } from "./unit";
import { ICombatant } from "../combatant";
import { UnitConfig } from "./unitConfigs";
import { CombatantComponent } from "../components/components";

export class EnemyUnit extends Unit {
    private wanderTimer: number = 3000; // Time in ms to spend wandering before picking a new random destination
    private currentAggression: number = 0;
    private aggressionThreshold: number = 50; // Amount of aggression needed to start chasing the player
    private detectedEnemy: ICombatant | null = null;
    private isStunned: boolean = false;
    private stunTimer: number = 1
    private remainingStun: number = 0
    private randomSelectedMoveDirection: Vector = Vector.Left

    constructor(posX: number, allUnits: Query<typeof CombatantComponent>, config: UnitConfig) {
        super(posX, config, allUnits);
        this.randomSelectedMoveDirection = Math.random() <= 0.5 ? Vector.Left : Vector.Right;
    }

    protected override selectActivity(): UnitActivity {
        if (this.isDead) return "dead";
        if (this.isStunned) {
            if (this.remainingStun <= 0)
                return "idle"
            else
                return "stunned"
        }
        this.detectedEnemy = this.findBestEnemy();

        // Attack takes priority over everything
        if (this.detectedEnemy && this.isInAttackRange(this.detectedEnemy)) return "attacking";

        // Chase enemy if visible but not yet in range
        if (this.detectedEnemy) return "chasing";

        const isOutOfDistanceFromDestination = this.pos.distance(this.orderedDestination) > 5;
        // Fall back to ordered destination
        if (isOutOfDistanceFromDestination) return "moving";

        return "idle";
    }

    protected override onUpdateActivity(activity: UnitActivity, _elapsedMs: number): void {
        const enemy = this.detectedEnemy;

        switch (activity) {
            case "attacking":
                this.vel = Vector.Zero;
                if (enemy) {
                    if (this.attackCooldown <= 0) {
                        this.performAttack(enemy);
                        this.attackCooldown = this.config.attackCooldown;
                    }
                }
                break;
            case "moving":
                this.moveTowardDestination();
                break;
            case "stunned":
                this.remainingStun -= _elapsedMs / 1000
                if (this.remainingStun <= 0)
                    this.isStunned = false

                if (this.lastDamageDirection !== undefined) {
                    const dirX = this.lastDamageDirection === HorizontalDirection.Left ? -3 : 3;
                    this.vel = vec(dirX, 0)
                }
                break;
            case "chasing":
                if (enemy) {
                    this.moveTowardEnemy(enemy);
                }
                break;
            case "idle":
                if (this.groupRef !== null && this.groupRef.leader !== this) return; // Only lead unit should pick random destination while idle
                if (this.timeInCurrentActivity > this.wanderTimer) {
                    // Pick a new random destination within a certain radius
                    const randomDistance = 15 + Math.random() * 15;
                    const newDestination = this.pos.add(this.randomSelectedMoveDirection.scale(randomDistance));
                    this.moveTo(newDestination);
                }

                break;
        }
    }

    override onEnterActivity(activity: UnitActivity, _from: UnitActivity): void {
        switch (activity) {
            case "idle":
                this.vel = Vector.Zero;

                break;
            case "dead":
                this.vel = Vector.Zero;
                break;
        }
    }

    protected override onExitActivity(_activity: UnitActivity): void {
        switch (_activity) {
            case "attacking":
                this.randomSelectedMoveDirection = Math.random() <= 0.5 ? Vector.Left : Vector.Right;
                break;
        }
    }

    override takeDamage(damage: number, hitDirection: HorizontalDirection): void {
        const wasAttackedFromBehind = hitDirection === this.lookDirection
        const multipliedDamage = wasAttackedFromBehind ? damage * this.config.damageMultiplierWhenShotFromBehind : damage
        super.takeDamage(multipliedDamage, hitDirection);

        this.currentAggression += damage;

        if (wasAttackedFromBehind) {
            this.isStunned = true
            this.remainingStun = this.stunTimer
        }
    }
}