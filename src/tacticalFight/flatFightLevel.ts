import { importLdtkLevel } from "../ldtkImporter";
import { Resources } from "../resources";
import { FightLevel } from "./fightLevel";

export class FlatFightLevel extends FightLevel {
    protected override loadLevel(): void {
        importLdtkLevel(this, {
            entitySpawner: this.entitySpawner,
        }, Resources.FlatFightLevel);
    }
}

