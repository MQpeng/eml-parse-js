import { expect } from 'chai';
import { GB2312UTF8 } from '../../src/utils';

// https://github.com/MQpeng/eml-parse-js/issues/71
describe('issue #71: GB2312UTF8 without eval()', () => {
	it('converts 4-bit binary strings with Dig2Dec', () => {
		expect(GB2312UTF8.Dig2Dec('0000')).to.equal(0);
		expect(GB2312UTF8.Dig2Dec('1010')).to.equal(10);
		expect(GB2312UTF8.Dig2Dec('1111')).to.equal(15);
		expect(GB2312UTF8.Dig2Dec('0123')).to.equal(11);
		expect(GB2312UTF8.Dig2Dec('101')).to.equal(-1);
	});

	it('converts hex strings to binary with Str2Hex', () => {
		expect(GB2312UTF8.Str2Hex('4E2D')).to.equal('0100111000101101');
	});

	it('converts 16-bit binary strings to UTF-8 percent-encoding with Hex2Utf8', () => {
		// U+4E2D ('中') -> %E4%B8%AD
		expect(GB2312UTF8.Hex2Utf8('0100111000101101')).to.equal('%E4%B8%AD');
	});

	it('converts Chinese text with GB2312ToUTF8 without eval', () => {
		expect(GB2312UTF8.GB2312ToUTF8('中')).to.equal('%E4%B8%AD');
	});
});
