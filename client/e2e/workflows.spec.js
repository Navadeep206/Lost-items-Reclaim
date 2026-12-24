import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

async function registerAccount(page, name, email) {
  if (!(await page.getByLabel('Campus email').count())) {
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  }
  await page.getByRole('button', { name: 'Create an account', exact: true }).click();
  await page.getByLabel('Your name').fill(name);
  await page.getByLabel('Campus email').fill(email);
  await page.getByLabel('Password').fill('campus-test-password-123');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Join the board.' })).toBeHidden();
}

async function createPost(page, { title, type = 'found', category = 'Keys' }) {
  await page.getByRole('button', { name: 'Create a post', exact: true }).first().click();
  if (type === 'found') {
    await page.getByRole('button', { name: 'I found something' }).click();
  }
  await page.getByLabel('Short title').fill(title);
  await page.getByLabel('Category').selectOption(category);
  await page.getByLabel('Date').fill(new Date().toISOString().slice(0, 10));
  await page.getByLabel('Where on campus?').fill('North library, ground floor');
  await page
    .getByLabel('Public description')
    .fill('A useful item found near the library entrance.');
  await page.getByLabel(/Private verification detail/).fill('A tiny silver star on the back.');
  await page.getByRole('button', { name: 'Publish post' }).click();
  await expect(page.getByRole('article').filter({ hasText: title })).toBeVisible();
}

test('sign up and sign in, create and edit a post, filter it, then close it', async ({ page }) => {
  await page.goto('/');
  await registerAccount(page, 'Casey Demo', 'casey.demo@example.test');
  await createPost(page, { title: 'Campus demo sketchbook', category: 'Books' });

  const card = page.getByRole('article').filter({ hasText: 'Campus demo sketchbook' });
  const screenshot = fileURLToPath(new URL('../public/demo/campus-board.png', import.meta.url));
  await mkdir(new URL('../public/demo/', import.meta.url), { recursive: true });
  await page.screenshot({ path: screenshot, fullPage: true });

  await page.getByLabel('Search lost and found posts').fill('Campus demo sketchbook');
  await page.getByLabel('Filter by lost or found').selectOption('found');
  await page.getByLabel('Filter by category').selectOption('Books');
  await expect(card).toBeVisible();

  await page.getByRole('button', { name: 'My posts', exact: true }).click();
  await card.getByRole('button', { name: 'Edit post' }).click();
  await page.getByLabel('Short title').fill('Campus demo sketchbook updated');
  await page.getByRole('button', { name: 'Save changes' }).click();
  const updatedCard = page
    .getByRole('article')
    .filter({ hasText: 'Campus demo sketchbook updated' });
  await expect(updatedCard).toBeVisible();

  await updatedCard.getByRole('button', { name: 'Close post' }).click();
  await expect(updatedCard).toContainText('Closed');

  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByLabel('Campus email').fill('casey.demo@example.test');
  await page.getByLabel('Password').fill('campus-test-password-123');
  await page.getByRole('button', { name: 'Sign in', exact: true }).last().click();
  await expect(page.getByRole('button', { name: 'Sign out', exact: true })).toBeVisible();
});

test('guest response, duplicate claim, unauthorized edit, invalid status, and approval', async ({
  browser,
}) => {
  const ownerContext = await browser.newContext();
  const ownerPage = await ownerContext.newPage();
  await ownerPage.goto('/');
  await registerAccount(ownerPage, 'Avery Owner', 'avery.owner@example.test');
  await createPost(ownerPage, { title: 'Found blue travel mug', category: 'Other' });

  const itemCard = ownerPage.getByRole('article').filter({ hasText: 'Found blue travel mug' });
  const itemId = await ownerPage.evaluate(async () => {
    const { items } = await (await fetch('/api/items')).json();
    return items.find((item) => item.title === 'Found blue travel mug').id;
  });

  const guestContext = await browser.newContext();
  const claimantPage = await guestContext.newPage();
  await claimantPage.goto('/');
  const guestCard = claimantPage.getByRole('article').filter({ hasText: 'Found blue travel mug' });
  await expect(guestCard.getByRole('button', { name: /Sign in to respond/ })).toBeVisible();
  const guestStatus = await claimantPage.evaluate(async (id) => {
    const response = await fetch(`/api/items/${id}/claims`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ responseDetails: 'I can identify the travel mug.' }),
    });
    return response.status;
  }, itemId);
  expect(guestStatus).toBe(401);

  await guestCard.getByRole('button', { name: /Sign in to respond/ }).click();
  await registerAccount(claimantPage, 'Riley Claimant', 'riley.claimant@example.test');
  const claimantCard = claimantPage
    .getByRole('article')
    .filter({ hasText: 'Found blue travel mug' });
  await claimantCard.getByRole('button', { name: /^Respond/ }).click();
  await claimantPage
    .getByLabel('Your response')
    .fill('I can identify the travel mug by its star sticker.');
  await claimantPage.getByRole('button', { name: 'Send private response' }).click();
  await expect(claimantPage.getByText('Your private response was sent.')).toBeVisible();

  const claimId = await ownerPage.evaluate(async () => {
    const { claims } = await (await fetch('/api/claims/received')).json();
    return claims[0]._id;
  });
  const forbiddenEdit = await claimantPage.evaluate(async (id) => {
    const response = await fetch(`/api/items/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Changed by someone else' }),
    });
    return response.status;
  }, itemId);
  expect(forbiddenEdit).toBe(404);

  const invalidStatus = await ownerPage.evaluate(async (id) => {
    const response = await fetch(`/api/claims/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'pending' }),
    });
    return response.status;
  }, claimId);
  expect(invalidStatus).toBe(400);

  await claimantCard.getByRole('button', { name: /^Respond/ }).click();
  await claimantPage
    .getByLabel('Your response')
    .fill('I can identify the travel mug by its star sticker.');
  await claimantPage.getByRole('button', { name: 'Send private response' }).click();
  await expect(claimantPage.locator('.form-error')).toHaveText(
    'You already responded to this post.',
  );

  await ownerPage.getByRole('button', { name: 'Claim review', exact: true }).click();
  await expect(
    ownerPage.getByText('I can identify the travel mug by its star sticker.'),
  ).toBeVisible();
  await ownerPage.getByRole('button', { name: 'Approve & mark returned' }).click();
  await expect(
    ownerPage.getByText('Response approved. The post is marked returned.'),
  ).toBeVisible();
  await ownerPage.getByRole('button', { name: 'My posts', exact: true }).click();
  await expect(itemCard).toContainText('Returned');

  await guestContext.close();
  await ownerContext.close();
});
