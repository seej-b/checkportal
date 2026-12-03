/** Matriz de teclado estándar ANSI/ISO en español. `code` = KeyboardEvent.code (independiente de idioma). */

export interface VirtualKey {
  code: string;
  label: string;
  width?: number;
}

export interface KeyRow {
  id: string;
  label: string;
  keys: VirtualKey[];
}

const W = (label: string, code: string, width = 1): VirtualKey => ({ label, code, width });

export const KEY_LAYOUT: KeyRow[] = [
  {
    id: 'function',
    label: 'Función',
    keys: [
      W('Esc', 'Escape'),
      W('F1', 'F1'), W('F2', 'F2'), W('F3', 'F3'), W('F4', 'F4'),
      W('F5', 'F5'), W('F6', 'F6'), W('F7', 'F7'), W('F8', 'F8'),
      W('F9', 'F9'), W('F10', 'F10'), W('F11', 'F11'), W('F12', 'F12'),
      W('Impr', 'PrintScreen'), W('Bloq', 'ScrollLock'), W('Pausa', 'Pause'),
    ],
  },
  {
    id: 'digits',
    label: 'Dígitos',
    keys: [
      W('º', 'Backquote'), W('1', 'Digit1'), W('2', 'Digit2'), W('3', 'Digit3'),
      W('4', 'Digit4'), W('5', 'Digit5'), W('6', 'Digit6'), W('7', 'Digit7'),
      W('8', 'Digit8'), W('9', 'Digit9'), W('0', 'Digit0'), W("'", 'Minus'),
      W('¡', 'Equal'), W('Retroceso', 'Backspace', 2),
    ],
  },
  {
    id: 'qwerty',
    label: 'QWERTY',
    keys: [
      W('Tab', 'Tab', 1.5), W('Q', 'KeyQ'), W('W', 'KeyW'), W('E', 'KeyE'),
      W('R', 'KeyR'), W('T', 'KeyT'), W('Y', 'KeyY'), W('U', 'KeyU'),
      W('I', 'KeyI'), W('O', 'KeyO'), W('P', 'KeyP'), W('´', 'BracketLeft'),
      W('+', 'BracketRight'), W('Intro', 'Enter', 1.5),
    ],
  },
  {
    id: 'home',
    label: 'Home',
    keys: [
      W('Bloq Mayús', 'CapsLock', 1.75), W('A', 'KeyA'), W('S', 'KeyS'), W('D', 'KeyD'),
      W('F', 'KeyF'), W('G', 'KeyG'), W('H', 'KeyH'), W('J', 'KeyJ'),
      W('K', 'KeyK'), W('L', 'KeyL'), W('Ñ', 'Semicolon'), W('´', 'Quote'),
      W('Ç', 'Backslash'),
    ],
  },
  {
    id: 'bottom-alpha',
    label: 'Inferior',
    keys: [
      W('Shift', 'ShiftLeft', 1.5), W('<', 'IntlBackslash'), W('Z', 'KeyZ'), W('X', 'KeyX'),
      W('C', 'KeyC'), W('V', 'KeyV'), W('B', 'KeyB'), W('N', 'KeyN'),
      W('M', 'KeyM'), W(',', 'Comma'), W('.', 'Period'), W('-', 'Slash'),
      W('Shift', 'ShiftRight', 1.5),
    ],
  },
  {
    id: 'space',
    label: 'Espacio',
    keys: [
      W('Ctrl', 'ControlLeft', 1.25), W('Win', 'MetaLeft', 1.25), W('Alt', 'AltLeft', 1.25),
      W('Espacio', 'Space', 5),
      W('AltGr', 'AltRight', 1.25), W('Win', 'MetaRight', 1.25), W('Menú', 'ContextMenu', 1.25),
      W('Ctrl', 'ControlRight', 1.25),
    ],
  },
  {
    id: 'nav',
    label: 'Navegación',
    keys: [
      W('Ins', 'Insert'), W('Inicio', 'Home'), W('RePág', 'PageUp'),
      W('Supr', 'Delete'), W('Fin', 'End'), W('AvPág', 'PageDown'),
    ],
  },
  {
    id: 'arrows',
    label: 'Flechas',
    keys: [
      W('↑', 'ArrowUp'), W('←', 'ArrowLeft'), W('↓', 'ArrowDown'), W('→', 'ArrowRight'),
    ],
  },
  {
    id: 'numpad',
    label: 'NumPad',
    keys: [
      W('BloqN', 'NumLock'), W('/', 'NumpadDivide'), W('*', 'NumpadMultiply'), W('-', 'NumpadSubtract'),
      W('7', 'Numpad7'), W('8', 'Numpad8'), W('9', 'Numpad9'), W('+', 'NumpadAdd'),
      W('4', 'Numpad4'), W('5', 'Numpad5'), W('6', 'Numpad6'),
      W('1', 'Numpad1'), W('2', 'Numpad2'), W('3', 'Numpad3'), W('Intro', 'NumpadEnter'),
      W('0', 'Numpad0', 2), W('.', 'NumpadDecimal'),
    ],
  },
];

export const ALL_KEY_CODES: readonly string[] = KEY_LAYOUT.flatMap((r) => r.keys.map((k) => k.code));

export const TOTAL_KEYS: number = ALL_KEY_CODES.length;
