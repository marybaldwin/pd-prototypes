import { useEffect, useState } from 'react';

interface PrototypeMetadata {
	name: string;
	author?: string;
	description?: string;
	tags?: string[];
	skin?: string;
	buildTime?: string;
	branch?: string;
	forkedFrom?: {
		immediate: string;
		original: string;
		chain?: string[];
	};
}

export function PrototypeInfo() {
	const [metadata, setMetadata] = useState<PrototypeMetadata | null>(null);
	const [expanded, setExpanded] = useState(false);
	const [copied, setCopied] = useState(false);

	useEffect(() => {
		fetch('./metadata.json')
			.then((r) => r.json())
			.then(setMetadata)
			.catch(() => {
				// No metadata available
			});
	}, []);

	if (!metadata) return null;

	const forkCommand = metadata.author
		? `npx prototype fork ${metadata.author}/${metadata.name}`
		: null;

	const formatDate = (iso: string) => {
		try {
			return new Date(iso).toLocaleDateString('en-US', {
				month: 'short',
				day: 'numeric',
				year: 'numeric',
			});
		} catch {
			return iso;
		}
	};

	const handleCopy = () => {
		if (!forkCommand) return;
		navigator.clipboard.writeText(forkCommand).then(() => {
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		});
	};

	return (
		<div
			style={{
				position: 'fixed',
				bottom: 16,
				right: 16,
				zIndex: 9999,
				fontFamily: 'Inter, system-ui, sans-serif',
				fontSize: 13,
			}}
		>
			{/* Collapsed badge */}
			{!expanded && (
				<button
					type="button"
					onClick={() => setExpanded(true)}
					style={{
						background:
							metadata.skin === 'lofi' ? 'rgba(39, 39, 42, 0.9)' : 'rgba(24, 27, 31, 0.9)',
						color: metadata.skin === 'lofi' ? '#f7f7f8' : '#ccccdc',
						border: '1px solid rgba(204, 204, 220, 0.14)',
						borderRadius: 8,
						padding: '6px 12px',
						cursor: 'pointer',
						backdropFilter: 'blur(8px)',
						display: 'flex',
						alignItems: 'center',
						gap: 6,
					}}
				>
					<span style={{ fontSize: 11, opacity: 0.65 }}>ⓘ</span>
					<span>{metadata.name}</span>
					{metadata.skin && metadata.skin !== 'default' && (
						<span
							style={{
								fontSize: 10,
								opacity: 0.65,
								padding: '1px 5px',
								border: '1px solid rgba(204, 204, 220, 0.25)',
								borderRadius: 3,
							}}
						>
							{metadata.skin}
						</span>
					)}
				</button>
			)}

			{/* Expanded panel */}
			{expanded && (
				<div
					style={{
						background: 'rgba(24, 27, 31, 0.95)',
						color: '#ccccdc',
						border: '1px solid rgba(204, 204, 220, 0.14)',
						borderRadius: 12,
						padding: 16,
						minWidth: 260,
						maxWidth: 320,
						backdropFilter: 'blur(12px)',
					}}
				>
					{/* Header */}
					<div
						style={{
							display: 'flex',
							justifyContent: 'space-between',
							alignItems: 'flex-start',
							marginBottom: 12,
						}}
					>
						<div>
							<div
								style={{
									fontWeight: 600,
									fontSize: 14,
									display: 'flex',
									alignItems: 'center',
									gap: 6,
								}}
							>
								{metadata.name}
								{metadata.skin && metadata.skin !== 'default' && (
									<span
										style={{
											fontSize: 10,
											fontWeight: 400,
											opacity: 0.65,
											padding: '1px 5px',
											border: '1px solid rgba(204, 204, 220, 0.25)',
											borderRadius: 3,
										}}
									>
										{metadata.skin}
									</span>
								)}
							</div>
							{metadata.author && (
								<div style={{ opacity: 0.65, marginTop: 2 }}>by {metadata.author}</div>
							)}
						</div>
						<button
							type="button"
							onClick={() => setExpanded(false)}
							style={{
								background: 'none',
								border: 'none',
								color: '#ccccdc',
								cursor: 'pointer',
								opacity: 0.65,
								padding: 4,
								fontSize: 16,
								lineHeight: 1,
							}}
						>
							✕
						</button>
					</div>

					{/* Description */}
					{metadata.description && (
						<div style={{ opacity: 0.8, marginBottom: 12, lineHeight: 1.4 }}>
							{metadata.description}
						</div>
					)}

					{/* Tags */}
					{metadata.tags && metadata.tags.length > 0 && (
						<div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 12 }}>
							{metadata.tags.map((tag) => (
								<span
									key={tag}
									style={{
										background: 'rgba(204, 204, 220, 0.1)',
										borderRadius: 4,
										padding: '2px 8px',
										fontSize: 11,
										opacity: 0.8,
									}}
								>
									{tag}
								</span>
							))}
						</div>
					)}

					{/* Updated date */}
					{metadata.buildTime && (
						<div style={{ opacity: 0.5, fontSize: 11, marginBottom: 8 }}>
							Updated {formatDate(metadata.buildTime)}
						</div>
					)}

					{/* Fork lineage */}
					{metadata.forkedFrom && (
						<div
							style={{
								opacity: 0.65,
								fontSize: 11,
								marginBottom: 12,
								borderTop: '1px solid rgba(204, 204, 220, 0.1)',
								paddingTop: 8,
							}}
						>
							Forked from {metadata.forkedFrom.immediate}
							{metadata.forkedFrom.original !== metadata.forkedFrom.immediate && (
								<span> (originally {metadata.forkedFrom.original})</span>
							)}
						</div>
					)}

					{/* Fork action */}
					{forkCommand && (
						<button
							type="button"
							onClick={handleCopy}
							style={{
								width: '100%',
								background: 'rgba(204, 204, 220, 0.08)',
								border: '1px solid rgba(204, 204, 220, 0.14)',
								borderRadius: 6,
								padding: '8px 12px',
								color: '#ccccdc',
								cursor: 'pointer',
								fontSize: 11,
								fontFamily: 'monospace',
								textAlign: 'left',
								overflow: 'hidden',
								textOverflow: 'ellipsis',
								whiteSpace: 'nowrap',
							}}
							title="Click to copy fork command"
						>
							{copied ? '✓ Copied!' : forkCommand}
						</button>
					)}
				</div>
			)}
		</div>
	);
}
