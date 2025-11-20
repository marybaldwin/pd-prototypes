import type { NextFunction, Request, Response } from 'express';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { asyncHandler, errorHandler } from './error-handler.js';

describe('Error Handler Middleware', () => {
	let mockReq: Partial<Request>;
	let mockRes: Partial<Response>;
	let mockNext: NextFunction;
	let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

	beforeEach(() => {
		mockReq = {};
		mockRes = {
			status: vi.fn().mockReturnThis(),
			json: vi.fn().mockReturnThis(),
		};
		mockNext = vi.fn() as NextFunction;
		// Suppress console.error during tests
		consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
		vi.clearAllMocks();
	});

	afterEach(() => {
		consoleErrorSpy.mockRestore();
	});

	describe('asyncHandler', () => {
		it('should call the handler and pass through on success', async () => {
			const mockHandler = vi.fn().mockResolvedValue(undefined);
			const wrapped = asyncHandler(mockHandler);

			await wrapped(
				mockReq as unknown as Request,
				mockRes as unknown as Response,
				mockNext,
			);

			expect(mockHandler).toHaveBeenCalledWith(mockReq, mockRes, mockNext);
			expect(mockRes.status).not.toHaveBeenCalled();
		});

		it('should catch errors and send 500 response', async () => {
			const error = new Error('Test error');
			const mockHandler = vi.fn().mockRejectedValue(error);
			const wrapped = asyncHandler(mockHandler);

			await wrapped(
				mockReq as unknown as Request,
				mockRes as unknown as Response,
				mockNext,
			);

			expect(mockRes.status).toHaveBeenCalledWith(500);
			expect(mockRes.json).toHaveBeenCalledWith({ error: 'Test error' });
		});

		it('should handle errors without messages', async () => {
			const error = { code: 'SOME_ERROR' };
			const mockHandler = vi.fn().mockRejectedValue(error);
			const wrapped = asyncHandler(mockHandler);

			await wrapped(
				mockReq as unknown as Request,
				mockRes as unknown as Response,
				mockNext,
			);

			expect(mockRes.status).toHaveBeenCalledWith(500);
			expect(mockRes.json).toHaveBeenCalledWith({
				error: 'Internal server error',
			});
		});
	});

	describe('errorHandler', () => {
		it('should use custom status code if provided', () => {
			const error = { statusCode: 404, message: 'Not found' };

			errorHandler(
				error,
				mockReq as unknown as Request,
				mockRes as unknown as Response,
				mockNext,
			);

			expect(mockRes.status).toHaveBeenCalledWith(404);
			expect(mockRes.json).toHaveBeenCalledWith(
				expect.objectContaining({ error: 'Not found' }),
			);
		});

		it('should default to 500 if no status code', () => {
			const error = { message: 'Something broke' };

			errorHandler(
				error,
				mockReq as unknown as Request,
				mockRes as unknown as Response,
				mockNext,
			);

			expect(mockRes.status).toHaveBeenCalledWith(500);
			expect(mockRes.json).toHaveBeenCalledWith(
				expect.objectContaining({ error: 'Something broke' }),
			);
		});

		it('should use default message if none provided', () => {
			const error = {};

			errorHandler(
				error,
				mockReq as unknown as Request,
				mockRes as unknown as Response,
				mockNext,
			);

			expect(mockRes.json).toHaveBeenCalledWith(
				expect.objectContaining({ error: 'Internal server error' }),
			);
		});
	});
});
