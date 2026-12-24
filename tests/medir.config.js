import base from '../playwright.config.js';
export default { ...base, testDir: '.', testMatch: 'rendimiento.medir.js', projects: [{ name: 'escritorio', use: { viewport: { width: 1280, height: 720 } } }] };
