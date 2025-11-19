import { describe, expect, it } from 'vitest';
import { stripAnsi } from './command.js';

describe('stripAnsi', () => {
	it('should remove ANSI color codes', () => {
		const input = '\u001b[32mGreen text\u001b[0m';
		const result = stripAnsi(input);
		expect(result).toBe('Green text');
	});

	it('should remove ANSI cursor movement codes', () => {
		const input = '\u001b[2J\u001b[HCleared screen';
		const result = stripAnsi(input);
		expect(result).toBe('Cleared screen');
	});

	it('should handle multiple ANSI codes in one string', () => {
		const input =
			'\u001b[31mRed\u001b[0m \u001b[32mGreen\u001b[0m \u001b[34mBlue\u001b[0m';
		const result = stripAnsi(input);
		expect(result).toBe('Red Green Blue');
	});

	it('should return unchanged string if no ANSI codes present', () => {
		const input = 'Plain text';
		const result = stripAnsi(input);
		expect(result).toBe('Plain text');
	});

	it('should handle empty string', () => {
		const result = stripAnsi('');
		expect(result).toBe('');
	});
});
