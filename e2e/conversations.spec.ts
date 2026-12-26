import { expect, test } from '@playwright/test';
import { candidate, stubApi } from './api-stub';

const API = 'http://localhost:5000';

/** Builds a conversation the messaging screen can display. */
function conversation(
  id: number,
  nickname: string,
  lastMessage: unknown = null,
) {
  return { user: candidate(id, nickname), lastMessage };
}

function message(id: number, sender: string, content: string | null) {
  return {
    id,
    content,
    date: new Date().toISOString(),
    sender,
    fkReceiver: 1,
  };
}

test.describe('conversations', () => {
  test.beforeEach(async ({ page }) => {
    await stubApi(page);
  });

  test('lists the conversations with a preview of the last message', async ({
    page,
  }) => {
    await page.route(`${API}/match/all`, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          conversation(2, 'Alice', message(1, 'Alice', 'see you tomorrow')),
          conversation(3, 'Chloé'),
        ]),
      }),
    );

    await page.goto('/match');

    await expect(page.getByText('Alice').first()).toBeVisible();
    await expect(page.getByText('see you tomorrow')).toBeVisible();
  });

  test('says so when there is no conversation yet', async ({ page }) => {
    await page.goto('/match');

    await expect(page.getByText('No match')).toBeVisible();
  });

  test('opens a conversation and sends a message', async ({ page }) => {
    await page.route(`${API}/match/all`, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          conversation(2, 'Alice', message(1, 'Alice', 'bonjour')),
        ]),
      }),
    );
    await page.route(`${API}/message/2`, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([message(1, 'Alice', 'bonjour')]),
      }),
    );
    await page.route(`${API}/message`, (route) =>
      route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify(message(2, 'Moi', 'à demain')),
      }),
    );

    await page.goto('/match');
    await page.getByTitle('View Messages').first().click();

    await expect(
      page.locator('app-message').getByText('bonjour'),
    ).toBeVisible();

    await page.getByLabel('Message', { exact: true }).fill('à demain');
    await page.getByTitle('Send').click();

    await expect(page.getByText('Message Sent').first()).toBeVisible();
    await expect(page.getByText('à demain').first()).toBeVisible();
  });

  test('goes back to the list of conversations', async ({ page }) => {
    // Both panes stand side by side on a wide screen: there is only somewhere to go back to on a
    // phone.
    await page.setViewportSize({ width: 390, height: 800 });
    await page.route(`${API}/match/all`, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([conversation(2, 'Alice')]),
      }),
    );

    await page.route(`${API}/message/2`, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: '[]',
      }),
    );

    await page.goto('/match');
    await page.getByTitle('View Messages').first().click();
    await expect(page.getByText('No message', { exact: true })).toBeVisible();

    await page.getByTitle('Back', { exact: true }).click();

    await expect(page.getByLabel('Search by nickname')).toBeVisible();
  });
});
