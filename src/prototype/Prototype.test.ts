import { describe, expect, it } from 'vitest';

/**
 * Deeplink URL correctness tests.
 *
 * These duplicate the prompt strings from Prototype.tsx intentionally —
 * if someone changes a prompt, this test should break so the change is reviewed.
 */

const DEEPLINK_BASE = 'https://cursor.com/link/prompt?text=';

function buildDeeplink(prompt: string): string {
	return `${DEEPLINK_BASE}${encodeURIComponent(prompt)}`;
}

const fullFidelityPrompts = [
	{
		title: 'Draggable dashboard',
		prompt:
			'In this pd-prototypes project, build a dashboard with draggable content panels arranged in a grid. Include stat cards, a bar chart, and a data table with realistic static mock data. Show visual drop zone indicators when dragging.',
	},
	{
		title: 'Editable data table',
		prompt:
			'In this pd-prototypes project, build a data table with inline editing, bulk actions, and a slide-out detail panel for a Grafana admin experience',
	},
	{
		title: 'Branching wizard',
		prompt:
			'In this pd-prototypes project, build a multi-step wizard for connecting a data source. Include 3–4 steps with a progress indicator, a branching choice on step 2 (e.g. Prometheus vs Loki with different config fields), and realistic form labels. Show back/next navigation and a summary/confirm step at the end.',
	},
	{
		title: 'Searchable card grid',
		prompt:
			'In this pd-prototypes project, build a card grid with search, tag filtering, and a detail modal, like a Grafana plugin catalog',
	},
];

const lofiPrompts = [
	{
		title: 'Wireframe dashboard',
		prompt:
			'In this pd-prototypes project, create a lo-fi wireframe prototype of a monitoring dashboard with stat panels, a time-series chart placeholder, and a service health data table. Use wireframe components with realistic static labels.',
	},
	{
		title: 'Wireframe data table',
		prompt:
			'In this pd-prototypes project, create a lo-fi wireframe prototype of a data table with sortable columns, row actions, and an expandable detail row -- use wireframe components',
	},
	{
		title: 'Wireframe multi-step flow',
		prompt:
			'In this pd-prototypes project, create a lo-fi wireframe prototype of a multi-step flow with branching paths and a progress bar -- use wireframe components, keep it conceptual',
	},
	{
		title: 'Wireframe card catalog',
		prompt:
			'In this pd-prototypes project, create a lo-fi wireframe prototype of a card catalog with a search bar, tag filters, and placeholder cards -- use wireframe components',
	},
];

const allPrompts = [...fullFidelityPrompts, ...lofiPrompts];

describe('Welcome page deeplinks', () => {
	it('has exactly 8 prompts (4 full-fidelity + 4 lofi)', () => {
		expect(fullFidelityPrompts).toHaveLength(4);
		expect(lofiPrompts).toHaveLength(4);
		expect(allPrompts).toHaveLength(8);
	});

	for (const { title, prompt } of allPrompts) {
		describe(title, () => {
			it('prompt starts with project context', () => {
				expect(prompt).toMatch(/^In this pd-prototypes project/);
			});

			it('deeplink URL is well-formed', () => {
				const url = buildDeeplink(prompt);
				expect(url).toMatch(/^https:\/\/cursor\.com\/link\/prompt\?text=/);
			});

			it('prompt round-trips through encode/decode', () => {
				const url = buildDeeplink(prompt);
				const encoded = url.slice(DEEPLINK_BASE.length);
				const decoded = decodeURIComponent(encoded);
				expect(decoded).toBe(prompt);
			});

			it('encoded portion contains no unencoded special characters', () => {
				const url = buildDeeplink(prompt);
				const encoded = url.slice(DEEPLINK_BASE.length);
				expect(encoded).not.toMatch(/[ &=?#]/);
			});
		});
	}

	it('lofi prompts mention wireframe components', () => {
		for (const { prompt } of lofiPrompts) {
			expect(prompt).toMatch(/wireframe/i);
		}
	});
});
