import { importLdtkLevel } from "../ldtkImporter";
import { Resources } from "../resources";
import { FightLevel1 } from "./fightLevel1";

export class FlatFightLevel extends FightLevel1 {
    protected override loadLevel(): void {
        importLdtkLevel(this, {
            entitySpawner: this.entitySpawner,
        }, Resources.FlatFightLevel);
    }
}

