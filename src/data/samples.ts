import type { FeedSource } from '../types'

const sampleA = `<!-- feed: r3motors.com/inventory | captured by collector-v3 -->
<article class="listing-card" data-listing-id="R3-993-0412">
  <div class="listing-header">
    <h1 class="lot-title">1996 Porsche 911 Turbo (993)</h1>
    <span class="listing-type">Dealer Asking</span>
  </div>
  <div class="vitals">
    <span class="vin-code" data-vin="WP0AC2998TS375599">VIN: WP0AC2998TS375599</span>
    <span class="stock">Stock # R3-993-0412</span>
  </div>
  <div class="price-block">
    <div class="dealer-price-tag">$219,500</div>
    <span class="price-note">Asking price &mdash; financing available</span>
  </div>
  <ul class="spec-list">
    <li class="spec-row"><span class="label">Mileage</span><span class="value">28,400 miles</span></li>
    <li class="spec-row"><span class="label">Transmission</span><span class="value">6-Speed Manual</span></li>
    <li class="spec-row"><span class="label">Exterior Color</span><span class="value">Arena Red Metallic</span></li>
    <li class="spec-row"><span class="label">Engine</span><span class="value">Twin-Turbo 3.6L Flat-Six</span></li>
    <li class="spec-row"><span class="label">Drivetrain</span><span class="value">All-Wheel Drive</span></li>
  </ul>
  <p class="dealer-notes">Arena Red Metallic over Classic Grey leather. Numbers-matching twin-turbo 3.6L flat-six and 6-speed manual transaxle. 28,400 documented miles. Clean CARFAX, books and stamped service book included.</p>
</article>`

const driftA = `<!-- feed: r3motors.com/inventory | DOM v2 rollout (2026-11-28) -->
<div data-listing-v2="R3-993-0412" class="v2-shell">
  <header class="vehicle-heading-new">
    <span class="vh-eyebrow">Pre-Owned Inventory</span>
    <h2 class="vh-primary">1996 Porsche 911 Turbo (993)</h2>
    <span class="vh-badge">Dealer Asking</span>
  </header>
  <section class="v2-price">
    <div data-v2-pricing="ask">$219,500</div>
    <small>Asking price &middot; financing available</small>
  </section>
  <table class="v2-specs">
    <tr><th>VIN</th><td><span data-v2-vin="true">WP0AC2998TS375599</span></td></tr>
    <tr><th>Lot</th><td>#0412</td></tr>
    <tr><th>Mileage</th><td>28,400 miles</td></tr>
    <tr><th>Transmission</th><td>6-Speed Manual</td></tr>
    <tr><th>Exterior Color</th><td>Arena Red Metallic</td></tr>
    <tr><th>Engine</th><td>Twin-Turbo 3.6L Flat-Six</td></tr>
  </table>
  <div data-v2-notes="true">Numbers-matching twin-turbo 3.6L flat-six and 6-speed manual transaxle. 28,400 documented miles. Clean CARFAX.</div>
</div>`

const sampleB = `<!-- feed: broadarrow.auctions/lots | lot JSON embedded in legacy VDP -->
<article class="listing-card auction-card" data-lot="BA-2214-0088">
  <div class="listing-header">
    <h1 class="lot-title">1991 Acura NSX Coupe</h1>
    <span class="listing-type">Auction Estimate</span>
  </div>
  <div class="vitals">
    <span class="vin-code" data-vin="JH4NA1150MT000832">VIN: JH4NA1150MT000832</span>
    <span class="lot-number">Lot #88</span>
  </div>
  <div class="price-block">
    <div class="lot-estimate">$95,000 - $115,000</div>
    <span class="price-note">Hammer estimate, no reserve</span>
  </div>
  <ul class="spec-list">
    <li class="spec-row"><span class="label">Mileage</span><span class="value">41,250 miles</span></li>
    <li class="spec-row"><span class="label">Transmission</span><span class="value">5-Speed Manual</span></li>
    <li class="spec-row"><span class="label">Exterior Color</span><span class="value">Formula Red</span></li>
    <li class="spec-row"><span class="label">Engine</span><span class="value">3.0L VTEC V6</span></li>
  </ul>
  <p class="dealer-notes">Formula Red over black leather. Numbers-matching 3.0L VTEC V6 and 5-speed manual. Timing belt and water pump serviced in 2024. Offered with service records and original window sticker.</p>
</article>`

const driftB = `<!-- feed: broadarrow.auctions/lots | lot JSON embedded in legacy VDP -->
<div data-lot-v2="BA-2214-0088" class="lot-shell">
  <header class="vehicle-heading-new">
    <h1>1991 Acura NSX Coupe</h1>
    <em class="vh-badge">Auction Estimate</em>
  </header>
  <aside class="v2-price">
    <div data-v2-pricing="estimate">$95,000 - $115,000</div>
    <small>Hammer estimate, no reserve</small>
  </aside>
  <table class="v2-specs">
    <tr><th>VIN</th><td><span data-v2-vin="true">JH4NA1150MT000832</span></td></tr>
    <tr><th>Lot</th><td>#88</td></tr>
    <tr><th>Mileage</th><td>41,250 miles</td></tr>
    <tr><th>Gearbox</th><td>5-Speed Manual</td></tr>
    <tr><th>Paint</th><td>Formula Red</td></tr>
    <tr><th>Engine</th><td>3.0L VTEC V6</td></tr>
  </table>
  <div data-v2-notes="true">Numbers-matching 3.0L VTEC V6 and 5-speed manual. Timing belt and water pump serviced in 2024.</div>
</div>`

