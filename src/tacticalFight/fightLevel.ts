import { Color, Engine, ExcaliburGraphicsContext, PointerComponent, Scene, SceneActivationContext, Timer, vec } from "excalibur";
import { drawDottedLine } from "../drawDottedLine";
import { importLdtkLevel } from "../ldtkImporter";
import { EntitySpawner } from "./entitySpawner";
import { BuildManager, BuildSpawns } from "./managers/buildManager";
import { GroupsManager } from "./managers/groupsManager";
import { ResourcesManager } from "./managers/resourcesManager";
import { UnitsCollisionManager } from "./managers/unitsCollisionManager";
import { UnitSpawnPointComponent } from "./components/components";
import { UnemployedManager } from "./managers/unemployedManager";
import { BuildersManager } from "./managers/buildersManager";
import { ActiveOrdersManager } from "./managers/activeOrdersManager";
import { WinLoseManager } from "./managers/winLoseManager";
import { Resources } from "../resources";
import { CameraManager } from "./managers/cameraManager";
import { Faction, FightOutcome, FightSceneData, UnitType } from "../constants";
import { Unit } from "./units/unit";

export class FightLevel extends Scene {
    protected resourcesManager!: ResourcesManager
    protected activeOrdersManager!: ActiveOrdersManager
    protected unitsCollisionManager!: UnitsCollisionManager;
    protected entitySpawner!: EntitySpawner;
    protected buildersManager!: BuildersManager
    protected unemployedManager!: UnemployedManager
    protected groupsManager!: GroupsManager;
    protected cameraManager!: CameraManager;
    protected winLoseManager!: WinLoseManager
    protected buildManager!: BuildManager;

    protected dashOffset = 0;
    protected dashLen = 6;
    protected gapLen = 4;

    protected movingCameraRight = false;
    protected movingCameraLeft = false;

    protected friendlyUnitTypesToSpawn: UnitType[] = []
    protected enemyUnitTypesToSpawn: UnitType[] = []
    protected fightNodeId!: string;
    protected friendlyUnitsFromStrategyMap: Unit[] = []
    protected enemyUnitsFromStrategyMap: Unit[] = []

    override onInitialize(engine: Engine): void {
        this.wireUi();
    }

    override onActivate(context: SceneActivationContext<FightSceneData, undefined>): void {
        const tacticalMapUi = document.getElementById("tactical-map-ui") as HTMLElement
        tacticalMapUi.hidden = false

        const strategicMapUi = document.getElementById("strategic-map-ui") as HTMLElement
        strategicMapUi.hidden = true

        this.engine.timescale = 1;

        this.resourcesManager = new ResourcesManager(5)
        this.activeOrdersManager = new ActiveOrdersManager()
        this.buildersManager = new BuildersManager(this)
        this.unemployedManager = new UnemployedManager(this)
        this.cameraManager = new CameraManager(this)
        this.winLoseManager = new WinLoseManager(this)
        this.unitsCollisionManager = new UnitsCollisionManager(this);
        this.groupsManager = new GroupsManager(this.unitsCollisionManager)
        this.entitySpawner = new EntitySpawner(this, this.groupsManager, this.resourcesManager, this.activeOrdersManager);
        this.buildManager = new BuildManager(this, this.entitySpawner)

        this.winLoseManager.events.on('won', () => this.showFightResult('won'));
        this.winLoseManager.events.on('lost', () => this.showFightResult('lost'));

        const pointers = this.world.query([PointerComponent]);

        pointers.entityAdded$.subscribe(e => {
            e.get(PointerComponent).useColliderShape = false;
        });

        this.backgroundColor = Color.fromHex("1F4073");
        this.camera.zoom = 3
        this.camera.pos = vec(400, 175);

        this.loadLevel()

        this.wireBuildUi()

        if (context.data === undefined) return
        const { friendlyUnitTypes, enemyUnitTypes, nodeId } = context.data;
        this.friendlyUnitTypesToSpawn = friendlyUnitTypes
        this.enemyUnitTypesToSpawn = enemyUnitTypes
        this.fightNodeId = nodeId

        this.spawnUnits(friendlyUnitTypes, Faction.Player)
        this.spawnUnits(enemyUnitTypes, Faction.Enemy)
    }

