import { expect, test } from '@playwright/test'

test('a fan reads the scores and asks about a game', async ({ page }) => {
  await page.goto('/')
  await expect(
    page.getByRole('heading', { level: 1, name: /Hawks hold off Bulls/ }),
  ).toBeVisible()

  await page.getByRole('link', { name: 'Mon 28' }).click()
  await expect(page).toHaveURL(/date=2026-12-28/)
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Suns beat Warriors by 3',
    }),
  ).toBeVisible()

  await page
    .getByRole('button', { name: 'Ask about Cavaliers at Celtics' })
    .click()
  await expect(page).toHaveURL(/\/agent/)
  const answers = page.getByRole('log')
  await expect(
    answers.getByRole('heading', { name: 'Celtics beat Cavaliers by 14' }),
  ).toBeVisible()

  await answers.getByRole('button', { name: 'Open game' }).click()
  await expect(page).toHaveURL(/game=2026-12-28-cle-bos/)
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Celtics beat Cavaliers by 14',
    }),
  ).toBeVisible()

  await page.getByRole('link', { name: 'Agent', exact: true }).click()
  await expect(
    answers.getByRole('heading', { name: 'Celtics beat Cavaliers by 14' }),
  ).toBeVisible()
})

test('a fan picks a day with games from the calendar', async ({ page }) => {
  await page.goto('/')
  const trigger = page.getByRole('button', { name: /^Pick a day/ })
  await trigger.click()
  const calendar = page.getByRole('dialog', { name: 'Days with games' })
  await expect(
    calendar.getByRole('button', { name: /December 26th/ }),
  ).toBeDisabled()
  await calendar.getByRole('button', { name: /December 27th/ }).click()
  await expect(page).toHaveURL(/date=2026-12-27/)
  await expect(calendar).toBeHidden()
  await expect(trigger).toHaveText('Dec 27')
  await expect(trigger).toBeFocused()
})

test('tabs inside an answer switch without asking the agent again', async ({
  page,
}) => {
  await page.goto('/agent')
  await page
    .getByRole('button', { name: 'Who leads the league in assists?' })
    .click()
  const answers = page.getByRole('log')
  await expect(
    answers.getByRole('heading', { name: /Nikola Jokić leads with 8.9/ }),
  ).toBeVisible()
  await expect(answers.getByText('Switch tabs to see')).toBeVisible()

  let runs = 0
  page.on('request', (request) => {
    if (request.url().includes('/api/copilotkit')) runs += 1
  })
  await answers.getByRole('tab', { name: 'Blocks' }).click()
  await expect(
    answers.getByRole('heading', { name: /Victor Wembanyama leads with 3.7/ }),
  ).toBeVisible()
  expect(runs).toBe(0)
})

test('a typed question gets a comparison, and suggests the next one', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByLabel('Your question').fill('Compare Flagg and Dončić')
  await page.getByLabel('Your question').press('Enter')
  const answers = page.getByRole('log')
  await expect(
    answers.getByRole('heading', { name: 'Flagg leads in 4 of 6 categories' }),
  ).toBeVisible()

  await answers.getByRole('button', { name: 'How this was built' }).click()
  await expect(answers.getByText('Chose a side-by-side')).toBeVisible()

  await answers.getByRole('button', { name: 'How is Flagg playing?' }).click()
  await expect(
    answers.getByRole('heading', { name: /Flagg scored 39 on Tuesday/ }),
  ).toBeVisible()
})

test('a quick question draws two teams as a polygon', async ({ page }) => {
  await page.goto('/')
  await page
    .getByRole('button', { name: /^Compare the .+ and the / })
    .or(page.getByRole('link', { name: /^Compare the .+ and the / }))
    .first()
    .click()
  const answers = page.getByRole('log')
  await expect(
    answers.getByRole('table', { name: /season averages/ }),
  ).toBeAttached()
  await expect(answers.locator('svg polygon')).toHaveCount(4)
})

