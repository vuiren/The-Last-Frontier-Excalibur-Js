import { TurnController } from "../managers/turnManager";

export class BaseTurnController implements TurnController {
    protected isActive: boolean = false;
    protected onComplete?: () => void;

    constructor(
    ) { }

    activate(_onComplete: () => void): void {
        this.isActive = true;
        this.onComplete = _onComplete;
    }

    deactivate(): void {
        this.isActive = false;
        this.onComplete = undefined;
    }
}