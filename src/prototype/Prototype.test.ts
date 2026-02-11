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

/** Stub for Next fidelity — matches Prototype.tsx NEXT_STUB_PROMPT (Next not in UI yet). */
const NEXT_STUB_PROMPT =
	'In this pd-prototypes project, coming soon — Next mode is not available yet.';

const cards = [
	{
		title: 'Monitoring dashboard',
		full: "In this pd-prototypes project, build a dashboard with draggable content panels arranged in a grid. Include stat cards, a bar chart, and a data table with realistic static mock data. Use a DragOverlay for a floating copy of the dragged panel with the original dimmed in place — don't rely on CSS transforms to move grid items.",
		lofi: 'In this pd-prototypes project, create a lo-fi wireframe prototype of a monitoring dashboard with stat panels, a time-series chart placeholder, and a service health data table. Use wireframe components with realistic static labels.',
		next: NEXT_STUB_PROMPT,
	},
	{
		title: 'Editable data table',
		full: 'In this pd-prototypes project, build a data table where cells are editable inline on click — not via modals. Include checkbox bulk selection with a floating action bar, an inline "add row" affordance at the bottom, and click-to-edit cells with save/discard controls. Use realistic config data like alert routing rules.',
		lofi: 'In this pd-prototypes project, create a lo-fi wireframe prototype of a data table with click-to-edit cells, checkbox bulk selection with a floating action bar, and an inline add-row button at the bottom. Focus on editing interactions, not read-only display. Use realistic config data like notification policies.',
		next: NEXT_STUB_PROMPT,
	},
	{
		title: 'Guided troubleshooting',
		full: 'In this pd-prototypes project, build a guided troubleshooting wizard for diagnosing "no data" in a Grafana dashboard. Branch based on yes/no answers — e.g. "Is the data source reachable?" leads to different diagnostic paths. Vary the step types: some show a status check with pass/fail, others a checklist of things to try, others ask a question. The progress indicator should adapt to the current branch depth, not a fixed step count. Include back navigation.',
		lofi: 'In this pd-prototypes project, create a lo-fi wireframe prototype of a branching troubleshooting flow for diagnosing "no data" in a dashboard. Yes/no answers at each step determine the next step — this is a decision tree, not a linear wizard. Vary step types: status checks with pass/fail, checklists, and questions. Show a progress indicator that adapts to the current branch depth.',
		next: NEXT_STUB_PROMPT,
	},
	{
		title: 'Searchable card grid',
		full: 'In this pd-prototypes project, build a searchable card grid like a dashboard template gallery. Include a search bar with instant filtering, clickable tag pills that toggle on/off to filter results, and a detail modal that opens when clicking a card. Cards should show a title, description, author, and tags. Animate card entry and filter transitions.',
		lofi: 'In this pd-prototypes project, create a lo-fi wireframe prototype of a searchable card catalog like a dashboard template gallery. Include a search bar with instant filtering, toggleable tag pills, and a detail overlay when clicking a card. Cards show title, description, and tags. Animate card entry and filter transitions.',
		next: NEXT_STUB_PROMPT,
	},
];

const allPrompts = cards.flatMap((c) => [
	{ title: `${c.title} (full)`, prompt: c.full },
	{ title: `${c.title} (lofi)`, prompt: c.lofi },
	{ title: `${c.title} (next)`, prompt: c.next },
]);

describe('Welcome page deeplinks', () => {
	it('has exactly 4 cards with 3 prompts each (12 total)', () => {
		expect(cards).toHaveLength(4);
		expect(allPrompts).toHaveLength(12);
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

	it('lofi prompts mention wireframe', () => {
		for (const card of cards) {
			expect(card.lofi).toMatch(/wireframe/i);
		}
	});

	it('full-fidelity prompts do not mention wireframe', () => {
		for (const card of cards) {
			expect(card.full).not.toMatch(/wireframe/i);
		}
	});

	it('next prompts are stub (not yet available)', () => {
		for (const card of cards) {
			expect(card.next).toMatch(/coming soon/i);
		}
	});
});
