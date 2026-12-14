const FINISH_CAP_MS = 1500;

// Reveals streamed text at an even pace, one animation frame at a time, instead of in network-sized bursts.
export class Typewriter {
  private target = '';
  private shown = 0;
  private frame: number | null = null;
  private finishing = false;
  private resolveDone: (() => void) | null = null;
  private readonly paint: (text: string) => void;
  private readonly instant: boolean;

  constructor(paint: (text: string) => void) {
    this.paint = paint;
    this.instant = matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  update(text: string): void {
    this.target = text;
    if (this.instant || document.visibilityState !== 'visible') {
      this.flush();
      return;
    }
    this.schedule();
  }

  // Resolves once everything is on screen; a hidden or throttled frame gets the rest at once after a short cap.
  finish(): Promise<void> {
    this.finishing = true;
    if (this.shown >= this.target.length || this.instant || document.visibilityState !== 'visible') {
      this.flush();
      return Promise.resolve();
    }
    const done = new Promise<void>((resolve) => {
      this.resolveDone = resolve;
    });
    const cap = new Promise<void>((resolve) => setTimeout(resolve, FINISH_CAP_MS));
    this.schedule();
    return Promise.race([done, cap]).then(() => this.flush());
  }

  private flush(): void {
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    this.frame = null;
    if (this.shown !== this.target.length) {
      this.shown = this.target.length;
      this.paint(this.target);
    }
    this.resolveDone?.();
    this.resolveDone = null;
  }

  private schedule(): void {
    if (this.frame === null) this.frame = requestAnimationFrame(this.step);
  }

  private readonly step = (): void => {
    this.frame = null;
    const backlog = this.target.length - this.shown;
    if (backlog <= 0) {
      this.resolveDone?.();
      this.resolveDone = null;
      return;
    }
    // Catches up smoothly on a burst and never falls more than a few frames behind the stream.
    const chars = Math.max(this.finishing ? 4 : 1, Math.ceil(backlog / (this.finishing ? 8 : 24)));
    this.shown = Math.min(this.target.length, this.shown + chars);
    this.paint(this.target.slice(0, this.shown));
    this.schedule();
  };
}
