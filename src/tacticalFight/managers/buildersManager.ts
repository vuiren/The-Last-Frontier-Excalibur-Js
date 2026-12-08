import { Scene, Actor, Vector } from "excalibur";
import { Building } from "../buildings/building";
import { BuildTask } from "../buildTasks/buildTask";
import { BuilderComponent, AssignedBuildTaskComponent, AssignedDemolishTaskComponent, BuildTaskComponent, DemolishOrderComponent } from "../components/components";

export class BuildersManager {
    private readonly builders;
    private readonly buildTasks;
    private readonly demolishOrders;

    constructor(scene: Scene) {
        this.builders = scene.world.query({
            components: { all: [BuilderComponent], not: [AssignedBuildTaskComponent, AssignedDemolishTaskComponent] },
        });
        this.buildTasks = scene.world.query({ components: { all: [BuildTaskComponent] } });
        this.demolishOrders = scene.world.query({ components: { all: [DemolishOrderComponent] } });

        scene.on('preupdate', () => this.takeTasks());
    }

    takeTasks() {
        if (this.builders.entities.length === 0) return;

        const demolish = this.demolishOrders.entities
            .filter(e => !e.get(DemolishOrderComponent).isClaimed)
            .map(e => e as Building);
        const build = this.buildTasks.entities.map(e => e as BuildTask);

        for (const entity of [...this.builders.entities]) {
            const builder = entity.get(BuilderComponent).builder;

            // Demolition first (it frees space/wood); swap the order if you prefer
            const d = takeClosest(demolish, builder.pos);
            if (d && builder.assignDemolitionTask(d)) continue;

            const b = takeClosest(build, builder.pos);
            if (b) { builder.assignBuildTask(b); continue; }

            return; // nothing left
        }
    }
}

function takeClosest<T extends Actor>(list: T[], from: Vector): T | undefined {
    if (list.length === 0) return undefined;
    let best = 0;
    for (let i = 1; i < list.length; i++) {
        if (list[i].pos.distance(from) < list[best].pos.distance(from)) best = i;
    }
    return list.splice(best, 1)[0];
}