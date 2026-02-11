import { FlaskConical, GitBranch, LayoutDashboard, LayoutGrid, Pencil, Table2 } from 'lucide-react';
import { motion } from 'motion/react';
import { type CSSProperties, type ReactNode, useCallback, useRef, useState } from 'react';
import { Box, Card, lofi, Text } from '@/lofi';

/* ── Types ────────────────────────────────────────────────── */

enum Fidelity {
	Full = 'full',
	Lofi = 'lofi',
	Next = 'next',
}

interface StartingPoint {
	title: string;
	description: string;
	prompt: Record<Fidelity, string>;
	icon: ReactNode;
}

/* ── Cards ────────────────────────────────────────────────── */

/** Stub prompt for Next fidelity — mode not yet available (Next hidden from UI). */
const NEXT_STUB_PROMPT =
	'In this pd-prototypes project, coming soon — Next mode is not available yet.';

const cards: StartingPoint[] = [
	{
		title: 'Monitoring dashboard',
		description: 'Layout patterns for monitoring views, admin consoles, or workspace dashboards',
		prompt: {
			[Fidelity.Full]:
				"In this pd-prototypes project, build a dashboard with draggable content panels arranged in a grid. Include stat cards, a bar chart, and a data table with realistic static mock data. Use a DragOverlay for a floating copy of the dragged panel with the original dimmed in place — don't rely on CSS transforms to move grid items.",
			[Fidelity.Lofi]:
				'In this pd-prototypes project, create a lo-fi wireframe prototype of a monitoring dashboard with stat panels, a time-series chart placeholder, and a service health data table. Use wireframe components with realistic static labels.',
			[Fidelity.Next]: NEXT_STUB_PROMPT,
		},
		icon: <LayoutDashboard size={20} strokeWidth={1.5} />,
	},
	{
		title: 'Editable data table',
		description: 'Inline editing, bulk actions, and row creation without modals',
		prompt: {
			[Fidelity.Full]:
				'In this pd-prototypes project, build a data table where cells are editable inline on click — not via modals. Include checkbox bulk selection with a floating action bar, an inline "add row" affordance at the bottom, and click-to-edit cells with save/discard controls. Use realistic config data like alert routing rules.',
			[Fidelity.Lofi]:
				'In this pd-prototypes project, create a lo-fi wireframe prototype of a data table with click-to-edit cells, checkbox bulk selection with a floating action bar, and an inline add-row button at the bottom. Focus on editing interactions, not read-only display. Use realistic config data like notification policies.',
			[Fidelity.Next]: NEXT_STUB_PROMPT,
		},
		icon: <Table2 size={20} strokeWidth={1.5} />,
	},
	{
		title: 'Guided troubleshooting',
		description: 'Branching decision-tree where answers change the path and step count',
		prompt: {
			[Fidelity.Full]:
				'In this pd-prototypes project, build a guided troubleshooting wizard for diagnosing "no data" in a Grafana dashboard. Branch based on yes/no answers — e.g. "Is the data source reachable?" leads to different diagnostic paths. Vary the step types: some show a status check with pass/fail, others a checklist of things to try, others ask a question. The progress indicator should adapt to the current branch depth, not a fixed step count. Include back navigation.',
			[Fidelity.Lofi]:
				'In this pd-prototypes project, create a lo-fi wireframe prototype of a branching troubleshooting flow for diagnosing "no data" in a dashboard. Yes/no answers at each step determine the next step — this is a decision tree, not a linear wizard. Vary step types: status checks with pass/fail, checklists, and questions. Show a progress indicator that adapts to the current branch depth.',
			[Fidelity.Next]: NEXT_STUB_PROMPT,
		},
		icon: <GitBranch size={20} strokeWidth={1.5} />,
	},
	{
		title: 'Searchable card grid',
		description:
			'Discovery and catalog patterns — template galleries, integration marketplaces, or saved views',
		prompt: {
			[Fidelity.Full]:
				'In this pd-prototypes project, build a searchable card grid like a dashboard template gallery. Include a search bar with instant filtering, clickable tag pills that toggle on/off to filter results, and a detail modal that opens when clicking a card. Cards should show a title, description, author, and tags. Animate card entry and filter transitions.',
			[Fidelity.Lofi]:
				'In this pd-prototypes project, create a lo-fi wireframe prototype of a searchable card catalog like a dashboard template gallery. Include a search bar with instant filtering, toggleable tag pills, and a detail overlay when clicking a card. Cards show title, description, and tags. Animate card entry and filter transitions.',
			[Fidelity.Next]: NEXT_STUB_PROMPT,
		},
		icon: <LayoutGrid size={20} strokeWidth={1.5} />,
	},
];

