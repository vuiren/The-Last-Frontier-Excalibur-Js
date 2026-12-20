import { Actor, ActorOptions, Engine, Vector } from "excalibur";
import { Faction, HorizontalDirection } from "../../../constants";
import { ICombatant } from "../../combatant";
import { AsepriteResource } from "@excaliburjs/plugin-aseprite";
import { AnimComponent } from "../../components/animComponent";
import { CombatantComponent } from "../../components/components";

export class CityUnit extends Actor implements ICombatant {
    health: number;
    isDead: boolean = false;
    faction: Faction;
    attackPriority: number;

    destination: Vector;

    /** Set by EntitySpawner: called once when this unit is killed in combat (not when it is hired/replaced). */
    onDied: ((posX: number) => void) | null = null;

    constructor(config: ActorOptions, graphics: AsepriteResource, health: number, faction: Faction, attackPriority: number) {
        super(config)
        this.health = health;
        this.faction = faction
        this.attackPriority = attackPriority

        this.destination = this.globalPos

        this.addComponent(new AnimComponent(graphics));
        this.addComponent(new CombatantComponent(this));
    }

    override onInitialize(engine: Engine): void {
        this.playAnimation("Idle")
    }

    takeDamage(damage: number, _hitDirection: HorizontalDirection): void {
        if (this.isDead) return;
        this.health -= damage;

        if (this.health <= 0) {
            this.isDead = true;
            this.vel = Vector.Zero;
            this.onDied?.(this.pos.x);
            this.kill(); // subclasses' onPreKill frees their workplace slot / claimed tree / task
        } else {
            this.actions.blink(100, 50, 1);
        }
    }

    setDestination(destination: Vector) {
        this.destination = destination
    }

    protected playAnimation(name: string) { this.get(AnimComponent).play(name); }
}