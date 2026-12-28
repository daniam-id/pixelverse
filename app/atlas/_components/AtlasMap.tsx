import Link from 'next/link';
import { ATLAS_SECTIONS, type AtlasSectionId } from '@/content/atlas';
import { AtlasGlyph } from './AtlasGlyph';

/**
 * The Atlas's left page: a hand-drawn chart of the Close Archipelago and the index
 * of the five rooms. Each room lights the place on the map it comes from —
 * Profile is Origin Village, Skills is Skill Sanctuary, Projects is Project Kingdom,
 * Experience is the road between them, Contact is the Gate Islet.
 */
const SPOT: Record<AtlasSectionId | 'cover' | 'journal', string> = {
  cover: 'none',
  profile: 'village',
  skills: 'sanctuary',
  projects: 'kingdom',
  experience: 'road',
  contact: 'gate',
  journal: 'road',
};

export function AtlasMap({ active }: { active: AtlasSectionId | 'cover' | 'journal' }) {
  const spot = SPOT[active];
  return (
    <div className="atlas-map-wrap">
      <figure className="atlas-map">
        <svg
          viewBox="0 0 560 600"
          role="img"
          aria-label="Chart of the Close Archipelago: Hearthspire main island with Origin Village to the south, Skill Sanctuary on the east cliff, Project Kingdom on the north plateau and Journey Tower at the summit, with the Gate Islet west, the Workshop Islet east and the Archive Islet north-east."
        >
          {/* star-chart lines to the satellites */}
          <g className="map-chart-lines">
            <path d="M486 96 L412 150" pathLength={1} />
            <path d="M496 332 L398 332" pathLength={1} />
            <path d="M72 250 L146 288" pathLength={1} />
            <path d="M486 96 C 520 40 520 36 540 18" pathLength={1} />
            <path d="M72 250 C 36 250 30 210 22 170" pathLength={1} />
          </g>
          <g className="map-stars">
            <circle cx="540" cy="18" r="2.2" />
            <circle cx="22" cy="170" r="2.2" />
            <circle cx="548" cy="120" r="1.4" />
            <circle cx="30" cy="60" r="1.4" />
            <circle cx="200" cy="46" r="1.6" />
            <circle cx="440" cy="560" r="1.6" />
            <circle cx="120" cy="540" r="1.2" />
          </g>

          {/* distant isles */}
          <g className="map-far">
            <path d="M96 106 C 104 92 132 90 142 100 C 150 110 136 122 112 120 C 100 119 92 114 96 106 Z" />
            <path d="M470 506 C 478 492 506 490 516 500 C 524 510 510 522 486 520 C 474 519 466 514 470 506 Z" />
            <path d="M32 430 C 40 418 64 416 72 424 C 80 432 68 444 46 443 C 36 442 28 438 32 430 Z" />
          </g>

          {/* cloud sea */}
          <g className="map-clouds">
            <path d="M18 560 C 48 548 74 566 104 558 C 134 550 160 570 190 562 C 220 554 246 574 276 566" />
            <path d="M300 578 C 330 566 356 584 386 576 C 416 568 442 588 472 580 C 502 572 526 590 552 582" />
            <path d="M60 60 C 76 50 96 62 116 56 C 132 51 146 60 162 56" />
            <path d="M420 568 C 440 560 456 570 476 564" />
          </g>

          {/* main island */}
          <g className="map-island">
            <path
              className="map-shore"
              d="M170 434 C 138 422 132 384 148 356 C 130 326 138 292 168 280 C 162 248 184 218 218 218 C 226 184 260 164 296 170 C 320 144 364 140 392 162 C 426 156 456 182 448 218 C 472 236 472 272 446 286 C 450 320 428 346 398 346 C 392 376 364 394 336 388 C 324 416 288 434 260 428 C 234 444 198 448 170 434 Z"
            />
            <path className="map-plateau" d="M244 224 C 250 196 280 180 312 184 C 340 170 374 178 388 200 C 402 222 392 250 362 256 C 334 276 300 274 280 256 C 260 248 246 238 244 224 Z" />
            <path className="map-terrace" d="M354 342 C 354 320 374 304 398 306 C 422 308 438 324 436 344 C 434 364 414 378 392 378 C 368 378 354 362 354 342 Z" />
          </g>

          {/* stream and the road */}
          <g className="map-water">
            <path d="M398 356 C 378 372 356 380 330 388 C 300 398 268 398 246 412 C 226 424 208 436 190 452 C 176 464 168 478 166 494" pathLength={1} />
            <path d="M398 356 C 414 372 430 384 448 396" pathLength={1} />
          </g>
          <g className="map-road">
            <path
              d="M256 392 C 276 380 296 372 312 356 C 330 338 348 330 366 334 C 384 338 400 330 404 312 C 410 288 356 262 332 258 C 320 256 318 236 320 222"
              pathLength={1}
            />
            <path d="M320 222 C 316 210 314 198 300 190" pathLength={1} />
          </g>

          {/* landmarks */}
          <g className={`map-spot map-spot-village${spot === 'village' ? ' is-active' : ''}`}>
            <circle className="map-halo" cx="252" cy="406" r="30" />
            <g className="map-icon">
              <path d="M234 414 H250 V402 H234 Z" />
              <path d="M230 402 L242 393 L254 402 Z" />
              <path d="M254 416 H270 V406 H254 Z" />
              <path d="M250 406 L262 398 L274 406 Z" />
            </g>
            <text x="252" y="438" textAnchor="middle">
              Origin Village
            </text>
          </g>

          <g className={`map-spot map-spot-sanctuary${spot === 'sanctuary' ? ' is-active' : ''}`}>
            <circle className="map-halo" cx="394" cy="342" r="30" />
            <g className="map-icon">
              <circle cx="394" cy="342" r="11" />
              <circle cx="394" cy="342" r="2.6" className="map-dot" />
              {[0, 60, 120, 180, 240, 300].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                return <rect key={deg} x={394 + Math.cos(rad) * 17 - 1.6} y={342 + Math.sin(rad) * 17 - 1.6} width="3.2" height="3.2" />;
              })}
            </g>
            <text x="394" y="384" textAnchor="middle">
              Skill Sanctuary
            </text>
          </g>

          <g className={`map-spot map-spot-kingdom${spot === 'kingdom' ? ' is-active' : ''}`}>
            <circle className="map-halo" cx="316" cy="204" r="34" />
            <g className="map-icon">
              <path d="M292 218 H310 V196 H292 Z" />
              <path d="M322 218 H340 V196 H322 Z" />
              <path d="M308 218 V206 H324 V218" />
              <path d="M286 196 L301 186 L316 196 L331 186 L346 196" />
              <rect x="298" y="182" width="3.2" height="6" className="map-dot" />
              <rect x="333" y="182" width="3.2" height="6" className="map-dot" />
            </g>
            <text x="316" y="158" textAnchor="middle">
              Project Kingdom
            </text>
          </g>

          <g className={`map-spot map-spot-tower${spot === 'kingdom' ? ' is-active' : ''}`}>
            <g className="map-icon map-tower">
              <path d="M404 168 H416 V148 H404 Z" />
              <path d="M400 148 L410 130 L420 148 Z" />
              <path d="M408 128 H412 V120 H408 Z" />
              <rect x="406.4" y="152" width="3.2" height="5" className="map-dot" />
            </g>
            <text x="396" y="124" textAnchor="end">
              Journey Tower
            </text>
          </g>

          <g className={`map-spot map-spot-road${spot === 'road' ? ' is-active' : ''}`}>
            <circle className="map-halo" cx="344" cy="292" r="18" />
            <rect x="338" y="286" width="12" height="12" className="map-marker" />
            <text x="344" y="316" textAnchor="middle">
              The road
            </text>
          </g>

          {/* satellites */}
          <g className={`map-isl ${spot === 'gate' ? ' is-active' : ''}`}>
            <path className="map-shore" d="M46 256 C 52 238 78 230 94 240 C 110 250 104 272 84 278 C 62 284 42 276 46 256 Z" />
            <g className="map-icon">
              <path d="M60 266 V246 H68 V266 Z" />
              <path d="M80 266 V246 H88 V266 Z" />
              <path d="M60 246 C 66 232 82 232 88 246" className="map-arch" />
              <circle cx="74" cy="256" r="4" className="map-glow" />
            </g>
            <text x="70" y="300" textAnchor="middle">
              Gate Islet
            </text>
          </g>

          <g className="map-isl" transform="translate(16 0)">
            <path className="map-shore" d="M468 330 C 474 316 498 312 512 320 C 526 328 522 346 502 352 C 482 356 464 348 468 330 Z" />
            <g className="map-icon">
              <path d="M480 336 V322 H492 V336 Z" />
              <path d="M492 336 V322 H504 V336 Z" />
              <path d="M478 342 H506" className="map-arch" />
              <circle cx="492" cy="352" r="5" className="map-glow" />
            </g>
            <text x="492" y="378" textAnchor="middle">
              Workshop Islet
            </text>
          </g>

          <g className="map-isl">
            <path className="map-shore" d="M462 100 C 468 84 494 80 508 90 C 520 100 514 118 492 122 C 472 126 456 118 462 100 Z" />
            <g className="map-icon">
              <path d="M474 110 V94 H490 V110 Z" />
              <path d="M490 110 V94 H506 V110 Z" />
            </g>
            <text x="486" y="144" textAnchor="middle">
              Archive Islet
            </text>
          </g>

          {/* compass rose */}
          <g className="map-rose" transform="translate(58 520)">
            <circle r="26" />
            <path d="M0 -24 L5 -5 L24 0 L5 5 L0 24 L-5 5 L-24 0 L-5 -5 Z" />
            <path d="M0 -12 L3.2 -3.2 L12 0 L3.2 3.2 L0 12 L-3.2 3.2 L-12 0 L-3.2 -3.2 Z" className="map-dot" />
            <text x="0" y="-32" textAnchor="middle">
              N
            </text>
          </g>

          <text className="map-caption" x="520" y="590" textAnchor="end">
            Hearthspire · the Close Archipelago
          </text>
        </svg>
        <figcaption className="atlas-visually-hidden">
          Map of the Close Archipelago. Origin Village is the Profile, Skill Sanctuary the Skills, Project Kingdom the Projects, the road
          between them the Experience, and the Gate Islet the Contact room.
        </figcaption>
      </figure>

      <nav className="atlas-index" aria-label="Atlas index">
        <p className="atlas-index-head">Index</p>
        <ol>
          {ATLAS_SECTIONS.map((section) => (
            <li key={section.id}>
              <Link
                href={section.href}
                className={active === section.id ? 'is-current' : undefined}
                aria-current={active === section.id ? 'page' : undefined}
              >
                <AtlasGlyph icon={section.icon} size={20} />
                <span className="atlas-index-numeral">{section.numeral}</span>
                <span className="atlas-index-label">{section.label}</span>
                <span className="atlas-index-blurb">{section.blurb}</span>
              </Link>
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}
