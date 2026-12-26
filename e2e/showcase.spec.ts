import { expect, test } from '@playwright/test';
import { stubApi } from './api-stub';

const API = 'http://localhost:5000';

test.describe('public pages', () => {
  test.beforeEach(async ({ page }) => {
    await stubApi(page);
  });

  test('leads from the home page to the features', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('link', { name: 'Features' }).click();

    await expect(page).toHaveURL(/\/features\/discover$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Discover' }),
    ).toBeVisible();
  });

  test('plays the demo from a like to an answer, without the API', async ({
    page,
  }) => {
    const calls: string[] = [];
    page.on('request', (request) => {
      if (request.url().startsWith(API)) {
        calls.push(request.url());
      }
    });
    await page.goto('/demo');

    await page.getByTitle('Like', { exact: true }).click();
    await page.getByLabel('Message', { exact: true }).fill('Hello');
    await page.getByTitle('Send').click();

    await expect(page.getByText('Nice to match with you')).toBeVisible();
    expect(calls).toEqual([]);
  });
});
