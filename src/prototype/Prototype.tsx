import { Box, Card, Divider, Text, lofi } from '@/lofi';
import { GitBranch, LayoutDashboard, LayoutGrid, Pencil, Table2 } from 'lucide-react';
import { motion } from 'motion/react';
import { type CSSProperties, type ReactNode, useState } from 'react';

interface StartingPoint {
	title: string;
	description: string;
	prompt: string;
	icon: ReactNode;
}

const fullFidelityCards: StartingPoint[] = [
	{
		title: 'Draggable dashboard',
		description:
			'Explore layout patterns for monitoring views, admin consoles, or workspace dashboards',
		prompt:
			'In this pd-prototypes project, build a dashboard with draggable content panels arranged in a grid. Include stat cards, a bar chart, and a data table with realistic static mock data. Show visual drop zone indicators when dragging.',
		icon: <LayoutDashboard size={20} strokeWidth={1.5} />,
	},
	{
		title: 'Editable data table',
		description: 'Good for resource management, alert rules, or configuration lists',
		prompt:
			'In this pd-prototypes project, build a data table with inline editing, bulk actions, and a slide-out detail panel for a Grafana admin experience',
		icon: <Table2 size={20} strokeWidth={1.5} />,
	},
	{
		title: 'Branching wizard',
		description: 'Onboarding flows, setup wizards, or guided troubleshooting',
		prompt:
			'In this pd-prototypes project, build a multi-step wizard for connecting a data source. Include 3–4 steps with a progress indicator, a branching choice on step 2 (e.g. Prometheus vs Loki with different config fields), and realistic form labels. Show back/next navigation and a summary/confirm step at the end.',
		icon: <GitBranch size={20} strokeWidth={1.5} />,
	},
	{
		title: 'Searchable card grid',
		description:
			'Discovery and catalog patterns — template galleries, integration marketplaces, or saved views',
		prompt:
			'In this pd-prototypes project, build a card grid with search, tag filtering, and a detail modal, like a Grafana plugin catalog',
		icon: <LayoutGrid size={20} strokeWidth={1.5} />,
	},
];

const lofiCards: StartingPoint[] = [
	{
		title: 'Wireframe dashboard',
		description: 'Sketch panel layouts and information hierarchy',
		prompt:
			'In this pd-prototypes project, create a lo-fi wireframe prototype of a monitoring dashboard with stat panels, a time-series chart placeholder, and a service health data table. Use wireframe components with realistic static labels.',
		icon: <LayoutDashboard size={20} strokeWidth={1.5} />,
	},
	{
		title: 'Wireframe data table',
		description: 'Sketch row layouts, actions, and detail views',
		prompt:
			'In this pd-prototypes project, create a lo-fi wireframe prototype of a data table with sortable columns, row actions, and an expandable detail row -- use wireframe components',
		icon: <Table2 size={20} strokeWidth={1.5} />,
	},
	{
		title: 'Wireframe multi-step flow',
		description: 'Map out step sequences and decision points',
		prompt:
			'In this pd-prototypes project, create a lo-fi wireframe prototype of a multi-step flow with branching paths and a progress bar -- use wireframe components, keep it conceptual',
		icon: <GitBranch size={20} strokeWidth={1.5} />,
	},
	{
		title: 'Wireframe card catalog',
		description: 'Block out search, filtering, and card layouts',
		prompt:
			'In this pd-prototypes project, create a lo-fi wireframe prototype of a card catalog with a search bar, tag filters, and placeholder cards -- use wireframe components',
		icon: <LayoutGrid size={20} strokeWidth={1.5} />,
	},
];

function buildDeeplink(prompt: string): string {
	return `https://cursor.com/link/prompt?text=${encodeURIComponent(prompt)}`;
}

const gridStyle: CSSProperties = {
	display: 'grid',
	gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
	gap: lofi.space.sm,
	width: '100%',
	maxWidth: 720,
};

const defaultBorder = `1px dashed ${lofi.color.border}`;
const hoverBorder = `1px solid ${lofi.color.accent}`;

function CardGrid({ cards, indexOffset = 0 }: { cards: StartingPoint[]; indexOffset?: number }) {
	const [hovered, setHovered] = useState<string | null>(null);

	return (
		<div style={gridStyle}>
			{cards.map((card, i) => (
				<motion.a
					key={card.title}
					href={buildDeeplink(card.prompt)}
					initial={{ opacity: 0, y: 10 }}
					animate={{
						opacity: 1,
						y: 0,
						transition: { delay: (indexOffset + i) * 0.06, duration: 0.3 },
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
							height: '100%',
							cursor: 'pointer',
							border: hovered === card.title ? hoverBorder : defaultBorder,
							transition: 'border 0.12s',
						}}
					>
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

/**
 * Welcome page — shown on main before a prototype is created.
 * Click a starting point to open Cursor with a pre-filled prompt.
 */
export function Prototype() {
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

			{/* Full-fidelity starting points */}
			<CardGrid cards={fullFidelityCards} />

			{/* Lo-fi section */}
			<Box direction="column" align="center" gap="md" style={{ width: '100%', maxWidth: 720 }}>
				<Box direction="row" align="center" gap="sm" style={{ width: '100%' }}>
					<Divider style={{ flex: 1 }} />
					<Box direction="row" align="center" gap="xs">
						<Pencil size={14} strokeWidth={1.5} color={lofi.color.textMuted} />
						<Text muted size="sm">
							or sketch a quick concept
						</Text>
					</Box>
					<Divider style={{ flex: 1 }} />
				</Box>

				<CardGrid cards={lofiCards} indexOffset={fullFidelityCards.length} />
			</Box>

			{/* Footer nudge */}
			<Text muted size="sm">
				Or just describe what you want to build in Cursor&rsquo;s chat
			</Text>
		</Box>
	);
}
