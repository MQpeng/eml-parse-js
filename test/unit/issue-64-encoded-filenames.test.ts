import { expect } from 'chai';
import { readEml } from '../../src/index';

function crlf(lines: string[]) {
	return lines.join('\r\n') + '\r\n';
}

function makeEmailWithAttachment(disposition: string, contentType = 'application/octet-stream') {
	return crlf([
		'Subject: Encoded attachment',
		'Content-Type: multipart/mixed; boundary="BOUND"',
		'',
		'--BOUND',
		`Content-Type: ${contentType}`,
		'Content-Transfer-Encoding: base64',
		`Content-Disposition: ${disposition}`,
		'',
		'QQo=',
		'--BOUND--',
	]);
}

// https://github.com/MQpeng/eml-parse-js/issues/64
describe('issue #64: multipart RFC 2047 attachment filenames', () => {
	it('preserves a plain filename unchanged', () => {
		const res: any = readEml(makeEmailWithAttachment('attachment; filename="simple-filename.txt"'));
		expect(res.attachments[0].name).to.equal('simple-filename.txt');
	});

	it('preserves spaces and literal percent signs in plain filenames', () => {
		const res: any = readEml(makeEmailWithAttachment('attachment; filename="Report 100% done.txt"'));
		expect(res.attachments[0].name).to.equal('Report 100% done.txt');
	});

	it('decodes a single Q-encoded UTF-8 filename', () => {
		const res: any = readEml(makeEmailWithAttachment('attachment; filename="=?UTF-8?Q?See_on_=C3=B5hin_test?="'));
		expect(res.attachments[0].name).to.equal('See on õhin test');
	});

	it('decodes multipart Base64-encoded words into a single filename', () => {
		const encoded = '=?utf-8?B?UmVwb3J0X0ZpbmFuY2lhbF9TdW1t?= =?utf-8?B?YXJ5XzIwMjVfSmFuLnBkZg==?=';
		const res: any = readEml(makeEmailWithAttachment(`attachment; filename="${encoded}"`));
		expect(res.attachments[0].name).to.equal('Report_Financial_Summary_2025_Jan.pdf');
	});

	it('decodes folded mixed Base64 and Q-encoded words in the same header', () => {
		const eml = crlf([
			'Subject: Mixed encoding',
			'Content-Type: multipart/mixed; boundary="BOUND"',
			'',
			'--BOUND',
			'Content-Type: application/octet-stream',
			'Content-Transfer-Encoding: base64',
			'Content-Disposition: attachment; filename="=?utf-8?B?anVzdCBhbiBleGFtcGxlX18=?=',
			' =?utf-8?Q?unencoded.xlsx?="',
			'',
			'QQo=',
			'--BOUND--',
		]);
		const res: any = readEml(eml);
		expect(res.attachments[0].name).to.equal('just an example__unencoded.xlsx');
	});

	it('decodes RFC 2231 filename* parameter with charset prefix and percent encoding', () => {
		const res: any = readEml(makeEmailWithAttachment("attachment; filename*=utf-8''Report%202025%20%26%20Summary.pdf"));
		expect(res.attachments[0].name).to.equal('Report 2025 & Summary.pdf');
	});

	it('decodes RFC 2231 segmented filename*0* / filename*1* parameters in order', () => {
		const res: any = readEml(
			makeEmailWithAttachment("attachment; filename*1*=World.txt; filename*0*=utf-8''Hello%20")
		);
		expect(res.attachments[0].name).to.equal('Hello World.txt');
	});
});
