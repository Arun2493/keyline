/** Companies and funds that many people follow, to find them by name. Any other symbol can be typed as well. */
const LIST = `AAPL|Apple;MSFT|Microsoft;NVDA|Nvidia;GOOGL|Alphabet, Google;AMZN|Amazon;META|Meta, Facebook;TSLA|Tesla;AVGO|Broadcom;TSM|TSMC, Taiwan Semiconductor;BRK-B|Berkshire Hathaway;LLY|Eli Lilly;JPM|JPMorgan Chase;WMT|Walmart;V|Visa;MA|Mastercard;ORCL|Oracle;XOM|Exxon Mobil;NFLX|Netflix;COST|Costco;JNJ|Johnson & Johnson;HD|Home Depot;PG|Procter & Gamble;ABBV|AbbVie;BAC|Bank of America;KO|Coca-Cola;PEP|PepsiCo;PLTR|Palantir;CRM|Salesforce;CVX|Chevron;AMD|AMD;CSCO|Cisco;IBM|IBM;GE|GE Aerospace;MCD|McDonald's;DIS|Disney;NKE|Nike;UBER|Uber;ABNB|Airbnb;SHOP|Shopify;SPOT|Spotify;PYPL|PayPal;COIN|Coinbase;HOOD|Robinhood;SNOW|Snowflake;CRWD|CrowdStrike;PANW|Palo Alto Networks;NOW|ServiceNow;ADBE|Adobe;INTU|Intuit;GS|Goldman Sachs;MS|Morgan Stanley;WFC|Wells Fargo;C|Citigroup;AXP|American Express;BLK|BlackRock;UNH|UnitedHealth;PFE|Pfizer;MRK|Merck;MRNA|Moderna;TMO|Thermo Fisher;CAT|Caterpillar;DE|Deere;BA|Boeing;LMT|Lockheed Martin;RTX|RTX, Raytheon;NOC|Northrop Grumman;GD|General Dynamics;F|Ford;GM|General Motors;RIVN|Rivian;DAL|Delta Air Lines;UAL|United Airlines;FDX|FedEx;UPS|UPS;T|AT&T;VZ|Verizon;TMUS|T-Mobile US;SBUX|Starbucks;TGT|Target;LOW|Lowe's;PM|Philip Morris;MO|Altria;NEE|NextEra Energy;O|Realty Income;
LRCX|Lam Research;AMAT|Applied Materials;KLAC|KLA;ASML|ASML;ASM.AS|ASM International;8035.T|Tokyo Electron;MU|Micron;INTC|Intel;QCOM|Qualcomm;TXN|Texas Instruments;ADI|Analog Devices;NXPI|NXP;ON|onsemi;MRVL|Marvell;ARM|Arm;MCHP|Microchip;GFS|GlobalFoundries;UMC|UMC;TER|Teradyne;ENTG|Entegris;MKSI|MKS;ONTO|Onto Innovation;CAMT|Camtek;NVMI|Nova;ACLS|Axcelis;AMKR|Amkor;UCTT|Ultra Clean;ICHR|Ichor;COHR|Coherent;LITE|Lumentum;SMCI|Supermicro;WDC|Western Digital;SNDK|Sandisk;STX|Seagate;6857.T|Advantest;6146.T|Disco;7735.T|Screen;BESI.AS|BE Semiconductor;
SPY|S&P 500 fund, SPDR;VOO|S&P 500 fund, Vanguard;IVV|S&P 500 fund, iShares;QQQ|Nasdaq 100 fund, Invesco;VTI|Total US market fund, Vanguard;VT|World fund, Vanguard;VXUS|World without US fund, Vanguard;DIA|Dow Jones fund, SPDR;IWM|Russell 2000 fund, iShares;SCHD|Dividend fund, Schwab;VYM|Dividend fund, Vanguard;JEPI|Income fund, JPMorgan;JEPQ|Nasdaq income fund, JPMorgan;SMH|Chip fund, VanEck;SOXX|Chip fund, iShares;XLE|Energy fund, SPDR;XLF|Bank fund, SPDR;GLD|Gold fund, SPDR;SLV|Silver fund, iShares;TLT|US government bond fund, iShares;BND|Bond fund, Vanguard;BTC-USD|Bitcoin;ETH-USD|Ethereum;
RELIANCE.NS|Reliance Industries;TCS.NS|Tata Consultancy Services;HDFCBANK.NS|HDFC Bank;ICICIBANK.NS|ICICI Bank;INFY.NS|Infosys;BHARTIARTL.NS|Bharti Airtel;SBIN.NS|State Bank of India;ITC.NS|ITC;LT.NS|Larsen & Toubro;HINDUNILVR.NS|Hindustan Unilever;BAJFINANCE.NS|Bajaj Finance;HCLTECH.NS|HCL Technologies;WIPRO.NS|Wipro;MARUTI.NS|Maruti Suzuki;SUNPHARMA.NS|Sun Pharma;TITAN.NS|Titan;KOTAKBANK.NS|Kotak Mahindra Bank;AXISBANK.NS|Axis Bank;ADANIENT.NS|Adani Enterprises;ADANIPORTS.NS|Adani Ports;TATASTEEL.NS|Tata Steel;ASIANPAINT.NS|Asian Paints;NTPC.NS|NTPC;ONGC.NS|ONGC;COALINDIA.NS|Coal India;HAL.NS|Hindustan Aeronautics;BEL.NS|Bharat Electronics;DIXON.NS|Dixon Technologies;FEDERALBNK.NS|Federal Bank;MUTHOOTFIN.NS|Muthoot Finance;
SAP.DE|SAP;SIE.DE|Siemens;ALV.DE|Allianz;DTE.DE|Deutsche Telekom;VOW3.DE|Volkswagen;BMW.DE|BMW;MBG.DE|Mercedes-Benz;IFX.DE|Infineon;RHM.DE|Rheinmetall;ADS.DE|Adidas;BAS.DE|BASF;BAYN.DE|Bayer;MC.PA|LVMH;OR.PA|L'Oréal;RMS.PA|Hermès;TTE.PA|TotalEnergies;AIR.PA|Airbus;SAN.PA|Sanofi;BNP.PA|BNP Paribas;NESN.SW|Nestlé;NOVN.SW|Novartis;ROG.SW|Roche;UBSG.SW|UBS;SHEL.L|Shell;AZN.L|AstraZeneca;HSBA.L|HSBC;ULVR.L|Unilever;BP.L|BP;RR.L|Rolls-Royce;BA.L|BAE Systems;GSK.L|GSK;NOVO-B.CO|Novo Nordisk;VOLV-B.ST|Volvo;ERIC-B.ST|Ericsson;NOKIA.HE|Nokia;EQNR.OL|Equinor;INGA.AS|ING;ADYEN.AS|Adyen;ENEL.MI|Enel;RACE.MI|Ferrari;ITX.MC|Inditex, Zara;SAN.MC|Banco Santander;
7203.T|Toyota;6758.T|Sony;7974.T|Nintendo;9984.T|SoftBank;8306.T|Mitsubishi UFJ;7267.T|Honda;005930.KS|Samsung Electronics;000660.KS|SK Hynix;005380.KS|Hyundai Motor;0700.HK|Tencent;9988.HK|Alibaba;3690.HK|Meituan;1810.HK|Xiaomi;1211.HK|BYD;0981.HK|SMIC;2330.TW|TSMC, Taipei;2317.TW|Foxconn, Hon Hai;2454.TW|MediaTek;D05.SI|DBS;BHP.AX|BHP;CBA.AX|Commonwealth Bank;CSL.AX|CSL;RY.TO|Royal Bank of Canada;ENB.TO|Enbridge;CNR.TO|Canadian National Railway;PETR4.SA|Petrobras;VALE3.SA|Vale;ITUB4.SA|Itaú;MELI|MercadoLibre;WALMEX.MX|Walmart de México;2222.SR|Saudi Aramco;NPN.JO|Naspers;BABA|Alibaba, New York;PDD|PDD, Temu;NIO|NIO`;

