import { expect, test } from '@playwright/test';
import { connectedUser, stubApi } from './api-stub';

const API = 'http://localhost:5000';

test.describe('profile', () => {
  test.beforeEach(async ({ page }) => {
    await stubApi(page);
  });

  test('opens on the account of the connected user', async ({ page }) => {
    await page.goto('/profile');

    const mainInfos = page.locator('app-main-infos');

    await expect(mainInfos.getByLabel('Nickname')).toHaveValue('Moi');
    await expect(mainInfos.getByLabel('Job')).toHaveValue('Architecte');
  });

  test('saves the identity of the account', async ({ page }) => {
    let submitted: { nickname?: string } | undefined;
    await page.route(`${API}/user`, (route) => {
      if (route.request().method() === 'PUT') {
        submitted = route.request().postDataJSON();
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(connectedUser()),
      });
    });

    await page.goto('/profile');
    const mainInfos = page.locator('app-main-infos');
    await mainInfos.getByLabel('Nickname').fill('Alicia');
    await mainInfos.getByTitle('Update', { exact: true }).click();

    await expect(page.getByText('Main Infos Updated').first()).toBeVisible();
    expect(submitted?.nickname).toBe('Alicia');
  });

  test('restores the saved identity when the edition is cancelled', async ({
    page,
  }) => {
    await page.goto('/profile');

    const mainInfos = page.locator('app-main-infos');
    await mainInfos.getByLabel('Nickname').fill('Alicia');
    await mainInfos.getByTitle('Cancel', { exact: true }).click();

    await expect(mainInfos.getByLabel('Nickname')).toHaveValue('Moi');
  });

  test('never closes the account without asking first', async ({ page }) => {
    let deleted = false;
    await page.route(`${API}/user`, (route) => {
      if (route.request().method() === 'DELETE') {
        deleted = true;
        return route.fulfill({ status: 200, body: '' });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(connectedUser()),
      });
    });

    await page.goto('/profile');
    await page.locator('app-delete-account').getByRole('button').click();

    await expect(
      page.getByText(/Are you sure you want to delete your account/),
    ).toBeVisible();
    await page.getByTitle('No', { exact: true }).click();

    expect(deleted).toBe(false);
  });

  test('saves a way of life in one tap', async ({ page }) => {
    await page.goto('/profile');

    await page.getByRole('button', { name: 'Never smokes' }).click();

    await expect(page.getByText('Preferences Updated').first()).toBeVisible();
  });

  test('uploads a picture as a file', async ({ page }) => {
    let contentType: string | undefined;
    await page.route(`${API}/picture`, (route) => {
      contentType = route.request().headers()['content-type'];
      return route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ id: 1, isMainPicture: true }),
      });
    });
    await page.goto('/profile');

    await page.getByLabel('Choose pictures').setInputFiles({
      name: 'photo.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
        'base64',
      ),
    });

    await expect(page.getByText('Picture Added').first()).toBeVisible();
    expect(contentType).toContain('multipart/form-data');
  });
});
