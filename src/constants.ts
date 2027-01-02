import { Vector } from "excalibur";

export const FrontGroundYLevel = 224

export enum HorizontalDirection {
    Left,
    Right
}

export enum Faction {
    Player,
    Enemy,
    UnclaimedPlayerUnit
}

export enum AttackType {
    Melee,
    Ranged
}

export enum MapNodeOwnership {
    Player = "PLAYER",
    Enemy = "ENEMY",
    Neutral = "NEUTRAL",
    Contested = "CONTESTED"
}

export enum Turn {
    Player = "PLAYER",
    Enemy = "ENEMY",
    Fight = "FIGHT",
    GameOver = "GAME OVER"
}

export enum UnitType {
    Soldier,
    Scout,
    UnclaimedSoldier,
    Zombie,
}

export const OWNER_LABEL: Record<MapNodeOwnership, string> = {
    [MapNodeOwnership.Player]: "Player",
    [MapNodeOwnership.Enemy]: "Enemy",
    [MapNodeOwnership.Neutral]: "Neutral",
    [MapNodeOwnership.Contested]: "Contested",
};

export const TURN_LABEL: Record<Turn, string> = {
    [Turn.Player]: "Player",
    [Turn.Enemy]: "Enemy",
    [Turn.Fight]: "Fight",
    [Turn.GameOver]: "Game Over"
};

export const zLabels: Record<string, number> = {
    "Default": 0,
    "TreesBackground": 1,
    "Buildings": 2,
    "DeadUnits": 3,
    "CityUnits": 4,
    "UnitMoveMarkers": 5,
    "Units": 6,
    "TreesForeground": 7,
    "Bullets": 8,
    "Barricades": 9,
};

export type TransitionEntry = { action?: () => void; delay?: number };

export type FightOutcome = 'won' | 'lost' | 'draw'

export function destinationReached(pos: Vector, destination: Vector, threashold: number = 1) {
    return Math.abs(destination.x - pos.x) < threashold
}

export function isHostile(faction: Faction, otherFaction: Faction): boolean {
    switch (faction) {
        case Faction.Enemy:
            return otherFaction === Faction.Player || otherFaction === Faction.UnclaimedPlayerUnit;
        case Faction.Player:
            return otherFaction === Faction.Enemy;
        case Faction.UnclaimedPlayerUnit:
            return otherFaction === Faction.Enemy;
        default:
            return true
    }
}

export interface FightSceneData {
    nodeId: string;
    friendlyUnitTypes: UnitType[];
    enemyUnitTypes: UnitType[];
}

export interface FightResultSceneData {
    nodeId: string;
    outcome: FightOutcome;
    survivedPlayerUnitTypes: UnitType[];
    survivedEnemyUnitTypes: UnitType[];
}