/* ── Helpers ──────────────────────────────────────────────── */

function buildDeeplink(prompt: string): string {
	return `https://cursor.com/link/prompt?text=${encodeURIComponent(prompt)}`;
}

/* ── Fidelity toggle ──────────────────────────────────────── */

const toggleContainerStyle: CSSProperties = {
	display: 'inline-flex',
	border: `1px dashed ${lofi.color.border}`,
	borderRadius: lofi.space.sm,
	padding: 2,
};

const tooltipBaseStyle: CSSProperties = {
	padding: `${lofi.space.xs}px ${lofi.space.sm + 2}px`,
	fontSize: lofi.font.sm,
	fontFamily: lofi.font.family,
	color: lofi.color.accentText,
	background: lofi.color.text,
	borderRadius: lofi.space.xs,
	width: 'max-content',
	maxWidth: 230,
	textAlign: 'center' as const,
	pointerEvents: 'none',
};

function FidelityToggle({ value, onChange }: { value: Fidelity; onChange: (v: Fidelity) => void }) {
	const [hoveredKey, setHoveredKey] = useState<string | null>(null);
	const [arrowLeft, setArrowLeft] = useState(0);
	const wrapperRef = useRef<HTMLDivElement>(null);

	const options = [
		{
			key: Fidelity.Full,
			label: 'Grafana',
			tooltip: 'Uses @grafana/ui components, theme tokens, and design patterns',
			icon: (active: boolean) => (
				<img
					src="/build/img/icons/mono/grafana.svg"
					alt=""
					width={14}
					height={14}
					style={{
						display: 'block',
						filter: active ? 'brightness(0) invert(1)' : 'none',
					}}
				/>
			),
		},
		{
			key: Fidelity.Lofi,
			label: 'Lo-fi',
			tooltip: 'Quick wireframes with dashed borders and minimal styling',
			icon: () => <Pencil size={14} strokeWidth={1.5} />,
		},
		{
			key: Fidelity.Next,
			label: 'Next',
			tooltip: 'Coming soon — not available yet',
			icon: () => <FlaskConical size={14} strokeWidth={1.5} />,
		},
	] as const;

	const hoveredOpt = options.find((o) => o.key === hoveredKey);
	const visibleOptions = options.filter((opt) => opt.key !== Fidelity.Next);

	const handleMouseEnter = useCallback((key: string, btn: HTMLButtonElement) => {
		setHoveredKey(key);
		const wrapper = wrapperRef.current;
		if (wrapper) {
			const wrapperRect = wrapper.getBoundingClientRect();
			const btnRect = btn.getBoundingClientRect();
			setArrowLeft(btnRect.left + btnRect.width / 2 - wrapperRect.left);
		}
	}, []);

	return (
		<div
			ref={wrapperRef}
			className="welcome-toggle"
			style={{
				position: 'relative',
				display: 'inline-flex',
				flexDirection: 'column',
				alignItems: 'center',
			}}
		>
			<div style={toggleContainerStyle}>
				{visibleOptions.map((opt, i) => {
					const active = value === opt.key;
					const prevActive = i > 0 && value === visibleOptions[i - 1].key;
					const showSep = i > 0 && !active && !prevActive;
					const btnStyle: CSSProperties = {
						display: 'inline-flex',
						alignItems: 'center',
						gap: 6,
						whiteSpace: 'nowrap',
						padding: `${lofi.space.xs}px ${lofi.space.md}px`,
						fontSize: lofi.font.sm,
						fontFamily: lofi.font.family,
						fontWeight: lofi.font.weight.medium,
						color: active ? lofi.color.accentText : lofi.color.textMuted,
						background: active ? lofi.color.accent : 'transparent',
						borderRadius: lofi.space.xs,
						borderLeft: showSep ? `1px dashed ${lofi.color.border}` : '1px solid transparent',
						borderTop: 'none',
						borderBottom: 'none',
						borderRight: 'none',
						cursor: 'pointer',
						transition: 'background 0.15s, color 0.15s, border-color 0.15s',
					};
					return (
						<button
							key={opt.key}
							type="button"
							style={btnStyle}
							onClick={() => onChange(opt.key)}
							onMouseEnter={(e) => handleMouseEnter(opt.key, e.currentTarget)}
							onMouseLeave={() => setHoveredKey(null)}
						>
							{opt.icon(active)}
							{opt.label}
						</button>
					);
				})}
			</div>
			{hoveredOpt && (
				<motion.div
					initial={false}
					animate={{ left: arrowLeft }}
					transition={{ type: 'spring', stiffness: 500, damping: 35 }}
					style={{
						position: 'absolute',
						top: '100%',
						transform: 'translateX(-50%)',
						display: 'flex',
						flexDirection: 'column',
						alignItems: 'center',
						pointerEvents: 'none',
						zIndex: 11,
					}}
				>
					{/* Arrow */}
					<div
						style={{
							marginTop: 3,
							width: 0,
							height: 0,
							borderLeft: '5px solid transparent',
							borderRight: '5px solid transparent',
							borderBottom: `5px solid ${lofi.color.text}`,
						}}
					/>
					{/* Tooltip bubble */}
					<div style={tooltipBaseStyle}>{hoveredOpt.tooltip}</div>
				</motion.div>
			)}
		</div>
	);
}