    private spawnUnits(unitsToSpawn: UnitType[], faction: Faction) {
        const unitsToSpawnQueue: UnitType[] = [];
        unitsToSpawn.forEach(x => {
            unitsToSpawnQueue.push(x)
        })

        const spawnPoints = this.world.query([UnitSpawnPointComponent]);
        spawnPoints.entities.filter(x => x.get(UnitSpawnPointComponent).faction === faction).forEach(element => {
            if (unitsToSpawnQueue.length === 0) return
            const unitToSpawn = unitsToSpawnQueue.shift()
            switch (unitToSpawn) {
                case UnitType.Soldier:
                    this.friendlyUnitsFromStrategyMap.push(this.entitySpawner.spawnSoldierUnit(element.get(UnitSpawnPointComponent).posX))
                    break;
                case UnitType.Zombie:
                    this.enemyUnitsFromStrategyMap.push(this.entitySpawner.spawnEnemyUnit(element.get(UnitSpawnPointComponent).posX, "enemyZombie"))
                    break
            }
        });
    }

    override onDeactivate(context: SceneActivationContext) {
        const root = document.getElementById('fight-result') as HTMLElement;
        root.hidden = true;

        const tacticalMapUi = document.getElementById("tactical-map-ui") as HTMLElement
        tacticalMapUi.hidden = true

        const strategicMapUi = document.getElementById("strategic-map-ui") as HTMLElement
        strategicMapUi.hidden = false

        this.clear();
    }

    override onPreUpdate(engine: Engine, elapsed: number): void {
        this.buildersManager.takeTasks()
        this.cameraManager.moveCamera(this.movingCameraRight, this.movingCameraLeft, elapsed)

        this.unitsCollisionManager.checkCollisions();
        this.groupsManager.update();
        this.winLoseManager.check(elapsed);
    }

    onPostUpdate(engine: Engine, delta: number) {
        this.dashOffset = (this.dashOffset + delta * 0.04) % (this.dashLen + this.gapLen);
    }

    onPreDraw(ctx: ExcaliburGraphicsContext) {
        for (const group of this.groupsManager.groups) {
            const screenPositions = group.members.map(m =>
                this.engine.worldToScreenCoordinates(m.globalPos)
            );
            for (let i = 0; i < screenPositions.length - 1; i++) {
                drawDottedLine(ctx, this.dashOffset, screenPositions[i], screenPositions[i + 1], undefined, this.dashLen, this.gapLen);
            }
        }
    }

    private wireUi() {
        const btnRight = document.getElementById('move-camera-right')!;
        btnRight.addEventListener('pointerenter', () => { this.movingCameraRight = true; });
        btnRight.addEventListener('pointerleave', () => { this.movingCameraRight = false; });

        const btnLeft = document.getElementById('move-camera-left')!;
        btnLeft.addEventListener('pointerenter', () => { this.movingCameraLeft = true; });
        btnLeft.addEventListener('pointerleave', () => { this.movingCameraLeft = false; });

        const zoomInButton = document.getElementById('zoom-in') as HTMLButtonElement
        zoomInButton.addEventListener('click', () => {
            this.camera.zoom = 3
            this.camera.pos = vec(this.camera.pos.x, 175)
        })

        const zoomOutButton = document.getElementById('zoom-out') as HTMLButtonElement
        zoomOutButton.addEventListener('click', () => {
            this.camera.zoom = 2
            this.camera.pos = vec(this.camera.pos.x, 200)
        })
    }

