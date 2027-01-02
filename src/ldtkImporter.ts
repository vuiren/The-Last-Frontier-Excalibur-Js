import { FactoryProps, LdtkResource } from '@excaliburjs/plugin-ldtk';
import { Scene } from 'excalibur';
import { Resources } from './resources';
import { EntitySpawner } from './tacticalFight/entitySpawner';
import { Faction } from './constants';

export interface LevelImportDeps {
    entitySpawner: EntitySpawner;
}

// ---------------------------------------------------------------------------
// 4. Register a factory per LDtk entity identifier.
//
//    Each factory calls YOUR existing spawn function (which already adds the
//    actor to the scene and wires up the managers) and returns `undefined`,
//    so the plugin does NOT add anything itself. Returning undefined is the
//    supported way to say "I handled this entity, don't create a placeholder".
//
//    Call this BEFORE addToScene()/before the resource is processed.
// ---------------------------------------------------------------------------
export function registerLevelFactories(
    deps: LevelImportDeps,
    resource: LdtkResource = Resources.FirstLevel,
): void {
    const { entitySpawner } = deps;

    resource.registerEntityIdentifierFactories({
        // --- Player units (Units layer) ---
        PlayerSoldier: ({ worldPos }: FactoryProps) => {
            return entitySpawner.spawnSoldierUnit(worldPos.x);
        },

        UnclaimedSoldier: ({ worldPos }: FactoryProps) => {
            return entitySpawner.spawnUnclaimedSoldierUnit(worldPos.x);
        },

        PlayerScout: ({ worldPos }: FactoryProps) => {
            return entitySpawner.spawnScoutUnit(worldPos.x);
        },

        // --- Enemy units (Zombies layer) ---
        Zombie: ({ worldPos }: FactoryProps) => {
            return entitySpawner.spawnEnemyUnit(worldPos.x, 'enemyZombie');;
        },

        UnitSpawnPoint: ({ worldPos }: FactoryProps) => {
            return entitySpawner.spawnUnitSpawnPoint(worldPos.x, Faction.Player);
        },

        UnitEnemySpawnPoint: ({ worldPos }: FactoryProps) => {
            return entitySpawner.spawnUnitSpawnPoint(worldPos.x, Faction.Enemy);
        },

        // --- Player base (Buildings layer) ---
        Casarm: ({ worldPos }: FactoryProps) => {
            return entitySpawner.spawnPlayerBase(
                worldPos.x,
            );;
        },

        // --- Player barricade (Buildings layer) ---
        Barricade: ({ worldPos }: FactoryProps) => {
            return entitySpawner.spawnBarricade(
                worldPos.x
            );
        },

        // --- Player barricade (Buildings layer) ---
        Dead_Soldier: ({ worldPos }: FactoryProps) => {
            return entitySpawner.spawnDeadSoldier(
                worldPos.x
            );
        },

        // --- Infected building (Infected_Buildings layer) ---
        Infected_Building: ({ worldPos }: FactoryProps) => {
            return entitySpawner.spawnInfectedFarmHouse(
                worldPos.x,
            );;
        },

        Tree: ({ worldPos }: FactoryProps) => {
            return entitySpawner.spawnTree(
                worldPos.x,
            );;
        },
    });
}

// ---------------------------------------------------------------------------
// 5. One call that registers factories and renders the tile layers
//    (Floor + Bridges). Run this from your scene's onInitialize.
// ---------------------------------------------------------------------------
export function importLdtkLevel(
    scene: Scene,
    deps: LevelImportDeps,
    resource: LdtkResource,
): void {
    registerLevelFactories(deps, resource);

    // Draws the Floor & Bridges tile layers and runs the entity factories above.
    // useLevelOffsets:false keeps the level at (0,0); drop it to keep LDtk's world layout.
    resource.addToScene(scene, { useLevelOffsets: false });
}