test('clearing the conversation makes the agent forget it', async ({
  page,
}) => {
  const runs: { threadId: string; messages: unknown[] }[] = []
  page.on('request', (request) => {
    const body = request.postData()
    if (body?.includes('"threadId"') && body.includes('"messages"')) {
      const { threadId, messages, body: inner } = JSON.parse(body)
      runs.push(inner ?? { threadId, messages })
    }
  })
  await page.goto('/agent')
  const answers = page.getByRole('log')
  const clear = page.getByRole('button', { name: 'Clear conversation' })
  const question = page.getByLabel('Your question')
  await expect(question).toBeVisible()
  await expect(clear).toBeHidden()

  await question.fill('Who leads the East?')
  await question.press('Enter')
  await expect(answers.getByText('Ask about any team')).toBeVisible()
  await clear.click()
  await expect(answers.getByRole('article')).toHaveCount(0)
  await expect(clear).toBeHidden()
  await expect(question).toBeFocused()

  await question.fill('Which games were closest?')
  await question.press('Enter')
  await expect(answers.getByText('Open a game to see it')).toBeVisible()
  await expect(answers.getByRole('article')).toHaveCount(1)

  const [before, after] = [runs[0], runs.at(-1)]
  expect(after?.messages).toHaveLength(1)
  expect(after?.threadId).not.toBe(before.threadId)
})

test('says so when it does not know', async ({ page }) => {
  await page.goto('/agent')
  await page.getByLabel('Your question').fill('Will it rain tomorrow?')
  await page.getByRole('button', { name: 'Ask', exact: true }).click()
  await expect(page.getByText('I can’t answer that')).toBeVisible()
})

test('an answer comes into view on a phone, and fits it', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/agent')
  const answers = page.getByRole('log')

  await page
    .getByRole('button', { name: 'Who leads the league in assists?' })
    .click()
  await expect(answers.getByText('8.9', { exact: true })).toBeInViewport({
    ratio: 1,
  })
  const overflow = await answers
    .locator('.a2ui-surface')
    .evaluate((surface) => surface.scrollWidth - surface.clientWidth)
  expect(overflow).toBe(0)
})

test('a long next question wraps on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/agent')
  await page
    .getByLabel('Your question')
    .fill('Compare the Suns and the Warriors')
  await page.getByLabel('Your question').press('Enter')
  const answers = page.getByRole('log')
  const next = answers.getByRole('button', { name: /^What happened when/ })
  await next.scrollIntoViewIfNeeded()
  await expect(next).toBeInViewport({ ratio: 1 })
  const overflow = await next
    .locator('..')
    .evaluate((row) => row.scrollWidth - row.clientWidth)
  expect(overflow).toBe(0)
})

test('a link to scores that are gone says so, and shows the latest day', async ({
  page,
}) => {
  await page.goto('/?date=2026-11-02&game=2026-11-02-chi-atl')
  await expect(page.getByRole('status')).toContainText(
    'Showing Tuesday, Dec 29 instead',
  )
  await expect(
    page.getByRole('heading', { level: 1, name: /Hawks hold off Bulls/ }),
  ).toBeVisible()
})

test('every screen says how old the league is', async ({ page }) => {
  await page.goto('/')
  const age = page.getByRole('banner').getByText('Saved copy from Dec 30, 2026')
  await expect(age).toBeVisible()
  await page.getByRole('link', { name: 'Agent', exact: true }).click()
  await expect(age).toBeVisible()
})

test('a fan asks from an address without HTTPS', async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(Crypto.prototype, 'randomUUID')
  })
  await page.goto('/agent')
  const question = page.getByRole('button', {
    name: 'Who leads the league in assists?',
  })
  const answer = page
    .getByRole('log')
    .getByRole('heading', { name: /Nikola Jokić leads with 8.9/ })
  await question.click()
  await expect(answer).toBeVisible()

  await page.getByRole('button', { name: /^Clear/ }).click()
  await expect(answer).toBeHidden()
  await question.click()
  await expect(answer).toBeVisible()
})
