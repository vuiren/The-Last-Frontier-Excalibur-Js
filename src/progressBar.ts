import { Actor, clamp, Color, GraphicsGroup, Rectangle, vec, Vector } from 'excalibur';

export class ProgressBar extends Actor {
  // Allocated once in onInitialize, mutated in place after that
  private bg!: Rectangle;
  private fill!: Rectangle;
  constructor(
    pos: Vector,
    private readonly barWidth = 4,
    private readonly barHeight = 1,
    private currentValue = 100,
    private maxValue = 100,
    private barColor = Color.Green,
    z = 3,
  ) {
    super({ name: "Progress Bar", pos: pos, anchor: vec(0.5, 1), z: z });
    this.barWidth = barWidth;
    this.barHeight = barHeight;
    this.maxValue = maxValue;
  }

  onInitialize(): void {
    this.bg = new Rectangle({
      width: this.barWidth,
      height: this.barHeight,
      color: Color.fromHex('#333333'),
    });
    this.fill = new Rectangle({
      width: this.barWidth,
      height: this.barHeight,
      color: this.barColor,
    });
    // Set up the graphic group once — we'll mutate fill.width from here on
    this.graphics.use(
      new GraphicsGroup({
        useAnchor: false,
        members: [
          { graphic: this.bg, offset: vec(0, 0) },
          { graphic: this.fill, offset: vec(0, 0) },
        ],
      })
    );
    this.hide(0)
  }

  show(fadeInMs: number, fadeOutMs: number, holdMs = 1000): void {
    this.actions.clearActions();
    this.actions.fade(1, fadeInMs).delay(holdMs).fade(0, fadeOutMs);
  }

  hide(fadeOutMs: number): void {
    this.actions.clearActions();
    this.actions.fade(0, fadeOutMs);
  }

  setValue(current: number, max?: number, showDelay?: number): void {
    const maxChanged = max !== undefined && max !== this.maxValue;
    if (max !== undefined) this.maxValue = max;
    const next = clamp(current, 0, this.maxValue);
    if (next === this.currentValue && !maxChanged) return; // nothing to update
    this.currentValue = next;
    if (this.fill) {
      this.fill.width = Math.max(this.barWidth * this.progress, 0.01);
    }
    if (showDelay !== undefined)
      this.show(showDelay, showDelay)
  }

  setColor(color: Color): void {
    this.barColor = color;
    if (this.fill) this.fill.color = color;
  }

  get progress(): number {
    return this.currentValue / this.maxValue;
  }
}