/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {expect, mergeTests} from '@playwright/test';
import * as path from 'path';

import {apiHelpersTest} from '../../../fixtures/apiHelpersTest';
import {documentLibraryPagesTest} from '../../../fixtures/documentLibraryPages.fixtures';
import {featureFlagsTest} from '../../../fixtures/featureFlagsTest';
import {isolatedSiteTest} from '../../../fixtures/isolatedSiteTest';
import {loginTest} from '../../../fixtures/loginTest';
import {pageEditorPagesTest} from '../../../fixtures/pageEditorPagesTest';
import {pageViewModePagesTest} from '../../../fixtures/pageViewModePagesTest';
import {productMenuPageTest} from '../../../fixtures/productMenuPageTest';
import getRandomString from '../../../utils/getRandomString';
import getPageDefinition from '../../layout-content-page-editor-web/main/utils/getPageDefinition';
import getWidgetDefinition from '../../layout-content-page-editor-web/main/utils/getWidgetDefinition';
import {stagingPageTest} from '../main/fixtures/stagingPageTest';
import {exportImportPagesTest} from './fixtures/exportImportPagesTest';

export const test = mergeTests(
	documentLibraryPagesTest,
	productMenuPageTest,
	exportImportPagesTest,
	featureFlagsTest({
		'LPD-57655': {enabled: true},
	}),
	loginTest(),
	stagingPageTest
);

const portletTest = mergeTests(
	apiHelpersTest,
	exportImportPagesTest,
	featureFlagsTest({
		'LPD-57655': {enabled: true},
		'LPS-178052': {enabled: true},
	}),
	isolatedSiteTest,
	loginTest(),
	pageEditorPagesTest,
	pageViewModePagesTest
);

test('Can import using the new navigation buttons', async ({
	documentLibraryPage,
	exportImportPage,
	productMenuPage,
}) => {
	await documentLibraryPage.goto();
	await documentLibraryPage.openOptionsMenu();
	await exportImportPage.importMenuItem.click();

	await exportImportPage.newButton.click();

	await exportImportPage.import({
		folderPath: path.join(__dirname, 'dependencies', 'folder.portlet.lar'),
		name: `Test import-${getRandomString()}`,
	});

	await productMenuPage.backButton.click();

	await expect(
		documentLibraryPage.page.getByRole('link', {name: 'LPS-205933'})
	).toBeVisible();
});

portletTest(
	'Can import a portlet from its page topper menu',
	{tag: '@LPD-104237'},
	async ({apiHelpers, exportImportPage, page, site, widgetPagePage}) => {
		const layout = await apiHelpers.jsonWebServicesLayout.addLayout({
			groupId: site.id,
			title: getRandomString(),
			typeSettings:
				'layout-template-id=1_column\ncolumn-1=com_liferay_document_library_web_portlet_DLPortlet\n',
		});

		await page.goto('/web' + site.friendlyUrlPath + layout.friendlyURL);

		await widgetPagePage.clickOnAction('Documents and Media', 'Import');

		await expect(
			page.locator('.portlet-title-text', {
				hasText: 'Import Documents and Media',
			})
		).toBeVisible();

		await exportImportPage.newButton.click();

		await exportImportPage.import({
			folderPath: path.join(
				__dirname,
				'dependencies',
				'documents.portlet.lar'
			),
			name: getRandomString(),
		});

		await page.goto('/web' + site.friendlyUrlPath + layout.friendlyURL);

		await expect(
			page.getByRole('link', {name: 'LPD-104237'})
		).toBeVisible();
	}
);

portletTest(
	'Can import a portlet from its content page editor menu',
	{tag: '@LPD-123374'},
	async ({apiHelpers, exportImportFramePage, page, pageEditorPage, site}) => {
		const widgetId = getRandomString();

		const layout = await apiHelpers.headlessDelivery.createSitePage({
			pageDefinition: getPageDefinition([
				getWidgetDefinition({
					id: widgetId,
					widgetName:
						'com_liferay_document_library_web_portlet_DLPortlet',
				}),
			]),
			siteId: site.id,
			title: getRandomString(),
		});

		await pageEditorPage.goto(layout, site.friendlyUrlPath);

		await pageEditorPage.clickFragmentOption(widgetId, 'Export / Import');

		await exportImportFramePage.importLARFile(
			path.join(__dirname, 'dependencies', 'documents.portlet.lar')
		);

		await page.goto(`/web${site.friendlyUrlPath}${layout.friendlyUrlPath}`);

		await expect(
			page.getByRole('link', {name: 'LPD-104237'})
		).toBeVisible();
	}
);
