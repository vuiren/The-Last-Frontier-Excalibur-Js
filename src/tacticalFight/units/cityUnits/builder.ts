import { Engine, Query, TransformComponent, vec, Vector } from "excalibur";
import { FrontGroundYLevel, zLabels, Faction, TransitionEntry, destinationReached } from "../../../constants";
import { Resources } from "../../../resources";
import { CityUnit } from "./cityUnit";
import { BuildTask } from "../../buildTasks/buildTask";
import { AssignedBuildTaskComponent, AssignedDemolishTaskComponent, BuilderComponent, BuildTaskComponent, DemolishOrderComponent, LabelComponent, VacantComponent, WoodStorageComponent, WorkplaceComponent } from "../../components/components";
import { Building } from "../../buildings/building";

type BuilderState = 'idle' | 'toWorkplace' | 'toStorage' | 'toTask' | 'building' | 'toDemolish' | 'demolishing';
type TransitionMap = {
    [From in BuilderState]?: {
        [To in BuilderState]?: TransitionEntry;
    };
};

export class Builder extends CityUnit {
    private transitions: TransitionMap = {
        'building': {
            'toWorkplace': { action: () => this.releaseBuildTask() },
            'toStorage': { action: () => this.findStorageWithWood() },
        },
        'toTask': {
            'toWorkplace': { action: () => this.releaseBuildTask() },
            'toStorage': { action: () => this.findStorageWithWood() },
            'building': { action: () => this.deliverWoodToTask(), delay: 400 },
        },
        'idle': {
            'toStorage': { action: () => this.findStorageWithWood() },
        },
        'toStorage': {
            'toTask': { action: () => this.takeWoodFromStorage(), delay: 500 },
            'toWorkplace': { action: () => this.deliverWoodToStorage(), delay: 500 },
        },
        'toWorkplace': {
            'toStorage': { action: () => this.findStorageForDelivery() },
            'idle': { delay: 500 }
        },
        'toDemolish': {
            'demolishing': { delay: 300 },
            'toWorkplace': { action: () => this.releaseDemolitionTask() },
        },
        'demolishing': {
            'toWorkplace': { action: () => this.releaseDemolitionTask(), delay: 300 },
        },
    };

    private readonly buildIncreaseRate = 0.01;
    private readonly speed = 40; // px/sec

    previousCarriedWoodAmount: number = 0
    carriedWoodAmount: number = 0
    private state: BuilderState = 'toWorkplace';
    private storage?: WoodStorageComponent;
    private readonly carryCapacity = 7;

    private transitionCooldown = 0;

    constructor(posX: number, private readonly woodStorages: Query<typeof WoodStorageComponent>, private workplace: WorkplaceComponent, private readonly workplacePosition: Vector) {
        const config = { name: 'Builder', pos: vec(posX, FrontGroundYLevel), width: 16, height: 16, anchor: vec(0.5, 1), z: zLabels.CityUnits };
        super(config, Resources.Builder, 100, Faction.Player, 1);

        this.destination = workplacePosition
        this.addComponent(new BuilderComponent(this))
        this.addComponent(new VacantComponent())

        this.addComponent(new LabelComponent(vec(0, -24), () => this.carriedWoodAmount.toString(), 6))
    }

    onPreUpdate(_engine: Engine, elapsed: number) {
        this.transitionCooldown = Math.max(0, this.transitionCooldown - elapsed);
        this.updateState()
        this.executeState(elapsed)

        this.previousCarriedWoodAmount = this.carriedWoodAmount

        if (this.destinationReached(this.destination) || this.transitionCooldown > 0) {
            this.vel.x = 0; // arrived: stand still
            return;
        }

        const dx = this.destination.x - this.pos.x;
        this.vel.x = Math.sign(dx) * this.speed;
        this.graphics.flipHorizontal = dx < 0;
    }

    override onPostUpdate(engine: Engine, elapsed: number): void {
        if (this.destinationReached(this.workplacePosition))
            this.pos = vec(this.pos.x, this.destination.y)
        else
            this.pos = vec(this.pos.x, FrontGroundYLevel)
    }

    updateState() {
        if (this.transitionCooldown > 0) return;

        const currentState = this.state
        const newState = this.getNewState()
        this.transition(currentState, newState)
    }

