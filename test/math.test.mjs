import test from 'node:test';
import assert from 'node:assert/strict';
import { compare, convert, costFactor, parseRates } from '../public/math.mjs';
const rates = {usd:33.04, cad:23.28};
const us = {price:98,tax:10.55,fee:1.5,discount:10,extra:5};
const ca = {price:118,tax:12,fee:1.5,discount:0,extra:0};
const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-8, [a,b].join(' != '));
test('round trip across all three currencies', () => {
  for (const from of ['USD','CAD','TWD']) for (const to of ['USD','CAD','TWD']) {
    near(convert(convert(100,from,to,rates),to,from,rates),100);
  }
});
test('sequential discounts, tax and card fee', () => {
  near(costFactor(us),.9*.95*1.1055*1.015);
  near(compare(us,ca,rates).caTotal,118*1.12*1.015*23.28);
});
test('both break-even prices reproduce the other total', () => {
  const result = compare(us,ca,rates);
  near(compare({...us,price:result.usLimit},ca,rates).usTotal,result.caTotal);
  near(compare(us,{...ca,price:result.caLimit},rates).caTotal,result.usTotal);
});
test('one price, zero price and full discounts', () => {
  const result = compare({...us,price:null},{...ca,price:0},rates);
  assert.equal(result.usLimit,0);
  assert.equal(result.caLimit,null);
  assert.equal(compare({...us,discount:100},ca,rates).usLimit,null);
});
test('reference rates are inverted, dated and validated', () => {
  const rows = [{base:'TWD',quote:'USD',rate:.03,date:'2026-11-27'},{base:'TWD',quote:'CAD',rate:.04,date:'2026-11-26'}];
  const parsed = parseRates(rows);
  near(parsed.usd, 1/.03);
  near(parsed.cad,25);
  assert.equal(parsed.cadDate,'2026-11-26');
  assert.throws(() => parseRates(rows.slice(0,1)));
  assert.throws(() => parseRates([{...rows[0],rate:0},rows[1]]));
});