import * as ex from 'excalibur'
import { Resources } from '../../resources'
import { MapNode } from '../mapNode'

export class StartFightButton extends ex.Actor {
    constructor(pos: ex.Vector, private readonly mapNode: MapNode, private readonly startFightFunc: (mapNode: MapNode) => void) {
        super({
            pos: pos,
        })
    }

    onInitialize() {
        const idleAnimation = Resources.StartFightButton.getAnimation('Idle')
        const hoverAnimation = Resources.StartFightButton.getAnimation('Hover')

        this.graphics.add('idle', idleAnimation!)
        this.graphics.add('hover', hoverAnimation!)
        this.graphics.use('idle')

        // Use the graphic's bounds as the clickable area
        this.pointer.useGraphicsBounds = true

        this.on('pointerup', () => {
            this.startFightFunc(this.mapNode)
        })

        this.on('pointerenter', () => {
            this.graphics.use('hover')
        })

        this.on('pointerleave', () => {
            this.graphics.use('idle')
        })

        this.scale = ex.vec(2, 2)
    }
}