import { expect, test } from '../test';

import { ScreenshotTestComponent } from './components/ScreenshotTestComponent';

test.describe('Expect Screenshot Fixture Integration Tests', () => {
    test('should take screenshot of component', async ({ mount, expectScreenshot }) => {
        await mount(<ScreenshotTestComponent />);

        // Take screenshot using the expectScreenshot fixture
        await expectScreenshot();
    });

    test('should run onAfterScreenshot for each theme before restoring styles', async ({
        mount,
        page,
        expectScreenshot,
        getGlobalSettings,
        setGlobalSettings,
    }) => {
        await mount(<ScreenshotTestComponent />);

        const heading = page.getByRole('heading');
        const paragraph = page.locator('p');
        const style = 'h1 { text-transform: uppercase; }';
        const themes: string[] = [];
        const { onAfterScreenshot } = getGlobalSettings('matchScreenshot');

        setGlobalSettings({
            matchScreenshot: {
                onAfterScreenshot: async (currentPage, options) => {
                    expect(currentPage).toBe(page);
                    expect(options.style).toBe(style);
                    await expect(paragraph).toBeHidden();
                    await expect(heading).toHaveCSS('text-transform', 'uppercase');
                    themes.push(await heading.innerText());
                    // The snapshot would show "Done" if the hook ran before capture.
                    await heading.evaluate((element) => element.replaceChildren('Done'));
                },
            },
        });

        try {
            await expectScreenshot({
                name: 'heading',
                locator: heading,
                pause: 0,
                themes: ['light', 'dark'],
                hideBySelector: ['p'],
                options: { style },
                onBeforeScreenshot: async () => {
                    await heading.evaluate((element) => {
                        const dark = matchMedia('(prefers-color-scheme: dark)').matches;
                        element.replaceChildren(dark ? 'Dark' : 'Light');
                    });
                },
            });
        } finally {
            setGlobalSettings({ matchScreenshot: { onAfterScreenshot } });
        }

        expect(themes).toEqual(['LIGHT', 'DARK']);
        await expect(paragraph).toBeVisible();
        await expect(heading).toHaveCSS('text-transform', 'none');
    });
});