export interface Stock { symbol: string; name: string; also: string }
export const STOCKS: Stock[] = LIST.split(';').map((x) => x.trim()).filter(Boolean).map((x) => { const [symbol, names] = x.split('|'), [name, ...also] = names.split(', '); return { symbol, name, also: also.join(', ') }; });
const BY = new Map(STOCKS.map((s) => [s.symbol, s]));
export const stockOf = (symbol: string): Stock => BY.get(symbol) ?? { symbol, name: symbol, also: '' };
/** Prices of the moment, the chart and the company's own numbers. */
export const stockPage = (symbol: string) => `https://finance.yahoo.com/quote/${encodeURIComponent(symbol)}/`;
const NYSE = new Set('TSM BRK-B LLY JPM V MA ORCL XOM JNJ HD PG ABBV BAC KO CRM CVX IBM GE MCD DIS NKE UBER SPOT SNOW NOW GS MS WFC C AXP BLK UNH PFE MRK TMO CAT DE BA LMT RTX NOC GD F GM DAL FDX UPS T VZ TGT LOW PM MO NEE O ONTO UMC COHR BABA NIO'.split(' ')), ARCA = new Set('SPY VOO IVV VTI VT DIA IWM SCHD VYM JEPI XLE XLF GLD SLV'.split(' '));
const PLACE: Record<string, string> = { NS: 'BSE', BO: 'BSE', DE: 'XETR', PA: 'EURONEXT', AS: 'EURONEXT', BR: 'EURONEXT', LS: 'EURONEXT', SW: 'SIX', L: 'LSE', CO: 'OMXCOP', ST: 'OMXSTO', HE: 'OMXHEX', OL: 'OSL', MI: 'MIL', MC: 'BME', T: 'TSE', KS: 'KRX', KQ: 'KRX', HK: 'HKEX', TW: 'TWSE', TWO: 'TPEX', SI: 'SGX', AX: 'ASX', TO: 'TSX', V: 'TSXV', SA: 'BMFBOVESPA', MX: 'BMV', SR: 'TADAWUL', JO: 'JSE', JK: 'IDX', KL: 'MYX', SS: 'SSE', SZ: 'SZSE', IS: 'BIST', WA: 'GPW' };
/** The same share as TradingView calls it: "NASDAQ:LRCX", "EURONEXT:ASM", "BSE:TCS". */
export function chartSymbol(symbol: string): string {
  const coin = /^([A-Z0-9]+)-USD$/.exec(symbol);
  if (coin) return `CRYPTO:${coin[1]}USD`;
  const [name, end] = symbol.split('.');
  if (end && PLACE[end]) return `${PLACE[end]}:${(end === 'HK' ? name.replace(/^0+/, '') : name).replace(/-/g, '_')}`;
  return NYSE.has(symbol) ? `NYSE:${symbol.replace('-', '.')}` : ARCA.has(symbol) ? `AMEX:${symbol}` : BY.has(symbol) && !end ? `NASDAQ:${symbol}` : symbol.replace('-', '.');
}
/** The chart of the company, at the service that the prices in the web version come from. */
export const chartPage = (symbol: string) => { const s = chartSymbol(symbol); return s.includes(':') ? `https://www.tradingview.com/symbols/${encodeURIComponent(s.replace(':', '-'))}/` : stockPage(symbol); };
/** A symbol as the exchanges write it: "LRCX", "ASM.AS", "BRK-B", "^GSPC", "EURUSD=X". */
export const isSymbol = (t: string) => /^\^?[A-Z0-9]{1,12}(?:[.\-=][A-Z0-9]{1,4})?$/.test(t);

const flat = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function findStocks(word: string, most = 8): Stock[] {
  const w = flat(word.trim());
  if (!w) return [];
  const worth = (s: Stock) => { const y = flat(s.symbol), n = flat(`${s.name} ${s.also}`); return y === w ? 5 : n.startsWith(w) ? 4 : y.startsWith(w) ? 3 : n.includes(` ${w}`) ? 2 : w.length > 2 && n.includes(w) ? 1 : 0; };
  return STOCKS.map((s) => ({ s, n: worth(s) })).filter((x) => x.n).sort((a, b) => b.n - a.n).slice(0, most).map((x) => x.s);
}
const SHORT = /^(visa|target|arm|now|nova|disco|screen|on|nio|bp|ing|titan|shell|o|f|t|c|v)$/i;
/** Whether a story speaks about this company. Names that are also plain words only count with their capital letter in the middle of a sentence. */
export function speaksOf(s: Stock, text: string): boolean {
  if (s.name === s.symbol || / fund$/.test(s.name) || SHORT.test(s.name)) return false;
  const name = s.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[^\\p{L}\\p{N}])${name}(?![\\p{L}\\p{N}])`, 'u').test(text);
}