    getNewState(): BuilderState {
        const currentState = this.state
        switch (currentState) {
            case 'idle':
                if (this.hasDemolitionTask) return 'toDemolish'
                if (this.hasBuildTask && this.woodStorages.entities.some(x => x.get(WoodStorageComponent).woodAmount > 0)) {
                    return 'toTask'
                }
                if (!this.destinationReached(this.workplacePosition)) {
                    return 'toWorkplace'
                }
                return 'idle'
            case 'toTask':
                if (!this.hasBuildTask) return 'toWorkplace'

                if (!this.assignedBuildTask.task.get(BuildTaskComponent).hasAllWood) {
                    if (this.carriedWoodAmount > 0) {
                        if (this.destinationReached(this.assignedBuildTask.task.globalPos)) {
                            return 'building'
                        }
                        return 'toTask'
                    }
                    else
                        return 'toStorage'
                }
                if (this.destinationReached(this.assignedBuildTask.task.globalPos)) {
                    return 'building'
                }

                return 'toTask'
            case 'toStorage':
                if (this.storage === undefined || this.storage.owner?.isKilled()) return 'toWorkplace'

                if (this.destinationReached(this.storage.owner!.get(TransformComponent).globalPos)) {
                    if (this.hasBuildTask)
                        return 'toTask'
                    else
                        return 'toWorkplace'
                }

                return 'toStorage'
            case 'toWorkplace':
                if (this.hasDemolitionTask) return 'toDemolish'
                // Only head for storage if one exists, otherwise toWorkplace <-> toStorage flips every frame
                if (this.carriedWoodAmount > 0 && !this.hasBuildTask && this.woodStorages.entities.length > 0) {
                    return 'toStorage'
                }
                if (this.destinationReached(this.workplacePosition)) return 'idle'
                return 'toWorkplace'
            case 'building':
                if (this.assignedBuildTask?.task.isKilled()) return 'toWorkplace'
                if (this.assignedBuildTask?.task.get(BuildTaskComponent).hasAllWood)
                    return 'building'
                else return 'toStorage'
            case 'toDemolish':
                if (!this.hasDemolitionTask) return 'toWorkplace'
                if (this.destinationReached(this.assignedDemolitionTask.building.pos)) return 'demolishing'
                return 'toDemolish'
            case 'demolishing':
                // Building destroyed, order cancelled, or order taken over -> go home
                if (!this.hasDemolitionTask) return 'toWorkplace'
                return 'demolishing'
        }

        return 'idle'
    }

    executeState(elapsed: number) {
        switch (this.state) {
            case 'idle':
                break
            case 'building':
                if (this.hasBuildTask && this.assignedBuildTask.task) {
                    this.assignedBuildTask.task.build(this.buildIncreaseRate * elapsed)
                }
                break
            case 'toTask':
                if (this.hasBuildTask) {
                    this.destination = this.assignedBuildTask.task.globalPos
                }
                break
            case 'toStorage':
                if (this.storage !== undefined) {
                    const pos = this.storage.owner?.get(TransformComponent).globalPos
                    if (pos !== undefined) {
                        this.destination = pos
                    }
                }
                break
            case 'toWorkplace':
                this.destination = this.workplacePosition
                break
            case 'toDemolish':
                if (this.hasDemolitionTask) {
                    this.destination = this.assignedDemolitionTask.building.pos
                }
                break
            case 'demolishing':
                if (this.hasDemolitionTask && this.transitionCooldown <= 0) {
                    this.demolish(elapsed)
                }
                break
        }
    }

    assignBuildTask(task: BuildTask) {
        this.addComponent(new AssignedBuildTaskComponent(task));
    }

    /** Claims the building's demolish order. Returns false if someone else already holds it. */
    assignDemolitionTask(building: Building): boolean {
        const order = building.get(DemolishOrderComponent)
        if (!order || !order.claim(this)) return false
        this.addComponent(new AssignedDemolishTaskComponent(building))
        return true
    }

    private releaseBuildTask() {
        this.removeComponent(AssignedBuildTaskComponent);
    }

    private releaseDemolitionTask() {
        const assigned = this.get(AssignedDemolishTaskComponent)
        assigned?.building.get(DemolishOrderComponent)?.release(this)
        this.removeComponent(AssignedDemolishTaskComponent)
    }

