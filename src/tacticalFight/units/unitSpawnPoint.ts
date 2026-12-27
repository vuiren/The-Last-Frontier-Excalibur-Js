import { Actor, vec } from "excalibur";
import { FrontGroundYLevel } from "../../constants";
import { UnitSpawnPointComponent } from "../components/components";

export class UnitSpawnPoint extends Actor {
    constructor(posX: number) {
        super({ name: "Unit Spawn Point", pos: vec(posX, FrontGroundYLevel) })
        this.addComponent(new UnitSpawnPointComponent(posX))
    }
}