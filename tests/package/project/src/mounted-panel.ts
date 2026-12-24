import './main';
import { readJson } from 'swarupa';
import { cleanup, json, mount } from 'swarupa-testing';

declare global {
  interface Window {
    results: unknown[];
  }
}

const panel = mount<HTMLElement>(
  `<info-panel>${json('size', { height: 120 })}<button>Details</button><output></output><p class="panel">The panel</p></info-panel>`,
);
const button = panel.querySelector('button');
const isOpen = () => button?.getAttribute('aria-expanded');

window.results = [panel.isConnected, isOpen(), readJson(panel, 'size')];
button?.click();
window.results.push(isOpen());
cleanup();
button?.click();
window.results.push(panel.isConnected, isOpen());
