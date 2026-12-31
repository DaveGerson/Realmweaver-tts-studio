import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { pcmToWav } from '../server/wavHelper.ts';

const silentWav = pcmToWav(Buffer.alloc(48_000));

test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL) return route.abort();
    if (url.pathname === '/api/health') return route.fulfill({ json: { hasApiKey: true } });
    if (url.pathname === '/api/synthesize-speech') {
      return route.fulfill({ json: { success: true, audioBase64: silentWav.toString('base64') } });
    }
    if (url.pathname.startsWith('/api/')) return route.abort();
    return route.continue();
  });
  await page.goto('/');
});

async function editDraft(page: Page, draft: string) {
  await page.getByRole('button', { name: 'Raw Editor' }).click();
  const editor = page.getByLabel('Performance transcript');
  await editor.fill(draft);
  return editor;
}

test('help contains focus and cancelling replacement preserves the exact draft', async ({ page }) => {
  const draft = '  Two knocks.\n<whisper> Is anyone there?  ';
  const editor = await editDraft(page, draft);
  const help = page.getByRole('button', { name: /Tag Syntax Guide/ });
  await help.click();
  const dialog = page.getByRole('dialog', { name: /Syntax/ });
  const close = dialog.getByRole('button', { name: 'Close guide' });
  await expect(close).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByText('Got it')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(help).toBeFocused();
  await expect(editor).toHaveValue(draft);

  const preset = page.getByRole('button', { name: /Eclipse Prophecy/ });
  await preset.click();
  await page.getByRole('button', { name: 'Keep editing' }).click();
  await expect(editor).toHaveValue(draft);
  await expect(preset).toBeFocused();
  await preset.click();
  await page.getByRole('button', { name: 'Replace draft' }).click();
  await expect(editor).not.toHaveValue(draft);
});

test('the note resolves the WAV in an empty folder and stays tied to the recorded scene', async ({ page }, info) => {
  await editDraft(page, 'Watch the door.');
  await page.getByRole('button', { name: /Synthesize Dramatic/ }).click();
  const wave = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download .WAV' }).click();
  const audio = await wave;
  await audio.saveAs(info.outputPath('vault', audio.suggestedFilename()));
  const downloadNote = async () => {
    await page.getByRole('button', { name: 'Export to Obsidian' }).click();
    const modal = page.getByRole('dialog');
    await expect(modal.getByRole('link')).toHaveAttribute('download', audio.suggestedFilename());
    const pending = page.waitForEvent('download');
    await modal.getByRole('button', { name: 'Download .md Note' }).click();
    const note = await pending;
    await note.saveAs(info.outputPath('vault', note.suggestedFilename()));
    await page.keyboard.press('Escape');
    return readFile(await note.path(), 'utf8');
  };
  const before = await downloadNote();
  const target = before.match(/!\[\[(.+\.wav)\]\]/)?.[1];
  expect(target).toBe(audio.suggestedFilename());
  expect(await readFile(info.outputPath('vault', target!))).toEqual(silentWav);
  expect(before).toContain('DM Encounter Notes');
  await page.getByRole('button', { name: /Eclipse Prophecy/ }).click();
  await page.getByRole('button', { name: 'Replace draft' }).click();
  expect(await downloadNote()).toBe(before);
});

test('all narrators, tuning controls and synthesis work by keyboard', async ({ page }) => {
  const radios = page.getByRole('radiogroup', { name: 'Narrator' }).getByRole('radio');
  await expect(radios).toHaveCount(5);
  await page.getByRole('button', { name: /Ask AI/ }).focus();
  await page.keyboard.press('Tab');
  for (const radio of await radios.all()) {
    await expect(radio).toBeFocused();
    await expect(radio).toBeChecked();
    expect(await radio.evaluate(el => getComputedStyle(el.parentElement!).outlineStyle)).toBe('solid');
    await page.keyboard.press('ArrowRight');
  }
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Speaker Name')).toBeFocused();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('Dusk');
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Underlying Google Prebuilt Voice')).toBeFocused();
  await page.keyboard.press('End');
  await page.keyboard.press('Tab');
  await expect(page.getByLabel(/Style Prompt/)).toBeFocused();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('Quiet and deliberate.');
  await expect(page.getByRole('status').filter({ hasText: 'Active Speaker' })).toContainText('Dusk');
  const speech = page.waitForRequest('**/api/synthesize-speech');
  await page.getByRole('button', { name: /Synthesize Dramatic/ }).press('Enter');
  expect((await speech).postDataJSON()).toMatchObject({
    speakerName: 'Dusk', voiceName: 'Zephyr', style: 'Quiet and deliberate.',
  });
  await expect(page.getByRole('button', { name: 'Download .WAV' })).toBeVisible();
});