const sampleC = `<!-- feed: rm-sothebys.com/lots | pre-1981 chassis lot -->
<article class="auction-lot" data-lot="RM-1969-0142">
  <div class="listing-header">
    <h1 class="lot-title">1969 Porsche 911S 2.0 Coupe</h1>
    <span class="listing-type">Auction Result</span>
  </div>
  <div class="vitals">
    <span class="chassis-code" data-chassis="119300542">Chassis #119300542</span>
    <span class="lot-number">Lot #142</span>
  </div>
  <div class="price-block">
    <div class="lot-estimate">$185,000</div>
    <span class="price-note">Sold at auction &middot; 12 Jan 2025</span>
  </div>
  <ul class="spec-list">
    <li class="spec-row"><span class="label">Mileage</span><span class="value">68,900 miles</span></li>
    <li class="spec-row"><span class="label">Transmission</span><span class="value">5-Speed Manual</span></li>
    <li class="spec-row"><span class="label">Exterior Color</span><span class="value">Bahama Yellow</span></li>
    <li class="spec-row"><span class="label">Engine</span><span class="value">2.0L Flat-Six, Mechanical Fuel Injection</span></li>
  </ul>
  <p class="dealer-notes">Bahama Yellow over black leatherette. Matching numbers per Porsche Certificate of Authenticity. Mechanical fuel injection. Chassis 119300542 is a 1969 911S 2.0 coupe delivered new to Germany. Auction Lot #142.</p>
</article>`

const driftC = `<!-- feed: rm-sothebys.com/lots | lot template v3 -->
<div data-chassis-v3="RM-1969-0142" class="rm-shell">
  <header class="vehicle-heading-new">
    <h2>1969 Porsche 911S 2.0 Coupe</h2>
    <span>Bahama Yellow</span>
  </header>
  <div data-v2-pricing="result">$185,000</div>
  <table class="v2-specs">
    <tr><th>Chassis No.</th><td><span data-v2-chassis="true">119300542</span></td></tr>
    <tr><th>Lot</th><td>Lot #142</td></tr>
    <tr><th>Mileage</th><td>68,900 miles</td></tr>
    <tr><th>Transmission</th><td>5-Speed Manual</td></tr>
    <tr><th>Engine</th><td>2.0L Flat-Six, Mechanical Fuel Injection</td></tr>
  </table>
  <div data-v2-notes="true">Matching numbers per Porsche Certificate of Authenticity. Mechanical fuel injection. Auction Lot #142.</div>
</div>`

const sampleD = `<!-- Paste ANY 17-digit VIN or messy dealer HTML below, then press Run Pipeline -->
<div class="vdp__shell" data-vin="1FA6P8CF2J5100001">
  <div class="vdp__title">2018 Ford Mustang GT Coupe</div>
  <p class="vdp__price">$42,900 <sup>ask</sup></p>
  <div class="vdp__facts">
    <div><b>Miles</b> 12,850 mi</div>
    <div><b>Gearbox</b> 6-Speed Manual</div>
    <div><b>Paint</b> Shadow Black</div>
    <div><b>Engine</b> 5.0L Coyote V8</div>
    <div><b>Drivetrain</b> Rear-Wheel Drive</div>
  </div>
  <p>One-owner, accident-free. Bang &amp; Olufsen audio. Documentation and two keys included.</p>
</div>`

const driftD = `<!-- self-heal preview of an arbitrary dealer template -->
<section data-vdp="2.0" data-v2-vin="1FA6P8CF2J5100001">
  <header class="vehicle-heading-new"><span>2018 Ford Mustang GT Coupe</span></header>
  <div data-v2-pricing="ask">$42,900</div>
  <table class="v2-specs">
    <tr><th>Mileage</th><td>12,850 miles</td></tr>
    <tr><th>Transmission</th><td>6-Speed Manual</td></tr>
    <tr><th>Exterior Color</th><td>Shadow Black</td></tr>
    <tr><th>Engine</th><td>5.0L Coyote V8</td></tr>
  </table>
</section>`

export const FEEDS: FeedSource[] = [
  {
    id: 'modern-993',
    code: 'A',
    label: 'Modern Collector',
    vehicle: '1996 Porsche 911 Turbo (993)',
    provider: 'r3motors.com',
    channel: 'Dealer',
    identifierKind: 'VIN-17',
    identifierPreview: 'WP0AC2998TS375599',
    html: sampleA,
    driftHtml: driftA,
    accent: 'amber',
  },
  {
    id: 'auction-nsx',
    code: 'B',
    label: 'Auction Lot',
    vehicle: '1991 Acura NSX Coupe',
    provider: 'broadarrow.auctions',
    channel: 'Auction',
    identifierKind: 'VIN-17',
    identifierPreview: 'JH4NA1150MT000832',
    html: sampleB,
    driftHtml: driftB,
    accent: 'emerald',
  },
  {
    id: 'classic-911s',
    code: 'C',
    label: 'Pre-1981 Classic',
    vehicle: '1969 Porsche 911S 2.0 Coupe',
    provider: 'rm-sothebys.com',
    channel: 'Auction',
    identifierKind: 'CHASSIS',
    identifierPreview: '119300542',
    html: sampleC,
    driftHtml: driftC,
    accent: 'sky',
  },
  {
    id: 'custom',
    code: 'D',
    label: 'Custom Payload',
    vehicle: 'Paste any VIN / raw HTML',
    provider: 'engineer paste buffer',
    channel: 'Custom',
    identifierKind: 'AUTO',
    identifierPreview: '1FA6P8CF2J5100001',
    html: sampleD,
    driftHtml: driftD,
    accent: 'zinc',
  },
]
