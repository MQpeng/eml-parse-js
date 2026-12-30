import { expect } from 'chai';
import { readEml } from '../../src/index';

function crlf(lines: string[]) {
	return lines.join('\r\n') + '\r\n';
}

// https://github.com/MQpeng/eml-parse-js/issues/52
describe('issue #52: text body with Content-Disposition: inline', () => {
	it('parses inline text/plain and text/html parts without filenames as body, not attachments', () => {
		const eml = crlf([
			'Date: Sun, 23 Apr 2023 00:23:08 +0200',
			'Subject: A subject with spaces',
			'From: =?UTF-8?Q?Nobody_there?= <dummyEmail@emailClient.com>',
			'To: =?UTF-8?Q?Nobody_here?= <dummyEmail2@emailClient.com>',
			'Content-Type: multipart/alternative; boundary="=_ohFeHkpibN03-stIVrreU01"',
			'',
			'--=_ohFeHkpibN03-stIVrreU01',
			'Content-Type: text/plain; charset=utf-8; format=flowed; DelSp=Yes',
			'Content-Disposition: inline',
			'Content-Description: Message en texte brut',
			'',
			'Test',
			'',
			'--=_ohFeHkpibN03-stIVrreU01',
			'Content-Type: text/html; charset=utf-8',
			'Content-Disposition: inline',
			'Content-Description: Message HTML',
			'',
			'<div>Test</div>',
			'--=_ohFeHkpibN03-stIVrreU01--',
		]);

		const res: any = readEml(eml);
		expect(res.text).to.equal('Test\r\n');
		expect(res.html).to.contain('<div>Test</div>');
		expect(res.attachments).to.be.undefined;
	});

	it('keeps inline text parts with a filename or name parameter as attachments', () => {
		const eml = crlf([
			'Subject: Inline attachments',
			'Content-Type: multipart/mixed; boundary="BOUND"',
			'',
			'--BOUND',
			'Content-Type: text/plain; charset=utf-8',
			'Content-Disposition: inline; filename="note.txt"',
			'',
			'Note content',
			'--BOUND',
			'Content-Type: text/plain; charset=utf-8; name="named.txt"',
			'Content-Disposition: inline',
			'',
			'Named content',
			'--BOUND--',
		]);

		const res: any = readEml(eml);
		expect(res.text).to.be.undefined;
		expect(res.attachments).to.have.length(2);
		expect(res.attachments[0].inline).to.equal(true);
		expect(res.attachments[0].name).to.equal('note.txt');
		expect(res.attachments[1].inline).to.equal(true);
		expect(res.attachments[1].name).to.equal('named.txt');
	});

	it('keeps text parts with Content-Disposition: attachment as attachments', () => {
		const eml = crlf([
			'Subject: Text attachment',
			'Content-Type: multipart/mixed; boundary="BOUND"',
			'',
			'--BOUND',
			'Content-Type: text/plain; charset=utf-8',
			'Content-Disposition: attachment',
			'',
			'Attached text',
			'--BOUND--',
		]);

		const res: any = readEml(eml);
		expect(res.text).to.be.undefined;
		expect(res.attachments).to.have.length(1);
	});
});
