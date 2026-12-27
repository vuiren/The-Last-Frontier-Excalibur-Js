import { AsepriteResource } from "@excaliburjs/plugin-aseprite";
import { Faction, AttackType, UnitType } from "../../constants";
import { Resources } from "../../resources";

export interface UnitConfig {
    name: string;
    health: number;
    speed: number;
    detectionRange: number;
    attackRange?: number; // if not provided, defaults to detectionRange
    attackCooldown: number;
    faction: Faction;
    attackType: AttackType;
    attackDamage: number;
    hitReactChance?: number; // 0 to 1, chance to react to being hit by moving towards the hit direction
    graphicSource: AsepriteResource;
    stunTime: number;
    damageMultiplierWhenShotFromBehind: number;
    unitType: UnitType;

    cost: { food: number }
}

export const UnitConfigs = {
    playerSoldier: {
        name: "Player Soldier Unit",
        health: 50,
        speed: 35,
        attackRange: 60,
        detectionRange: 100,
        attackCooldown: 500,
        attackType: AttackType.Ranged,
        faction: Faction.Player,
        attackDamage: 10,
        stunTime: 1,
        damageMultiplierWhenShotFromBehind: 1.5,
        graphicSource: Resources.SoldierUnit,
        unitType: UnitType.Soldier,
        cost: {
            food: 2
        }
    },

    playerScout: {
        name: "Player Scout Unit",
        health: 50,
        speed: 55,
        detectionRange: 60,
        attackCooldown: 500,
        attackType: AttackType.Ranged,
        faction: Faction.Player,
        attackDamage: 10,
        stunTime: 1,
        damageMultiplierWhenShotFromBehind: 1.5,
        graphicSource: Resources.SoldierUnit,
        unitType: UnitType.Scout,
        cost: {
            food: 2
        }
    },

    unclaimedSoldier: {
        name: "Unclaimed Soldier Unit",
        health: 50,
        speed: 35,
        detectionRange: 60,
        attackCooldown: 500,
        attackType: AttackType.Ranged,
        faction: Faction.UnclaimedPlayerUnit,
        attackDamage: 10,
        stunTime: 1,
        damageMultiplierWhenShotFromBehind: 1.5,
        graphicSource: Resources.SoldierUnit,
        unitType: UnitType.UnclaimedSoldier,
        cost: {
            food: 2
        }
    },

    enemyZombie: {
        name: "Enemy Zombie Unit",
        health: 250,
        speed: 25,
        attackRange: 12,
        detectionRange: 40,
        attackCooldown: 700,
        attackType: AttackType.Melee,
        faction: Faction.Enemy,
        hitReactChance: 0.5,
        attackDamage: 5,
        stunTime: 2,
        damageMultiplierWhenShotFromBehind: 1.5,
        graphicSource: Resources.SoldierZombie,
        unitType: UnitType.Zombie,
        cost: {
            food: 0
        }
    },

} satisfies Record<string, UnitConfig>;

export type UnitConfigKey = keyof typeof UnitConfigs;