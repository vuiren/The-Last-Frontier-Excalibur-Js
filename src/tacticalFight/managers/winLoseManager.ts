import { EventEmitter, Query, Scene } from "excalibur";
import { Faction } from "../../constants";
import { BuildingComponent, CombatantComponent } from "../components/components";
import { PlayerBase } from "../buildings/playerBase";
import { DeadSoldier } from "../units/deadSoldier";
import { DeadCitizen } from "../units/deadCitizen";

export type FightOutcome = "won" | "lost";

export type WinLoseEvents = {
    won: { elapsedMs: number };
    lost: { elapsedMs: number };
};

/**
 * "Clear the infection" rule for a tactical fight.
 *
 * Win:  no enemy combatants left (infected buildings and zombies) and no dead
 *       soldiers or citizens waiting to rise.
 * Lose: every PlayerBase is gone.
 *
 * Checks start only once the level has populated (a base and at least one
 * enemy have been seen), so the empty first frames before the LDtk import
 * can't trigger a false result. After an outcome is decided it stops checking.
 */
export class WinLoseManager {
    events = new EventEmitter<WinLoseEvents>();
    outcome: FightOutcome | null = null;

    private readonly combatants: Query<typeof CombatantComponent>;
    private readonly buildings: Query<typeof BuildingComponent>;
    private seenBase = false;
    private seenEnemy = false;
    private elapsedMs = 0;

    constructor(private readonly scene: Scene) {
        this.combatants = scene.world.query([CombatantComponent]);
        this.buildings = scene.world.query([BuildingComponent]);
    }

    get isOver(): boolean {
        return this.outcome !== null;
    }

    public check(elapsed: number) {
        if (this.isOver) return;
        this.elapsedMs += elapsed;

        const baseAlive = this.isBaseAlive();
        const enemiesLeft = this.enemiesLeft();

        if (baseAlive) this.seenBase = true;
        if (enemiesLeft) this.seenEnemy = true;

        // Lose takes priority: if the base falls on the same frame the last
        // zombie dies, the player still lost.
        if (this.seenBase && !baseAlive) {
            this.finish("lost");
            return;
        }

        if (this.seenEnemy && !enemiesLeft) {
            this.finish("won");
        }
    }

    private isBaseAlive(): boolean {
        return this.buildings.entities.some(e => {
            const building = e.get(BuildingComponent).building;
            return building instanceof PlayerBase && !building.isDead;
        });
    }

    private enemiesLeft(): boolean {
        const livingEnemy = this.combatants.entities.some(e => {
            const c = e.get(CombatantComponent).combatant;
            return c.faction === Faction.Enemy && !c.isDead;
        });
        if (livingEnemy) return true;

        // Fallen soldiers and citizens will rise as zombies, so they still count as infection.
        return this.scene.actors.some(a =>
            (a instanceof DeadSoldier || a instanceof DeadCitizen) && !a.isKilled());
    }

    private finish(outcome: FightOutcome) {
        this.outcome = outcome;
        this.events.emit(outcome, { elapsedMs: this.elapsedMs });
    }
}