test('missing access and an interrupted request recover in place without discarding edits', async ({ page }) => {
  await page.route('**/api/health', route => route.fulfill({ json: { hasApiKey: false } }));
  await page.reload();
  const generate = page.getByRole('button', { name: 'Generate Dramatic Script' });
  await expect(page.getByText('No API key')).toBeVisible();
  await expect(generate).toBeDisabled();
  await expect(page.getByRole('button', { name: /Synthesize Dramatic/ })).toBeDisabled();
  const draft = 'Watch the stars.';
  const editor = await editDraft(page, draft);
  await page.unroute('**/api/health');
  await page.getByRole('button', { name: 'Check again' }).first().click();
  await expect(generate).toBeEnabled();

  let attempts = 0;
  await page.route('**/api/generate-dramatic-script', route => {
    attempts++;
    if (attempts === 1) return route.fulfill({ status: 500, json: { error: 'Try a shorter script.' } });
    if (attempts === 2) return route.abort();
    return route.fulfill({ json: {
      success: true, transcript: 'Try again at dawn.', speaker: { name: 'Sol', voiceName: 'Kore' },
    } });
  });
  await page.clock.install();
  await generate.click();
  const error = page.getByRole('alert');
  await expect(error).toContainText('Try a shorter script.');
  await page.clock.fastForward(10_001);
  await expect(error).toBeInViewport();
  await expect(editor).toHaveValue(draft);
  await error.getByText('Retry').click();
  await expect(error).toContainText('interrupted');
  await expect(editor).toHaveValue(draft);
  await error.getByText('Retry').click();
  await expect(editor).toHaveValue('Try again at dawn.');
  await expect(error).toHaveCount(0);
  expect(attempts).toBe(3);
});

test('only pinned sources and the new preset survive a scene switch', async ({ page }) => {
  const sources = page.getByRole('region', { name: 'Included sources' });
  await page.getByRole('button', { name: /Eclipse Prophecy/ }).click();
  await expect(sources.getByRole('listitem')).toHaveCount(1);
  await expect(sources).toContainText('Grimoire');
  await sources.getByRole('button', { name: /Pin Archmage/ }).click();
  await page.getByRole('button', { name: /Cursed Offer/ }).click();
  await expect(sources.getByRole('listitem')).toHaveCount(2);
  await expect(sources).toContainText('Pinned');
  await expect(sources).toContainText('Preset');
  await sources.getByRole('button', { name: /Exclude Archmage/ }).click();
  const expected = await sources.getByRole('listitem').locator('span:first-child').allTextContents();
  expect(expected).toEqual(['The_Whispering_Bog_Lore.md']);
  const request = page.waitForRequest('**/api/generate-dramatic-script');
  await page.getByRole('button', { name: 'Generate Dramatic Script' }).click();
  expect((await request).postDataJSON().contextDocs.map((doc: {name: string}) => doc.name)).toEqual(expected);
});

for (const [width, height] of [[320, 640], [390, 844]]) {
  test(`header fits at ${width}px and actions are reachable`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const header = page.getByRole('banner');
    await expect(header.getByText('AI configured')).toBeVisible();
    await header.getByRole('button', { name: 'Tag Syntax Guide' }).click();
    await page.keyboard.press('Escape');
    const menu = header.getByText('Menu');
    await menu.press('Enter');
    const demo = header.getByRole('button', { name: 'Load Boblin Demo' });
    await expect(demo).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Tab');
    await expect(demo).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(demo).toBeHidden();
    await expect(menu).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.getByRole('button', { name: /Synthesize Dramatic/ }).click();
    await expect(page.getByRole('button', { name: 'Download .WAV' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test('document selection has a visible text cue and passes automated contrast checks', async ({ page }) => {
  const excluded = page.getByRole('button', { name: /Excluded.*Archmage/ });
  await expect(excluded).toHaveAttribute('aria-pressed', 'false');
  const checkContrast = async () => {
    const result = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
    expect(result.violations.flatMap(v => v.nodes.map(n => n.target))).toEqual([]);
  };
  await checkContrast();
  await excluded.click();
  await expect(page.getByRole('button', { name: /Active in Prompt.*Archmage/ })).toHaveAttribute('aria-pressed', 'true');
  await checkContrast();
});
