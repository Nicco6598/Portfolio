export interface Project {
  id: string;
  index: string;
  name: string;
  tagline: string;
  role: string;
  date: string;
  tags: string[];
  description: string;
  impact: string;
  imageUrl?: string;
  imageAlt?: string;
  liveUrl?: string;
  githubUrl?: string;
  features?: string[];
  outcomes?: string[];
}

export const projects: Project[] = [
  {
    id: '01',
    index: '01',
    name: 'Quantara',
    tagline: 'Mission-critical operations OS for railway infrastructure',
    role: 'CEO & Product Engineer',
    date: '2026',
    tags: ['Rust', 'Tauri', 'TypeScript', 'SQLite'],
    description:
      'Quantara is the flagship product of Semantics. Built alongside field engineers on live railway sites, it unifies progress tracking (SAL), costs, technical documentation, and team accountability into a single operational command system — eliminating the fragmented spreadsheets and email chains that put critical infrastructure projects at risk.',
    impact:
      'From first commit to 4 live railway sites in eight months, built by a founder who sits with the site accountants and ships with a fleet of AI agents behind strict quality gates.',
    imageUrl: '/assets/projects/quantara.jpg',
    imageAlt: 'Railway junction cutting through monumental concrete',
    liveUrl: 'https://semantics-nu.vercel.app/products/quantara',
    features: [
      'Local-first: the numbers live in SQLite on the desktop and are computed in Rust, balanced to the cent against golden fixtures',
      'Margin per tariff item, straight from invoices (actual cost) and delivery notes (committed cost)',
      'Append-only audit and an exclusive lock on every SAL: no silent merges, no last-write-wins',
      'Works offline for three days on a site with no signal, then syncs 38 tables to the cloud in real time',
      'AI explains the control findings; it never certifies a number'
    ],
    outcomes: [
      'Running in production across 4 active railway construction sites.',
      'Replaced fragmented spreadsheet-and-email reporting with one shared source of truth.',
      'Every site verification carries a permanent author trail — reviews start from verified data, never memory.',
      '516 test files and 146 tagged releases: shipped every two days on average since April 2026.'
    ],
  },
  {
    id: '02',
    index: '02',
    name: 'Halion',
    tagline: 'Zero-custody treasury intelligence for institutional on-chain capital',
    role: 'Full-Stack Developer',
    date: '2026',
    tags: ['Next.js', 'TypeScript', 'Web3', 'SaaS'],
    description:
      'Halion transforms raw blockchain activity and stablecoin flows into an executive operating view for on-chain treasury teams. Authentication is strictly wallet-native and the architecture never touches custody: it indexes the chain, filters out noise, and surfaces the exact movements that require capital decisions.',
    impact:
      'A treasury team sees every wallet and stablecoin position in one live view, without handing over a single key: Halion reads the chain and never holds custody.',
    imageUrl: '/assets/projects/halion.jpg',
    imageAlt: 'Concentric black metal rings threaded by a reflective cable',
    features: [
      'Wallet and stablecoin monitoring with alert digests',
      'Sign-in with any wallet, no keys stored anywhere',
      'Zero-custody architecture end to end',
      'Custom dashboard system built with Tailwind CSS'
    ],
    outcomes: [
      'Turned raw activity across many wallets into a short list of movements that need a capital decision.',
      'Zero custody by design: read-only access to the chain, sign-in with a wallet, no private keys stored anywhere.'
    ],
  },
  {
    id: '04',
    index: '04',
    name: 'Scandellari',
    tagline: 'Digital flagship for 50 years of heavy railway engineering',
    role: 'Full-Stack Developer',
    date: '2025',
    tags: ['React', 'TypeScript', 'Node.js', 'Express'],
    description:
      'Scandellari carried five decades of heavy railway engineering with almost no digital footprint. I architected a fast, authoritative digital flagship around their track capabilities, industrial certifications, and project history. Working directly with their engineers on site revealed the operational friction that later led me to found Semantics and build Quantara.',
    impact:
      'Fifty years of electrified-track work, certifications and projects, made clear enough to earn trust in a tender. Their railway sites are where Quantara began.',
    imageUrl: '/assets/projects/scandellari.jpg',
    imageAlt: 'Railway worker walking along electrified tracks at dawn',
    liveUrl: 'https://scandellarigiacintosnc.it/',
    features: [
      'Responsive layout built for both office and site use',
      'Service architecture mapped to how clients actually buy',
      'Certifications and company history presented upfront',
      'Contact form backed by a Node/Express service'
    ],
    outcomes: [
      'Certifications, capabilities and project history up front, written for the people who read tenders.',
      'Time on their sites showed me the problem that Semantics and Quantara now solve.'
    ],
  },
  {
    id: '10',
    index: '10',
    name: 'Bombyx Menu',
    tagline: 'Tactile digital tasting menu engineered for peak-hour hospitality',
    role: 'Lead Developer',
    date: '2024',
    tags: ['React', 'TypeScript'],
    description:
      'Bombyx wanted to move their craft cocktail program off paper without turning the table experience into a slow PDF or a gimmick. I built a lightweight, mobile-first tasting menu with curated photography, food-pairing architecture, and instant live updates — engineered to stay instantaneous under weak venue Wi-Fi and peak-hour traffic.',
    impact:
      'Turned a paper cocktail list into a menu guests open at the table, built to stay quick in dim light and on weak venue signal.',
    imageUrl: '/assets/projects/bombyx-menu.jpg',
    imageAlt: 'Cocktail glass and aqua silk ribbon on a dark stone bar',
    liveUrl: 'https://bombyx-menu.vercel.app/',
    githubUrl: 'https://github.com/Nicco6598/bombyx-menu',
    features: [
      'Mobile-first layout tuned for table-side browsing',
      'Rich drink pages with pairing suggestions',
      'Instant content updates, no reprint cycle',
      'Lightweight build for spotty venue Wi-Fi'
    ],
    outcomes: [
      'Seasonal changes go live the moment they are saved. No reprints.',
      'Every drink has its own page with photography and pairing notes, light enough for patchy venue Wi-Fi.'
    ],
  },
];

