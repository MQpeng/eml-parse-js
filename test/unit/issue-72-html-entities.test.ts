import { expect } from 'chai';
import { readEml } from '../../src/index';

function crlf(lines: string[]) {
	return lines.join('\r\n') + '\r\n';
}

// https://github.com/MQpeng/eml-parse-js/issues/72
// &quot; inside attribute values must stay encoded, otherwise the attribute is cut short.
describe('issue #72: HTML entities in attribute values', () => {
	const span = [
		'<span lang="EN-GB"',
		'      style="font-family:&quot;Calibri&quot;,sans-serif;color:#0563C1;mso-ligatures:none">',
		'    Example text',
		'</span>',
	];

	it('keeps &quot; in a style attribute of a quoted-printable text/html part', () => {
		const eml = crlf([
			'Subject: t',
			'From: a@example.com',
			'To: b@example.com',
			'Content-Type: text/html; charset="utf-8"',
			'Content-Transfer-Encoding: quoted-printable',
			'',
			...span,
		]);
		const res: any = readEml(eml);
		expect(res.html).to.be.a('string');
		expect(res.html).to.contain('font-family:&quot;Calibri&quot;,sans-serif');
		expect(res.html).to.not.contain('font-family:"Calibri"');
	});

	it('keeps &quot; in a style attribute of a 7bit text/html part inside multipart/alternative', () => {
		const eml = crlf([
			'Subject: t',
			'From: a@example.com',
			'To: b@example.com',
			'MIME-Version: 1.0',
			'Content-Type: multipart/alternative; boundary="ALT"',
			'',
			'--ALT',
			'Content-Type: text/plain; charset="utf-8"',
			'',
			'Example text',
			'--ALT',
			'Content-Type: text/html; charset="utf-8"',
			'Content-Transfer-Encoding: 7bit',
			'',
			'<html><body>',
			...span,
			'</body></html>',
			'--ALT--',
		]);
		const res: any = readEml(eml);
		expect(res.html).to.be.a('string');
		expect(res.html).to.contain('font-family:&quot;Calibri&quot;,sans-serif');
		expect(res.html).to.not.contain('font-family:"Calibri"');
	});

	it('keeps &quot; in a base64 encoded text/html part', () => {
		const html = '<p title="&quot;quoted&quot;">Example text</p>';
		const eml = crlf([
			'Subject: t',
			'From: a@example.com',
			'To: b@example.com',
			'Content-Type: text/html; charset="utf-8"',
			'Content-Transfer-Encoding: base64',
			'',
			Buffer.from(html, 'utf8').toString('base64'),
		]);
		const res: any = readEml(eml);
		expect(res.html).to.contain('title="&quot;quoted&quot;"');
	});

	it('still preserves line breaks in the HTML body', () => {
		const eml = crlf(['Subject: t', 'Content-Type: text/html; charset="utf-8"', '', '<p>line one</p>', '<p>line two</p>']);
		const res: any = readEml(eml);
		expect(res.html.replace(/\r\n/g, '\n')).to.contain('<p>line one</p>\n<p>line two</p>');
	});
});
