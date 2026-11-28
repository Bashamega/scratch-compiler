/**
 * Attaches a key press event handler for the given key.
 * When the specified key is pressed, the callback is executed.
 */
function mapScratchKeyToDomKey(scratchKey: string): string | null {
  // Map from Scratch "event_whenkeypressed" field values to DOM KeyboardEvent.key values
  const keyMap: Record<string, string> = {
    "space": " ",
    "left arrow": "ArrowLeft",
    "right arrow": "ArrowRight",
    "up arrow": "ArrowUp",
    "down arrow": "ArrowDown",
    "any": "any"
  };
  const normalized = scratchKey.trim().toLowerCase();
  return keyMap[normalized] ?? normalized;
}

const pressedKeys = new Set<string>();
let keyStateTrackingStarted = false;

function startKeyStateTracking() {
  if (keyStateTrackingStarted || typeof window === "undefined") return;

  window.addEventListener("keydown", (event: KeyboardEvent) => {
    pressedKeys.add(event.key.toLowerCase());
  });
  window.addEventListener("keyup", (event: KeyboardEvent) => {
    pressedKeys.delete(event.key.toLowerCase());
  });
  window.addEventListener("blur", () => pressedKeys.clear());
  keyStateTrackingStarted = true;
}

export function isKeyPressed(key: string): boolean {
  startKeyStateTracking();
  const domKey = mapScratchKeyToDomKey(key);
  if (!domKey) return false;
  if (domKey === "any") return pressedKeys.size > 0;
  return pressedKeys.has(domKey.toLowerCase());
}

export function onKey(key: string, callback: () => void | Promise<void>) {
  startKeyStateTracking();
  const normalizedScratchKey = key.trim().toLowerCase();
  const domKey = mapScratchKeyToDomKey(normalizedScratchKey);

  window.addEventListener("keydown", (e: KeyboardEvent) => {
    // "any" matches any key
    if (domKey === "any") {
      callback();
      return;
    }

    // Compare after mapping, using case-insensitive comparison for text keys
    if (
      (typeof domKey === "string" && e.key.toLowerCase() === domKey.toLowerCase()) ||
      // For single characters, allow (e.g.) "a" == "A"
      (domKey?.length === 1 && e.key.length === 1 && e.key.toLowerCase() === domKey.toLowerCase())
    ) {
      callback();
    }
  });
}
