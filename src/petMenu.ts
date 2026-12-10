import './petMenu.css';
import type { Character } from './bearScene';
import { tauri, type PetPreferences } from './desktopApi';
import { broadcastCustomAction } from './customization';

interface PetMenuState {
  paused: boolean;
  character: Character;
}

const items = [...document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')];
const pause = document.querySelector<HTMLButtonElement>('#pause')!;
const summonCameo = document.querySelector<HTMLButtonElement>('#summon-cameo');
const summonMassage = document.querySelector<HTMLButtonElement>('#summon-massage');

function applyCharacter(character: Character) {
  document.documentElement.dataset.character = character;
  if (summonCameo) {
    summonCameo.textContent = character === '一二' ? '喊布布来探班' : '喊一二来探班';
  }
  if (summonMassage) {
    summonMassage.textContent = character === '一二' ? '喊布布来捶腿' : '喊一二来捶背';
  }
}

async function refresh() {
  if (!tauri) return;
  const { paused, character } = await tauri.core.invoke<PetMenuState>('pet_menu_state');
  applyCharacter(character);
  pause.textContent = paused ? '恢复键鼠响应' : '暂停键鼠响应';
  pause.dataset.action = paused ? 'resume' : 'pause';
}

function opened() {
  items[0].focus({ preventScroll: true });
  void refresh().catch(console.error);
}

function dismiss(action?: string) {
  void tauri?.core.invoke('close_pet_menu', { action: action ?? null }).catch(console.error);
}

for (const item of items) {
  item.addEventListener('click', () => {
    if (item.dataset.action === 'summonCameo') {
      broadcastCustomAction('summonCameo');
      dismiss();
      return;
    }
    if (item.dataset.action === 'summonMassage') {
      broadcastCustomAction('summonMassage');
      dismiss();
      return;
    }
    dismiss(item.dataset.action);
  });
}
document.addEventListener('keydown', event => {
  const current = items.indexOf(document.activeElement as HTMLButtonElement);
  let next: number;
  switch (event.key) {
    case 'Escape':
    case 'Tab':
      event.preventDefault();
      dismiss();
      return;
    case 'Home': next = 0; break;
    case 'End': next = items.length - 1; break;
    case 'ArrowDown': next = (current + 1) % items.length; break;
    case 'ArrowUp': next = (current - 1 + items.length) % items.length; break;
    default: return;
  }
  event.preventDefault();
  items[next].focus();
});
document.addEventListener('contextmenu', event => event.preventDefault());
void tauri?.window.getCurrentWindow().listen<PetPreferences>('pet-preferences', ({ payload }) => {
  applyCharacter(payload.character);
}).catch(console.error);
window.addEventListener('focus', opened);
if (document.hasFocus()) opened();
else void refresh().catch(console.error);
