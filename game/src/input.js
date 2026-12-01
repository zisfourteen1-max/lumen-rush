// Keyboard + mouse input. The orb answers in the same frame: keys give a velocity
// vector, the pointer gives a target the orb chases, and either works alone.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pointer = { x: 640, y: 360, active: false, down: false };
    this.pressed = new Set(); // keys pressed since last poll (for menus)
    this.canvas = canvas;
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
      }
      this.keys.add(event.key.toLowerCase());
      this.pressed.add(event.key.toLowerCase());
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.pointer.x = (event.clientX - rect.left) * (canvas.width / rect.width);
      this.pointer.y = (event.clientY - rect.top) * (canvas.height / rect.height);
      this.pointer.active = true;
    });
    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.pointer.x = (event.clientX - rect.left) * (canvas.width / rect.width);
      this.pointer.y = (event.clientY - rect.top) * (canvas.height / rect.height);
      this.pointer.active = true;
      this.pointer.down = true;
      this.pressed.add('click');
    });
    window.addEventListener('pointerup', () => {
      this.pointer.down = false;
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
    });
  }

  // Unit vector from the held movement keys, or null when none are held.
  keyVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('arrowleft') || this.keys.has('a')) x -= 1;
    if (this.keys.has('arrowright') || this.keys.has('d')) x += 1;
    if (this.keys.has('arrowup') || this.keys.has('w')) y -= 1;
    if (this.keys.has('arrowdown') || this.keys.has('s')) y += 1;
    if (x === 0 && y === 0) return null;
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  wasPressed(key) {
    return this.pressed.has(key);
  }

  endFrame() {
    this.pressed.clear();
    this.pointer.down = false;
  }
}
