import { Actor, Engine, vec } from "excalibur";
import { AnimComponent } from "../tacticalFight/components/animComponent";
import { Resources } from "../resources";
import { MapNode } from "./mapNode";
import { Faction, MapNodeOwnership, UnitType } from "../constants";

export class MapPawn extends Actor {
    private _selected = false;
    private _inFight = false;

    private ownerNode!: MapNode
    private targetNode: MapNode | null = null

    get selected() { return this._selected; }
    set selected(value: boolean) {
        if (this._selected === value) return;
        this._selected = value;
        this.refreshGraphics();
    }

    get inFight() { return this._inFight; }
    set inFight(value: boolean) {
        if (this._inFight === value) return;
        this._inFight = value;
        this.refreshGraphics();
    }

    constructor(ownerNode: MapNode, public faction: Faction, public unitType: UnitType) {
        super()

        this.addComponent(new AnimComponent(ownerNode.owner === MapNodeOwnership.Player ? Resources.SoldierUnit : Resources.SoldierZombie));
        this.setOwnerNode(ownerNode)

        this.scale = vec(2, 2)
    }

    override onInitialize(engine: Engine): void {
        this.get(AnimComponent).play("Idle")
    }

    getOwnerNode() {
        return this.ownerNode
    }

    setOwnerNode(newNode: MapNode) {
        this.ownerNode = newNode
        this.refreshGraphics()
    }

    getTargetNode() {
        return this.targetNode
    }

    setTargetNode(newNode: MapNode | null) {
        this.targetNode = newNode
        this.refreshGraphics()
    }

    private refreshGraphics() {
        if(!this.isInitialized) return
        if (this.inFight) {
            this.get(AnimComponent).play("Shooting")
            return
        }

        if (this.targetNode) {
            this.get(AnimComponent).play("Walking")
            this.get(AnimComponent).flipHorizontal(this.ownerNode.pos.x > this.targetNode.pos.x)
            return
        }

        this.get(AnimComponent).play("Idle")
    }
}