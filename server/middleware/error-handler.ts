import type { NextFunction, Request, Response } from 'express';

/**
 * Async handler wrapper to catch errors in async route handlers
 * Reduces repetition of try-catch blocks
 */
export function asyncHandler(
	fn: (req: Request, res: Response, next: NextFunction) => Promise<void>,
) {
	return (req: Request, res: Response, next: NextFunction) => {
		Promise.resolve(fn(req, res, next)).catch((error: unknown) => {
			console.error('Route error:', error);
			const errorMessage = error instanceof Error ? error.message : 'Internal server error';
			res.status(500).json({ error: errorMessage });
		});
	};
}

/**
 * Generic error handler middleware
 */
export function errorHandler(
	err: unknown,
	_req: Request,
	res: Response,
	_next: NextFunction,
): void {
	console.error('Error:', err);

	const statusCode =
		typeof err === 'object' && err !== null && 'statusCode' in err
			? (err.statusCode as number)
			: 500;

	let message = 'Internal server error';
	if (err instanceof Error) {
		message = err.message;
	} else if (typeof err === 'object' && err !== null && 'message' in err) {
		message = String(err.message);
	}

	const stack = err instanceof Error ? err.stack : undefined;

	res.status(statusCode).json({
		error: message,
		...(process.env.NODE_ENV === 'development' && stack && { stack }),
	});
}
