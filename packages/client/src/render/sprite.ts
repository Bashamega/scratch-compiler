import type { ScratchTarget } from "@scratch-compiler/types";
import { SCRATCH_STAGE_HEIGHT, SCRATCH_STAGE_WIDTH } from "../config";
import type { Stage } from "./stage";
import { Image as KonvaImage } from "konva/lib/shapes/Image";
import * as events from "../blocks/events";
import { loadCostumeImage } from "./costumeImage";
import type { ScratchEventHandler } from "../events/eventBus";
import { SoundPlayer } from "./sound";

function colorToRgb(color: string): [number, number, number] | null {
  if (!CSS.supports("color", color)) return null;

  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;

  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
  return [red, green, blue];
}

export class Sprite {
  data: ScratchTarget;
  private soundPlayer: SoundPlayer;
  images: HTMLImageElement[] = [];
  konvaNode: KonvaImage;
  private isReady = false;
  private ready: Promise<void>;
  private stage?: Stage;

  /**
   * Attaches a Scratch event callback to this sprite.
   * This provides a scalable way for the CLI to wire up converted JS blocks.
   *
   * @param eventName The event type (e.g., 'click', 'flag', 'keypress')
   * @param keyOrCallback If eventName is 'keypress', this should be the key string; otherwise, the callback function.
   * @param maybeCallback The callback function if eventName is 'keypress', otherwise undefined.
   */
  on(
    eventName: "click" | "flag",
    callback: ScratchEventHandler
  ): void;
  on(
    eventName: "keypress",
    key: string,
    callback: ScratchEventHandler
  ): void;
  on(
    eventName: "broadcast",
    message: string,
    callback: ScratchEventHandler
  ): void;
  on(
    eventName: "click" | "flag" | "keypress" | "broadcast",
    keyOrCallback: string | ScratchEventHandler,
    maybeCallback?: ScratchEventHandler
  ): void {
    switch (eventName) {
      case "click":
        if (typeof keyOrCallback === "function") {
          events.onClick(this, keyOrCallback);
        } else {
          console.warn(`[Sprite] Callback must be provided for 'click' event`);
        }
        break;
      case "flag":
        if (typeof keyOrCallback === "function") {
          events.onFlag(true, keyOrCallback);
        } else {
          console.warn(`[Sprite] Callback must be provided for 'flag' event`);
        }
        break;
      case "keypress":
        if (typeof keyOrCallback === "string" && typeof maybeCallback === "function") {
          events.onKey(keyOrCallback, maybeCallback);
        } else {
          console.warn(`[Sprite] For 'keypress', provide a key and a callback: on('keypress', key, callback)`);
        }
        break;
      case "broadcast":
        if (typeof keyOrCallback === "string" && typeof maybeCallback === "function") {
          if (!this.stage) {
            console.warn(
              `[Sprite] Cannot register broadcast handler before draw(stage) attaches sprite to a stage`,
            );
            break;
          }
          this.stage.on("broadcast", keyOrCallback, maybeCallback);
        } else {
          console.warn(
            `[Sprite] For 'broadcast', provide a message and a callback: on('broadcast', message, callback)`,
          );
        }
        break;
      default:
        console.warn(`[Sprite] Unknown event type: ${eventName}`);
    }
  }

  /** Shortcut for on('click', ...) */
  onClick(callback: ScratchEventHandler) {
    this.on("click", callback);
  }

  /** Shortcut for on('flag', ...) */
  onFlag(callback: ScratchEventHandler) {
    this.on("flag", callback);
  }

  /**
   * Shortcut for on('keypress', key, callback)
   */
  onKeyPress(key: string, callback: ScratchEventHandler) {
    this.on("keypress", key, callback);
  }

  /** Shortcut for on('broadcast', message, callback) */
  onBroadcast(message: string, callback: ScratchEventHandler) {
    this.on("broadcast", message, callback);
  }

  broadcast(message: string) {
    if (!this.stage) {
      console.warn(`[Sprite] Cannot broadcast before draw(stage) attaches sprite to a stage`);
      return;
    }
    this.stage.broadcast(message);
  }

