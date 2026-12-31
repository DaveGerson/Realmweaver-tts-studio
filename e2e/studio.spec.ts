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
