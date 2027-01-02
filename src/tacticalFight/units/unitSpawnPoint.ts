import { Actor, vec } from "excalibur";
import { Faction, FrontGroundYLevel } from "../../constants";
import { UnitSpawnPointComponent } from "../components/components";

export class UnitSpawnPoint extends Actor {
    constructor(posX: number, faction: Faction) {
        super({ name: "Unit Spawn Point", pos: vec(posX, FrontGroundYLevel) })
        this.addComponent(new UnitSpawnPointComponent(posX, faction))
    }
}