  broadcastAndWait(message: string) {
    if (!this.stage) {
      console.warn(`[Sprite] Cannot broadcastAndWait before draw(stage) attaches sprite to a stage`);
      return Promise.resolve();
    }
    return this.stage.broadcastAndWait(message);
  }

  constructor(data: ScratchTarget) {
    this.data = data;
    this.soundPlayer = new SoundPlayer(data);
    this.konvaNode = new KonvaImage({
      name: data.name,
      image: new Image()
    });

    // Load all costumes and track when all are ready
    const promises = this.data.costumes.map((costume, index) =>
      loadCostumeImage(costume).then((img) => {
        this.images[index] = img;
      }),
    );

    // This promise resolves when all images are loaded
    this.ready = Promise.all(promises).then(() => {
      this.isReady = true;
    });
  }

  private attachToStage(stage: Stage) {
    stage.addSprite(this);
    if (this.stage === stage) return;

    this.konvaNode.remove();
    stage.spriteLayer.add(this.konvaNode);
    this.stage = stage;
  }

  /** Draws the sprite, waits for images if needed */
  draw(stage: Stage) {
    this.attachToStage(stage);

    if (this.isReady) {
      this.performDraw(stage);
    } else {
      this.ready
        .then(() => {
          this.performDraw(stage);
        })
        .catch(console.error);
    }
  }

  private performDraw(stage: Stage) {
    if (!this.data.visible) {
      this.konvaNode.visible(false);
      stage.spriteLayer.batchDraw();
      return;
    }

    const idx = this.data.currentCostume ?? 0;
    const image = this.images[idx];
    if (!image) return;

    const costume = this.data.costumes[idx];

    const x = this.data.x ?? 0;
    const y = this.data.y ?? 0;
    const direction = this.data.direction ?? 90;
    const size = this.data.size ?? 100;

    const bitmapResolution = costume.bitmapResolution ?? 1;

    // --------------------------
    // Scratch coordinates -> canvas
    // --------------------------
    const canvasX = SCRATCH_STAGE_WIDTH / 2 + x;
    const canvasY = SCRATCH_STAGE_HEIGHT / 2 - y; // flip y-axis

    // --------------------------
    // Rotation center (normalized by bitmap resolution)
    // --------------------------
    const rotationCenterX =
      (costume.rotationCenterX ?? image.width / 2) / bitmapResolution;
    const rotationCenterY =
      (costume.rotationCenterY ?? image.height / 2) / bitmapResolution;

    // --------------------------
    // Draw width/height normalized by bitmap resolution
    // --------------------------
    const drawWidth = image.width / bitmapResolution;
    const drawHeight = image.height / bitmapResolution;

    this.konvaNode.setAttrs({
      image: image,
      x: canvasX,
      y: canvasY,
      width: drawWidth,
      height: drawHeight,
      rotation: direction - 90,
      scaleX: size / 100,
      scaleY: size / 100,
      offsetX: rotationCenterX,
      offsetY: rotationCenterY,
      visible: true,
    });

    stage.spriteLayer.batchDraw();
  }
  nextCostume() {
    // Advances to the next costume, wrapping around as needed
    if (!Array.isArray(this.data.costumes) || this.data.costumes.length === 0) return;
    const current = this.data.currentCostume ?? 0;
    const next = (current + 1) % this.data.costumes.length;
    this.data.currentCostume = next;
    if (this.stage) {
      this.draw(this.stage);
    }
  }

  /**
   * Switches to a specific costume, by index (number) or name (string).
   * If provided a string, finds the first costume whose name matches (case-sensitive).
   * If provided an out-of-bounds index or unknown name, does nothing.
   */
  switchCostumeTo(costume: number | string) {
    if (!Array.isArray(this.data.costumes) || this.data.costumes.length === 0) return;

    let idx = -1;
    if (typeof costume === "number") {
      // Clamp to valid range
      if (Number.isInteger(costume) && costume >= 0 && costume < this.data.costumes.length) {
        idx = costume;
      }
    } else if (typeof costume === "string") {
      idx = this.data.costumes.findIndex(c => c.name === costume);
    }

    if (idx >= 0 && idx < this.data.costumes.length) {
      this.data.currentCostume = idx;
      if (this.stage) {
        this.draw(this.stage);
      }
    }
  }

