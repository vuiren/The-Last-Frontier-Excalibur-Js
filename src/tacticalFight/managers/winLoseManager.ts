import { EventEmitter, Query, Scene } from "excalibur";
import { Faction, FightOutcome } from "../../constants";
import { CombatantComponent } from "../components/components";
import { DeadSoldier } from "../units/deadSoldier";
import { DeadCitizen } from "../units/deadCitizen";
import { Unit } from "../units/unit";

export type WinLoseEvents = {
    won: { elapsedMs: number };
    lost: { elapsedMs: number };
    draw: { elapsedMs: number};
};

export class WinLoseManager {
    events = new EventEmitter<WinLoseEvents>();
    outcome: FightOutcome | null = null;

    private readonly combatants: Query<typeof CombatantComponent>;
    private elapsedMs = 0;

    constructor(private readonly scene: Scene) {
        this.combatants = scene.world.query([CombatantComponent]);
    }

    get isOver(): boolean {
        return this.outcome !== null;
    }

    public check(elapsed: number) {
        if (this.isOver) return;
        this.elapsedMs += elapsed;

        const enemiesLeft = this.enemiesLeft();
        const playerUnitsLeft = this.playerUnitsLeft()

        if (!playerUnitsLeft && enemiesLeft) {
            this.finish("lost");
            return;
        }

        if(!playerUnitsLeft && !enemiesLeft){
            this.finish('draw')
            return;
        }

        if(playerUnitsLeft && !enemiesLeft){
            this.finish('won')
            return
        }
    }

    private enemiesLeft(): boolean {
        const livingEnemy = this.combatants.entities.some(e => {
            const c = e.get(CombatantComponent).combatant;
            return c.faction === Faction.Enemy && !c.isDead;
        });
        if (livingEnemy) return true;

        // Fallen soldiers and citizens will rise as zombies, so they still count as infection.
        return this.scene.actors.some(a =>
            (a instanceof DeadSoldier || a instanceof DeadCitizen) && !a.isKilled);
    }

    private playerUnitsLeft(): boolean {
        const livingPlayerUnits = this.combatants.entities.some(e => {
            const c = e.get(CombatantComponent).combatant;
            return e instanceof Unit && c.faction === Faction.Player && !c.isDead;
        });

        return livingPlayerUnits
    }

    private finish(outcome: FightOutcome) {
        this.outcome = outcome;
        this.events.emit(outcome, { elapsedMs: this.elapsedMs });
    }
}
