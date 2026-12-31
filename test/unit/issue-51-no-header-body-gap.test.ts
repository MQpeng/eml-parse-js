import { expect } from 'chai';
import { readEml, parseEml } from '../../src/index';

function crlf(lines: string[]) {
	return lines.join('\r\n') + '\r\n';
}

// https://github.com/MQpeng/eml-parse-js/issues/51
describe('issue #51: no blank line between headers and body', () => {
	it('parses a multipart boundary immediately following the headers', () => {
		const eml = crlf([
			'From: sender@example.com',
			'To: recipient@example.com',
			'Subject: No gap multipart',
			'Content-Type: multipart/mixed; boundary="BOUND"',
			'--BOUND',
			'Content-Type: text/plain; charset="utf-8"',
			'',
			'First part body',
			'--BOUND',
			'Content-Type: text/html; charset="utf-8"',
			'',
			'<p>Second part</p>',
			'--BOUND--',
		]);

		const parsed: any = parseEml(eml);
		expect(parsed.body).to.be.an('array').with.length(2);
		expect(parsed.body[0].part.body).to.contain('First part body');

		const res: any = readEml(eml);
		expect(res.subject).to.equal('No gap multipart');
		expect(res.text).to.equal('First part body');
		expect(res.html).to.contain('<p>Second part</p>');
	});

	it('parses a plain-text body immediately following the headers', () => {
		const eml = crlf([
			'From: sender@example.com',
			'Subject: No gap plain',
			'Content-Type: text/plain; charset=utf-8',
			'Hello world, no blank line above.',
			'Second line.',
		]);

		const res: any = readEml(eml);
		expect(res.text).to.equal('Hello world, no blank line above.\r\nSecond line.\r\n');
	});

	it('parses an attachment part whose inner headers have no blank line before the payload', () => {
		const eml = crlf([
			'Subject: Attachment without inner gap',
			'Content-Type: multipart/mixed; boundary="OUTER"',
			'',
			'--OUTER',
			'Content-Type: text/plain',
			'Body without inner gap',
			'--OUTER',
			'Content-Type: text/plain; name="note.txt"',
			'Content-Disposition: attachment; filename="note.txt"',
			'Attached payload',
			'--OUTER--',
		]);

		const res: any = readEml(eml);
		expect(res.text).to.equal('Body without inner gap');
		expect(res.attachments).to.have.length(1);
		expect(res.attachments[0].name).to.equal('note.txt');
	});

	it('still parses standard headers separated from the body by a blank line', () => {
		const eml = crlf([
			'Subject: Standard layout',
			'Content-Type: text/plain; charset="utf-8"',
			'',
			'Hello body',
		]);

		const res: any = readEml(eml);
		expect(res.text).to.equal('Hello body\r\n');
	});

	it('respects headersOnly when there is no blank line before the body', () => {
		const eml = crlf([
			'Subject: Headers only',
			'Content-Type: text/plain',
			'Body content that should be skipped',
		]);

		const parsed: any = parseEml(eml, { headersOnly: true });
		expect(parsed.headers['Subject']).to.equal('Headers only');
		expect(parsed.body).to.be.undefined;
	});
});