  turnRight(degrees: number) {
    this.turnBy(degrees);
  }

  turnLeft(degrees: number) {
    this.turnBy(-degrees);
  }
  move(steps: number) {
    if (!Number.isFinite(steps)) {
      console.warn(`[Sprite] move expected a finite number, received ${steps}`);
      return;
    }

    // In Scratch, 0 degrees is up, 90 is right -- convert degrees to radians for math
    const direction = (this.data.direction ?? 90);
    const radians = (direction - 90) * (Math.PI / 180);

    // Each "step" is 1 unit in scratch coordinate space
    this.data.x = (this.data.x ?? 0) + steps * Math.cos(radians);
    this.data.y = (this.data.y ?? 0) + steps * Math.sin(radians);

    if (this.stage) {
      this.draw(this.stage);
    }
  }
  gotoXY(x: number, y: number) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      console.warn(`[Sprite] gotoXY expected finite numbers, received x: ${x}, y: ${y}`);
      return;
    }
    this.data.x = x;
    this.data.y = y;
    if (this.stage) {
      this.draw(this.stage);
    }
  }
  motionSetY(y:number) {
    if (!Number.isFinite(y)) {
      console.warn(`[Sprite] move expected a finite number, received ${y}`);
      return;
    }
    this.data.y = y;
    if(this.stage) (
      this.draw(this.stage)
    )
  }
  motionSetX(x:number) {
    if (!Number.isFinite(x)) {
      console.warn(`[Sprite] move expected a finite number, received ${x}`);
      return;
    }
    this.data.x = x;
    if(this.stage) (
      this.draw(this.stage)
    )
  }
  setSizeTo(size: number) {
    if (!Number.isFinite(size)) {
      console.warn(
        `[Sprite] setSizeTo expected a finite number, received ${size}`,
      );
      return;
    }
    this.data.size = size;
    if (this.stage) {
      this.draw(this.stage);
    }
  }

  /**
   * Checks if this sprite is touching another object.
   * @param targetName The name of the target sprite, "_mouse_", or "_edge_".
   */
  isTouching(targetName: "_mouse_" | "_edge_"): boolean {
    if (!this.stage) return false;

    if (targetName === "_edge_") {
      // Ensure current bounds are updated
      const rect = this.konvaNode.getClientRect();
      return (
        rect.x < 0 ||
        rect.y < 0 ||
        rect.x + rect.width > SCRATCH_STAGE_WIDTH ||
        rect.y + rect.height > SCRATCH_STAGE_HEIGHT
      );
    }

    if (targetName === "_mouse_") {
      const pos = this.stage.konvaStage.getPointerPosition();
      if (!pos) return false;

      // Konva's getIntersection is perfect for checking if a point is over a node
      const intersected = this.stage.konvaStage.getIntersection(pos);
      return intersected === this.konvaNode;
    }

    // Otherwise, check for collision with another sprite by name
    const targetSprite = this.stage.sprites.find(
      (s) => s.data.name === targetName && s !== this
    );
    if (!targetSprite) return false;

    // A simple AABB intersection check for now. 
    // This can be upgraded to pixel-perfect if needed later.
    const r1 = this.konvaNode.getClientRect();
    const r2 = targetSprite.konvaNode.getClientRect();

    return !(
      r2.x > r1.x + r1.width ||
      r2.x + r2.width < r1.x ||
      r2.y > r1.y + r1.height ||
      r2.y + r2.height < r1.y
    );
  }

  isTouchingColor(color: string): boolean {
    if (!this.stage || !this.data.visible || !this.isReady) return false;

    const rgb = colorToRgb(color);
    if (!rgb) return false;

    const width = this.stage.logicalWidth;
    const height = this.stage.logicalHeight;
    const rect = this.konvaNode.getClientRect();
    const left = Math.max(0, Math.floor(rect.x));
    const top = Math.max(0, Math.floor(rect.y));
    const right = Math.min(width, Math.ceil(rect.x + rect.width));
    const bottom = Math.min(height, Math.ceil(rect.y + rect.height));
    if (right <= left || bottom <= top) return false;

    const canvasConfig = {
      x: left,
      y: top,
      width: right - left,
      height: bottom - top,
      pixelRatio: 1,
    };
    const wasVisible = this.konvaNode.visible();
    let sceneCanvas: HTMLCanvasElement;
    this.konvaNode.visible(false);
    try {
      sceneCanvas = this.stage.konvaStage.toCanvas(canvasConfig);
    } finally {
      this.konvaNode.visible(wasVisible);
    }

    const spriteCanvas = this.konvaNode.toCanvas(canvasConfig);
    const sceneContext = sceneCanvas.getContext("2d", {
      willReadFrequently: true,
    });
    const spriteContext = spriteCanvas.getContext("2d", {
      willReadFrequently: true,
    });
    if (!sceneContext || !spriteContext) return false;

    const scenePixels = sceneContext.getImageData(
      0,
      0,
      canvasConfig.width,
      canvasConfig.height,
    ).data;
    const spritePixels = spriteContext.getImageData(
      0,
      0,
      canvasConfig.width,
      canvasConfig.height,
    ).data;

    for (let index = 0; index < scenePixels.length; index += 4) {
      if (
        spritePixels[index + 3] > 0 &&
        scenePixels[index + 3] > 0 &&
        scenePixels[index] === rgb[0] &&
        scenePixels[index + 1] === rgb[1] &&
        scenePixels[index + 2] === rgb[2]
      ) {
        return true;
      }
    }
    return false;
  }

  /**
   * If the sprite is touching the edge of the stage, bounce it back.
   * This matches Scratch's "if on edge, bounce" block.
   */
  ifOnEdgeBounce() {
    if (!this.stage) return;

    // Ensure the node is updated with current data to get accurate bounding box
    this.performDraw(this.stage);

    // Get bounding box in canvas coordinates
    const rect = this.konvaNode.getClientRect();
    const stageWidth = SCRATCH_STAGE_WIDTH;
    const stageHeight = SCRATCH_STAGE_HEIGHT;

    let bounced = false;
    let direction = this.data.direction ?? 90;
    let x = this.data.x ?? 0;
    let y = this.data.y ?? 0;

    // Left edge
    if (rect.x < 0) {
      x += -rect.x;
      direction = -direction;
      bounced = true;
    }
    // Right edge
    else if (rect.x + rect.width > stageWidth) {
      x -= (rect.x + rect.width - stageWidth);
      direction = -direction;
      bounced = true;
    }

    // Top edge
    if (rect.y < 0) {
      y -= -rect.y; // canvas Y is inverted from Scratch Y
      direction = 180 - direction;
      bounced = true;
    }
    // Bottom edge
    else if (rect.y + rect.height > stageHeight) {
      y += (rect.y + rect.height - stageHeight);
      direction = 180 - direction;
      bounced = true;
    }

    if (bounced) {
      // Normalize direction to (-180, 180]
      direction = direction % 360;
      if (direction <= -180) direction += 360;
      if (direction > 180) direction -= 360;

      this.data.direction = direction;
      this.data.x = x;
      this.data.y = y;
      this.draw(this.stage);
    }
  }
  /**
   * Hide the sprite (makes it invisible).
   */
  hide() {
    this.data.visible = false;
    if (this.stage) {
      this.draw(this.stage);
    }
  }

  /**
   * Show the sprite (makes it visible).
   */
  show() {
    this.data.visible = true;
    if (this.stage) {
      this.draw(this.stage);
    }
  }

  setVolume(volume: number) {
    this.soundPlayer.setVolume(volume);
  }

  playSound(soundName: string): Promise<void> {
    return this.soundPlayer.play(soundName);
  }

  playSoundUntilDone(soundName: string): Promise<void> {
    return this.soundPlayer.play(soundName);
  }

  private turnBy(delta: number) {
    if (!Number.isFinite(delta)) {
      console.warn(`[Sprite] turnBy expected a finite number, received ${delta}`);
      return;
    }

    this.data.direction = (this.data.direction ?? 90) + delta;

    if (this.stage) {
      this.draw(this.stage);
    }
  }
}