    private demolish(elapsed: number) {
        const building = this.assignedDemolitionTask.building
        const order = building.get(DemolishOrderComponent)
        if (!order) return

        order.progress += elapsed
        if (!order.isDone) return

        // Salvage what fits in the builder's hands; the toWorkplace -> toStorage path delivers it
        const salvage = Math.min(order.woodRefund, this.carryCapacity - this.carriedWoodAmount)
        if (salvage > 0) {
            this.carriedWoodAmount += salvage
            this.updateWoodLabel()
        }

        building.onDeath() // kills it; next frame hasDemolitionTask is false -> toWorkplace
    }

    private destinationReached(destination: Vector) {
        return destinationReached(this.pos, destination)
    }

    onPreKill() {
        const assigned = this.get(AssignedBuildTaskComponent);
        if (assigned && !assigned.task.isKilled()) assigned.task.addComponent(new VacantComponent());

        const demolition = this.get(AssignedDemolishTaskComponent);
        demolition?.building.get(DemolishOrderComponent)?.release(this);

        this.workplace?.onWorkerLost(this);
    }

    transition(from: BuilderState, to: BuilderState) {
        if (from === to) return
        const fn = this.transitions[from]?.[to];
        if (fn) {
            if (fn.action)
                fn.action();
            if (fn.delay)
                this.transitionCooldown = fn.delay;
        }

        this.state = to
    }

    /** For picking wood up: nearest storage that actually has some. */
    private findStorageWithWood() {
        this.storage = this.closestStorage(s => s.woodAmount > 0)
    }

    /** For dropping wood off: nearest storage, even an empty one. */
    private findStorageForDelivery() {
        this.storage = this.closestStorage(() => true)
    }

    private closestStorage(filter: (s: WoodStorageComponent) => boolean): WoodStorageComponent | undefined {
        let best: WoodStorageComponent | undefined
        let bestDist = Infinity
        for (const e of this.woodStorages.entities) {
            const storage = e.get(WoodStorageComponent)
            if (!filter(storage)) continue
            const dist = e.get(TransformComponent)!.globalPos.distance(this.pos)
            if (dist < bestDist) {
                bestDist = dist
                best = storage
            }
        }
        return best
    }

    takeWoodFromStorage() {
        if (!this.storage || !this.assignedBuildTask) return
        const needed = this.assignedBuildTask.task.get(BuildTaskComponent).remainingWood
        const want = Math.min(this.carryCapacity, needed) - this.carriedWoodAmount
        const amount = Math.max(0, Math.min(want, this.storage.woodAmount))

        this.storage.takeWood(amount)
        this.carriedWoodAmount += amount
        this.storage = undefined

        this.updateWoodLabel()
    }

    deliverWoodToTask() {
        if (this.assignedBuildTask === undefined) return
        const taskComponent = this.assignedBuildTask?.task.get(BuildTaskComponent)
        if (taskComponent === undefined) return
        if (taskComponent.hasAllWood) return

        this.carriedWoodAmount -= taskComponent.deliver(this.carriedWoodAmount)

        this.updateWoodLabel()
    }

    deliverWoodToStorage() {
        if (this.storage === undefined) return

        this.storage.addWood(this.carriedWoodAmount)
        this.carriedWoodAmount = 0
        this.storage = undefined

        this.updateWoodLabel()
    }

    private updateWoodLabel() {
        const label = this.get(LabelComponent)
        label.refresh()
        if (this.carriedWoodAmount <= 0) label.hide()
        else label.show()
    }

    get assignedBuildTask() { return this.get(AssignedBuildTaskComponent) }

    get hasBuildTask() {
        return !(this.assignedBuildTask === undefined || this.assignedBuildTask?.task.isKilled())
    }

    get assignedDemolitionTask() {
        return this.get(AssignedDemolishTaskComponent)
    }

    /** Still valid only while the building lives, still has an order, and that order is ours. */
    get hasDemolitionTask() {
        const assigned = this.assignedDemolitionTask
        if (!assigned || assigned.building.isKilled()) return false
        return assigned.building.get(DemolishOrderComponent)?.isClaimedBy(this) ?? false
    }
}