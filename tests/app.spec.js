import { test, expect } from '@playwright/test';
import { montar, SRV } from './servidor-falso.js';

// Las pruebas nunca usan el config.js local de quien las ejecuta
test.beforeEach(async ({ page }) => { await page.route('**/config.js', (r) => r.fulfill({ status: 404 })); });

async function entrar(page, pw = 'buena') {
  await page.goto('/');
  await page.locator('#srv').fill(SRV);
  await page.locator('#usr').fill('ana');
  await page.locator('#pwd').fill(pw);
  await page.locator('#bEntrar').click();
}

for (const jellyfin of [false, true]) {
  const nombre = jellyfin ? 'Jellyfin' : 'Emby';

  test.describe(nombre, () => {
    test.beforeEach(async ({ page }) => { await montar(page, { jellyfin }); });

    test('entra y muestra la portada', async ({ page }) => {
      const errores = [];
      page.on('pageerror', (e) => errores.push(e.message));
      await entrar(page);
      await expect(page.locator('#app')).toBeVisible();
      await expect(page.getByText('La Tormenta').first()).toBeAttached();
      expect(errores).toEqual([]);
    });

    test('avisa si la contraseña es incorrecta', async ({ page }) => {
      await entrar(page, 'mala');
      await expect(page.locator('#err')).toHaveText(/incorrectos/);
      await expect(page.locator('#app')).toBeHidden();
    });

    test('recuerda la sesión al recargar', async ({ page }) => {
      await entrar(page);
      await expect(page.locator('#app')).toBeVisible();
      await page.reload();
      await expect(page.locator('#app')).toBeVisible();
      await expect(page.locator('#acceso')).toBeHidden();
    });
  });
}

test('sin config.js la entrada pide la dirección del servidor', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#srvs')).toBeHidden();
  await expect(page.locator('#srv')).toBeVisible();
});
