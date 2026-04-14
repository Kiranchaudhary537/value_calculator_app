import yahooFinance from 'yahoo-finance2';
async function test() {
  console.log(await yahooFinance.quote('AAPL'));
}
test();
