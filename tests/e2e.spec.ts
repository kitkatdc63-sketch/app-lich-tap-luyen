import { expect, test, type Page } from '@playwright/test';

async function clickNavTab(page: Page, label: string, isMobile: boolean) {
  if (isMobile) {
    await page.locator('nav.md\\:hidden').getByRole('button', { name: label }).click();
  } else {
    await page.locator('header nav').getByRole('button', { name: label }).click();
  }
}

test.describe('KTtrack E2E', () => {
  test('clean load, no console errors, no horizontal overflow', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page).toHaveTitle(/KTtrack/);
    await expect(page.getByRole('heading', { name: /KTtrack/i })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
  });

  test('multi-add duplicate exercise aggregates properly in Analytics', async ({
    page,
    viewport,
  }) => {
    const isMobile = (viewport?.width ?? 1280) < 768;
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    // Open exercise picker and add Lat Pulldown twice
    await page.getByRole('button', { name: 'Chọn bài tập hôm nay' }).first().click();
    const dialog = page.locator('dialog[open]');
    await expect(dialog).toBeVisible();

    await dialog.getByPlaceholder(/Tìm bài tập/i).fill('Lat Pulldown');
    const addBtn = dialog.getByRole('button', { name: /Thêm/i }).first();
    await addBtn.click();
    await addBtn.click();
    await dialog.getByRole('button', { name: 'Đóng danh sách bài tập' }).click();

    const cards = page.locator('section').filter({ hasText: 'Lat Pulldown' });
    await expect(cards).toHaveCount(2);

    // Fill set 1 of instance 1: 50kg x 10 and complete
    const card1 = cards.nth(0);
    await card1.getByPlaceholder('kg').first().fill('50');
    await card1.getByPlaceholder('reps').first().fill('10');
    await card1.getByRole('button', { name: 'Hoàn thành set' }).first().click();

    // Fill set 1 of instance 2: 55kg x 8 and complete
    const card2 = cards.nth(1);
    await card2.getByPlaceholder('kg').first().fill('55');
    await card2.getByPlaceholder('reps').first().fill('8');
    await card2.getByRole('button', { name: 'Hoàn thành set' }).first().click();

    // Save session
    await page.getByRole('button', { name: /Lưu buổi/i }).click();
    await expect(page.getByText(/Đã lưu buổi/i)).toBeVisible();

    // Verify in History
    await clickNavTab(page, 'Lịch sử', isMobile);
    await expect(page.getByText('Lat Pulldown').locator('visible=true').first()).toBeVisible();

    // Verify duplicate aggregation in Analytics
    await clickNavTab(page, 'Biểu đồ', isMobile);
    await page.locator('select').selectOption('Lat Pulldown');
    await expect(page.getByText('55 kg').first()).toBeVisible();
    await expect(page.getByText(/940/).first()).toBeVisible();
  });

  test('timestamp rest timer controls work cleanly', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: '60s', exact: true }).click();
    await expect(page.getByText(/01:00|00:59/)).toBeVisible();

    await page.getByRole('button', { name: '+15s' }).click();
    await expect(page.getByText(/01:1[3-5]/)).toBeVisible();

    await page.getByRole('button', { name: '-15s' }).click();
    await expect(page.getByText(/01:00|00:5[89]/)).toBeVisible();

    // Pause and resume timer
    await page.getByRole('button', { name: 'Tạm dừng' }).click();
    await expect(page.getByRole('button', { name: 'Tiếp tục' })).toBeVisible();
    await page.getByRole('button', { name: 'Tiếp tục' }).click();

    // Stop timer
    await page.getByRole('button', { name: 'Dừng đồng hồ' }).click();
    await expect(page.getByText('Nghỉ', { exact: true })).toBeVisible();
  });

  test('nutrition tab persists protein logs across reload', async ({
    page,
    viewport,
  }) => {
    const isMobile = (viewport?.width ?? 1280) < 768;
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    await clickNavTab(page, 'Protein', isMobile);
    await page.getByRole('button', { name: '+30g' }).click();
    await expect(page.getByText('30g', { exact: true })).toBeVisible();

    await page.reload();
    await clickNavTab(page, 'Protein', isMobile);
    await expect(page.getByText('30g', { exact: true })).toBeVisible();
  });

  test('settings modal opens and closes via Escape', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Cài đặt và đồng bộ' }).click();
    const dialog = page.locator('dialog[open]');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Cài đặt & Đồng bộ Cloud')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
  });

  test('technique panel shows MuscleWiki PT cues, mistakes, image, and link', async ({
    page,
  }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    await page.getByRole('button', { name: 'Chọn bài tập hôm nay' }).first().click();
    const dialog = page.locator('dialog[open]');
    await dialog.getByPlaceholder(/Tìm bài tập/i).fill('Romanian Deadlift');
    await dialog.getByRole('button', { name: /Thêm/i }).first().click();
    await dialog.getByRole('button', { name: 'Đóng danh sách bài tập' }).click();

    await page.getByRole('button', { name: /Kỹ thuật/i }).first().click();
    await expect(page.getByText('Các bước thực hiện')).toBeVisible();
    await expect(page.getByText(/Nhịp thở & Tempo:/i)).toBeVisible();
    await expect(page.getByText('Lỗi sai cần tránh')).toBeVisible();

    const wikiLink = page.getByRole('link', {
      name: /Xem video 2 góc độ trên MuscleWiki/i,
    });
    await expect(wikiLink).toBeVisible();
    await expect(wikiLink).toHaveAttribute(
      'href',
      /^https:\/\/musclewiki\.com\/en-us\//
    );

    const imgLoaded = await page
      .locator('section img')
      .first()
      .evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);
    expect(imgLoaded).toBe(true);
  });

  test('setup badges and 1-tap variant swap work cleanly', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    await page.getByRole('button', { name: 'Chọn bài tập hôm nay' }).first().click();
    const dialog = page.locator('dialog[open]');
    await dialog.getByPlaceholder(/Tìm bài tập/i).fill('Leg Press (tạ)');
    await dialog.getByRole('button', { name: /Thêm/i }).first().click();
    await dialog.getByRole('button', { name: 'Đóng danh sách bài tập' }).click();

    await expect(page.getByText('Chân thấp', { exact: true })).toBeVisible();
    await expect(page.getByText('Song song', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Leg Press (Selector Machine)' }).click();
    await expect(
      page.getByRole('heading', { name: 'Leg Press (Selector Machine)' })
    ).toBeVisible();
    await expect(page.getByText('Không khóa gối', { exact: true })).toBeVisible();
  });

  test('picker removes duplicate curl and info button expands details', async ({
    page,
  }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    await page.getByRole('button', { name: 'Chọn bài tập hôm nay' }).first().click();
    const dialog = page.locator('dialog[open]');
    await dialog.getByPlaceholder(/Tìm bài tập/i).fill('incline');

    await expect(dialog.getByText('Dumbbell Curl (incline)')).toBeVisible();
    await expect(
      dialog.getByText('Incline Dumbbell Curl (Dumbbell)')
    ).toHaveCount(0);

    await dialog
      .getByRole('button', { name: 'Xem thông tin Dumbbell Curl (incline)' })
      .click();
    await expect(dialog.getByText('Các bước thực hiện')).toBeVisible();
    await expect(dialog.getByText('Lỗi sai cần tránh')).toBeVisible();
    await expect(
      dialog.getByRole('link', { name: /Xem video 2 góc độ trên MuscleWiki/i })
    ).toHaveAttribute('href', /^https:\/\/musclewiki\.com\/en-us\//);
  });

  test('new exercises appear in picker with loaded guide images', async ({
    page,
  }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    await page.getByRole('button', { name: 'Chọn bài tập hôm nay' }).first().click();
    const dialog = page.locator('dialog[open]');

    for (const name of [
      'T-Bar Row Machine',
      'Overhead Press (Smith Machine)',
      'Rear Delt Fly',
      'Cable Crunch',
      'Chest Press (Selector Machine)',
      'Machine Hip Abduction',
    ]) {
      await dialog.getByPlaceholder(/Tìm bài tập/i).fill(name);
      await expect(dialog.getByText(name, { exact: true }).first()).toBeVisible();
      await expect
        .poll(async () =>
          dialog
            .locator('img')
            .first()
            .evaluate(
              (img: HTMLImageElement) => img.complete && img.naturalWidth > 0
            )
        )
        .toBe(true);
    }
  });

  test('switching tabs mid-edit preserves unsaved edits', async ({
    page,
    viewport,
  }) => {
    const isMobile = (viewport?.width ?? 1280) < 768;
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    // Create & save an initial session
    await page.getByRole('button', { name: 'Chọn bài tập hôm nay' }).first().click();
    const dialog = page.locator('dialog[open]');
    await dialog.getByPlaceholder(/Tìm bài tập/i).fill('Cable Crunch');
    await dialog.getByRole('button', { name: /Thêm/i }).first().click();
    await dialog.getByRole('button', { name: 'Đóng danh sách bài tập' }).click();

    await page.getByPlaceholder('kg').first().fill('20');
    await page.getByPlaceholder('reps').first().fill('15');
    await page.getByRole('button', { name: 'Hoàn thành set' }).first().click();
    await page.getByRole('button', { name: /Lưu buổi/i }).click();

    // Enter Edit Mode from History
    await clickNavTab(page, 'Lịch sử', isMobile);
    await page.getByRole('button', { name: 'Sửa' }).click();
    await expect(page.getByText('Đang sửa buổi tập')).toBeVisible();

    // Modify weight WITHOUT saving yet
    await page.getByPlaceholder('kg').first().fill('25');

    // Switch away to Protein tab and back to Workout tab
    await clickNavTab(page, 'Protein', isMobile);
    await clickNavTab(page, 'Tập luyện', isMobile);

    // Unsaved edit MUST still be there!
    await expect(page.getByText('Đang sửa buổi tập')).toBeVisible();
    await expect(page.getByPlaceholder('kg').first()).toHaveValue('25');
  });

  test('weekly radar counts working and drop sets, exercises, and saved unchecked reps', async ({
    page,
  }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    // Add Cable Crunch (default 3 working sets)
    await page.getByRole('button', { name: 'Chọn bài tập hôm nay' }).first().click();
    const dialog = page.locator('dialog[open]');
    await dialog.getByPlaceholder(/Tìm bài tập/i).fill('Cable Crunch');
    await dialog.getByRole('button', { name: /Thêm/i }).first().click();
    await dialog.getByRole('button', { name: 'Đóng danh sách bài tập' }).click();

    // Set 1: warmup completed -> MUST NOT count
    const typeBtns = page.getByTitle(/Chạm để đổi loại Set/);
    await typeBtns.nth(0).click();
    await page.getByPlaceholder('kg').nth(0).fill('10');
    await page.getByPlaceholder('reps').nth(0).fill('15');
    await page.getByRole('button', { name: 'Hoàn thành set' }).nth(0).click();

    // Set 2: working completed -> counts
    await page.getByPlaceholder('kg').nth(1).fill('20');
    await page.getByPlaceholder('reps').nth(1).fill('12');
    await page.getByRole('button', { name: 'Hoàn thành set' }).nth(1).click();

    // Set 3: drop completed -> counts
    await typeBtns.nth(2).click();
    await typeBtns.nth(2).click();
    await page.getByPlaceholder('kg').nth(2).fill('15');
    await page.getByPlaceholder('reps').nth(2).fill('10');
    await page.getByRole('button', { name: 'Hoàn thành set' }).nth(2).click();

    // Live draft check: 1 buổi • 1 bài • 2 sets (excludes warmup, includes working + drop)
    await expect(page.getByText('1 buổi • 1 bài • 2 sets')).toBeVisible();

    // Add Set 4 with reps filled WITHOUT ticking checkmark, then save session
    await page.getByRole('button', { name: /Thêm Set chính/i }).first().click();
    await page.getByPlaceholder('kg').nth(3).fill('12');
    await page.getByPlaceholder('reps').nth(3).fill('12');
    await page.getByRole('button', { name: /Lưu buổi/i }).click();

    // Saved session check: unchecked working set with reps > 0 MUST now count (3 sets total)
    await expect(page.getByText('1 buổi • 1 bài • 3 sets')).toBeVisible();
  });
});