/* ── Card grid ────────────────────────────────────────────── */

const gridStyle: CSSProperties = {
	display: 'grid',
	gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
	gap: lofi.space.sm,
	width: '100%',
	maxWidth: 720,
};

const defaultBorder = `1px dashed ${lofi.color.border}`;
const hoverBorder = `1px solid ${lofi.color.accent}`;

function CardGrid({ fidelity }: { fidelity: Fidelity }) {
	const [hovered, setHovered] = useState<string | null>(null);

	return (
		<div className="welcome-cards" style={gridStyle}>
			{cards.map((card, i) => (
				<motion.a
					key={card.title}
					href={buildDeeplink(card.prompt[fidelity])}
					initial={{ opacity: 0, y: 10 }}
					animate={{
						opacity: 1,
						y: 0,
						transition: { delay: i * 0.06, duration: 0.3 },
					}}
					whileHover={{ scale: 1.015, transition: { duration: 0.12 } }}
					whileTap={{ scale: 0.985, transition: { duration: 0.08 } }}
					onMouseEnter={() => setHovered(card.title)}
					onMouseLeave={() => setHovered(null)}
					target="_blank"
					rel="noopener noreferrer"
					style={{ textDecoration: 'none', color: 'inherit' }}
				>
					<Card
						padding="md"
						style={{
							position: 'relative',
							height: '100%',
							cursor: 'pointer',
							border: hovered === card.title ? hoverBorder : defaultBorder,
							transition: 'border 0.12s',
						}}
					>
						<img
							src="/custom-icons/cursor.svg"
							alt=""
							width={14}
							height={14}
							style={{
								position: 'absolute',
								top: lofi.space.sm,
								right: lofi.space.sm,
								opacity: hovered === card.title ? 0.7 : 0.45,
								transition: 'opacity 0.15s',
							}}
						/>
						<Box direction="row" gap="sm" align="center">
							<span style={{ color: lofi.color.accent, display: 'flex' }}>{card.icon}</span>
							<Text bold>{card.title}</Text>
						</Box>
						<Text muted size="sm">
							{card.description}
						</Text>
					</Card>
				</motion.a>
			))}
		</div>
	);
}

/* ── Root ─────────────────────────────────────────────────── */

/**
 * Welcome page — shown on main before a prototype is created.
 * Click a starting point to open Cursor with a pre-filled prompt.
 */
export function Prototype() {
	const [fidelity, setFidelity] = useState(Fidelity.Full);

	return (
		<Box
			direction="column"
			align="center"
			justify="center"
			padding="lg"
			gap="md"
			style={{
				background: lofi.color.bg,
				minHeight: '100vh',
				paddingBottom: '20vh',
			}}
		>
			{/* Reset focus rings to match lo-fi aesthetic */}
			<style>{`
				.welcome-toggle button:focus-visible {
					outline: none;
					box-shadow: 0 0 0 1px ${lofi.color.bg}, 0 0 0 2.5px ${lofi.color.accent}70;
					border-radius: ${lofi.space.xs}px !important;
				}
				.welcome-cards a:focus-visible {
					outline: none;
					box-shadow: 0 0 0 2px ${lofi.color.accent}60;
				}
			`}</style>
			{/* Header */}
			<motion.div
				initial={{ opacity: 0, y: -8 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.35 }}
			>
				<Box direction="column" align="center" gap="sm">
					<Text size="lg" bold element="h1">
						What do you want to prototype?
					</Text>
					<Text muted>Click a starting point to open Cursor with a pre-filled prompt</Text>
				</Box>
			</motion.div>

			{/* Fidelity toggle */}
			<div style={{ marginBottom: lofi.space.md }}>
				<FidelityToggle value={fidelity} onChange={setFidelity} />
			</div>

			{/* Starting points */}
			<CardGrid fidelity={fidelity} />

			{/* Footer nudge */}
			<Text muted size="sm">
				Or just describe what you want to build in your Agent&rsquo;s chat
			</Text>
		</Box>
	);
}
