import { Actor, Circle, Color, EventEmitter, Vector } from "excalibur";
import { MapNodeOwnership } from "../constants";

export const OWNER_COLOR: Record<MapNodeOwnership, Color> = {
    [MapNodeOwnership.Player]: Color.fromHex('#3fa7ff'),
    [MapNodeOwnership.Enemy]: Color.fromHex('#e0483e'),
    [MapNodeOwnership.Neutral]: Color.fromHex('#7a828e'),
    [MapNodeOwnership.Contested]: Color.fromHex('#a28d03'),
};

export interface MapNodeInfo {
    nodeId: string;
    owner: MapNodeOwnership;
}

export class MapNode extends Actor {
    public customEvents = new EventEmitter<{
        nodeHovered: MapNodeInfo;
        nodeClicked: MapNodeInfo;
        nodeRMBClicked: MapNodeInfo;
    }>();

    nodeId: string;
    owner: MapNodeOwnership;

    get selected() { return this._selected; }
    set selected(value: boolean) {
        if (this._selected === value) return;
        this._selected = value;
        this.refreshGraphics();
    }

    private hovered = false;
    private _selected = false;
    private readonly circleGfx: Circle;

    constructor(pos: Vector, nodeId: string, ownership: MapNodeOwnership) {
        super({
            pos: pos,
            z: 1,
        });

        this.nodeId = nodeId
        this.owner = ownership

        this.circleGfx = new Circle({
            radius: 20,
            color: OWNER_COLOR[ownership],
            strokeColor: Color.Black,
            lineWidth: 1,
        });
        this.graphics.use(this.circleGfx);

        this.on('pointerenter', () => this.onHoverStart());
        this.on('pointerleave', () => this.onHoverEnd());
        this.on('pointerdown', (evt) => this.onPointerDown());
    }

    changeOwnership(newOwnership: MapNodeOwnership){
        this.owner = newOwnership
        this.refreshGraphics()
    }

    private onHoverStart() {
        this.hovered = true;
        this.customEvents.emit('nodeHovered', { nodeId: this.nodeId, owner: this.owner });
        this.refreshGraphics();
    }

    private onHoverEnd() {
        this.hovered = false;
        this.customEvents.emit('nodeHovered', null);
        this.refreshGraphics();
    }

    private refreshGraphics() {
        this.circleGfx.color = OWNER_COLOR[this.owner];

        if (this._selected) {
            this.circleGfx.strokeColor = Color.Yellow;
            this.circleGfx.lineWidth = 2;
        } else if (this.hovered) {
            this.circleGfx.strokeColor = Color.White;
            this.circleGfx.lineWidth = 1;
        } else {
            this.circleGfx.strokeColor = Color.Black;
            this.circleGfx.lineWidth = 1;
        }
    }

    private onPointerDown() {
        this.customEvents.emit('nodeClicked', { nodeId: this.nodeId, owner: this.owner })
        console.log(`MapNode clicked, owner: ${this.owner}`);
    }
}