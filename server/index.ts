import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import { getToken, initRepoInfo, initUsername, setToken } from './config.js';
import { errorHandler } from './middleware/error-handler.js';
import mcpRoutes from './routes/mcp.js';
import prototypeRoutes from './routes/prototype.js';
import setupRoutes from './routes/setup.js';
import userRoutes from './routes/user.js';

// Load environment variables
dotenv.config({ path: '.env.local', quiet: true });

const app = express();
app.use(express.json());
app.use(cors({ origin: 'http://localhost:5200' }));

// Initialize token from environment
setToken(process.env.GITHUB_TOKEN || null);

// Initialize on startup
(async () => {
	await initRepoInfo();
	await initUsername();

	const token = getToken();
	if (token) {
		console.log('✓ GitHub token loaded from environment');
	} else {
		console.log('⚠ No GitHub token configured. Use the overlay to set up.');
	}
})();

// Health check
app.get('/health', (_req, res) => {
	res.json({ ok: true, configured: !!getToken() });
});

// Mount routes
app.use('/setup', setupRoutes);
app.use('/api/user', userRoutes);
app.use('/api', prototypeRoutes);
app.use('/api', mcpRoutes);

// Error handler (must be last)
app.use(errorHandler);

// Start server
const PORT = parseInt(process.env.API_PORT || '3200', 10);
const server = app.listen(PORT, () => {
	console.log(`Server running at http://localhost:${PORT}`);
});

// Graceful shutdown handling
const gracefulShutdown = () => {
	console.log('\nShutting down gracefully...');
	server.close(() => {
		console.log('Server closed');
		process.exit(0);
	});

	// Force close after 3 seconds if graceful shutdown fails
	setTimeout(() => {
		console.log('Forcing shutdown...');
		process.exit(0);
	}, 3000);
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);
process.on('SIGHUP', gracefulShutdown);