    private wireBuildUi() {
        const cutOrderButton = document.getElementById('cut-order-btn') as HTMLButtonElement
        cutOrderButton.addEventListener('click', () => {
            this.activeOrdersManager.toggleCutOrder()
        })

        const demolishOrderButton = document.getElementById('demolish-order-btn') as HTMLButtonElement
        demolishOrderButton.addEventListener('click', () => {
            this.activeOrdersManager.toggleDemolishOrder()
        })

        const btnCancel = document.getElementById('cancel-building') as HTMLButtonElement;
        btnCancel.addEventListener('click', () => {
            if (btnCancel.disabled) return;
            this.buildManager.stopPlacingBuilding();
            btnCancel.disabled = true
        });

        const COOLDOWN_MS = 500;

        this.setupBuildButton('place-barricade', 'barricadeSpawn', COOLDOWN_MS);
        this.setupBuildButton('place-farm', 'farmSpawn', COOLDOWN_MS);
        this.setupBuildButton('place-builder-outpost', 'builderOutpostSpawn', COOLDOWN_MS);
        this.setupBuildButton('place-storage', 'storageSpawn', COOLDOWN_MS);
        this.setupBuildButton('place-woodcutters-home', 'woodcuttersHomeSpawn', COOLDOWN_MS);
        this.setupBuildButton('place-log', 'logSpawn', COOLDOWN_MS);
        this.setupBuildButton('place-unemployed-rest-place', 'unemployedRestPlace', COOLDOWN_MS);
    }

    private setupBuildButton(elementId: string, buildType: BuildSpawns, cooldownMs: number) {
        const button = document.getElementById(elementId) as HTMLButtonElement;
        const cancelButton = document.getElementById("cancel-building") as HTMLButtonElement;

        const cooldownTimer = new Timer({
            repeats: false,
            interval: cooldownMs,
            onComplete: () => {
                button.classList.remove('cooldown');
                button.disabled = false;
                this.buildManager.onCooldown = false;
            }
        });
        this.engine.add(cooldownTimer);

        button.addEventListener('click', () => {
            if (button.disabled) return;

            if (this.buildManager.isPlacingBuilding && this.buildManager.buildType === buildType) {
                cancelButton.disabled = true
                this.buildManager.stopPlacingBuilding();

            } else {
                cancelButton.disabled = false
                this.buildManager.onCooldown = false;
                this.buildManager.setBuildingType(buildType);
                this.buildManager.startPlacingBuilding();
            }
        });

        this.buildManager.events.on(buildType, () => {
            button.style.setProperty('--cooldown', `${cooldownMs}ms`);
            button.classList.add('cooldown');
            button.disabled = true;
            this.buildManager.onCooldown = true;
            cooldownTimer.reset();
            cooldownTimer.start();
        });
    }

    private showFightResult(outcome: FightOutcome) {
        const title = document.getElementById('fight-result-title') as HTMLElement;
        const text = document.getElementById('fight-result-text') as HTMLElement;
        const returnButton = document.getElementById('fight-result-return-to-map') as HTMLButtonElement;
        title.textContent = outcome === 'won' ? 'You win' : 'You lose';
        text.textContent = outcome === 'won' ? 'The infection is cleared.' : 'Your base has fallen.';

        const root = document.getElementById('fight-result') as HTMLElement;
        root.dataset.outcome = outcome;
        root.hidden = false;

        const survivedPlayerUnitTypes = this.friendlyUnitsFromStrategyMap.filter(x => !x.isKilled).map(x => x.unitType)
        //this.engine.timescale = 0.5;

        returnButton.onclick = () => {
            this.engine.goToScene("strategicMap", { sceneActivationData: { outcome, survivedPlayerUnitTypes: survivedPlayerUnitTypes, nodeId: this.fightNodeId } })
        };
    }

    protected loadLevel() {
        importLdtkLevel(this, {
            entitySpawner: this.entitySpawner,
        }, Resources.FirstLevel);
    }
}

