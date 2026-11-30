/* THE RENEILWE EXPERIENCE — content layer.
   Every fact here comes from a supplied file: the A4 CV, the Brand Activations
   document, the Clover brief + presentation, The Graduate plan, the social
   profile screenshots, or the approved specification. Nothing is invented.
   Metric status is always one of: ACTUAL | TARGET | ESTIMATE | ILLUSTRATIVE. */
var C = 'assets/character/reneilwe_', G = 'assets/concept-lab/graduate/', K = 'assets/concept-lab/clover/';
window.RM = {
  person: {
    name: 'Reneilwe Moagi',
    email: 'renepeggymoagi@gmail.com',
    location: 'Johannesburg, South Africa',
    linkedin: 'https://www.linkedin.com/in/reneilwe-moagi-747962307/',
    instagram: { handle: '@reneilwe._mm', url: 'https://www.instagram.com/reneilwe._mm/' },
    tiktok: { handle: '@reneilwe_mm', url: 'https://www.tiktok.com/@reneilwe_mm' },
    cv: 'assets/documents/Reneilwe_Moagi_CV.pdf'
  },

  /* CHARACTER LAYER. Phase 1 = supplied 2D character renders, cut out and layered.
     Phase 2 = { type:'glb', src:'…', fallback:'…' } — the container already accepts it. */
  character: {
    /* HYBRID MEDIA PLAN. Every slot has three layers; the best one available wins:
         glb   = rigged 3D model, real-time (pointer turn, drag, named animation clips)
         video = transparent loop ({ webm, mov }); webm = VP9 + alpha, mov = HEVC + alpha for Safari
         poses = 2D pose animation (always present, also the fallback and the reduced-motion view)
       Planned split:  GLB   -> hero, Marketing DNA, contact
                       VIDEO -> editorial, Digital Desk, Concept Lab, Brands in Motion, After Hours
       To switch a layer on, replace null with the file, for example:
         glb:   { src: 'assets/character/reneilwe.gltf.json', clip: 'Idle' }
         video: { webm: 'assets/video/reneilwe_digital_desk.webm', mov: 'assets/video/reneilwe_digital_desk.mov' }
       Clip names may list fallbacks with | (first one found in the file is used), so the site already
       follows the 16 Nov 2026 animation brief (Frame, Reflect, Invite, Nod, Read) and uses today's clips
       until the revised file arrives. Hero gestures play once and settle back into Idle.
       reneilwe.glb (supplied 12 Nov 2026) is live in the three GLB slots. The preview host cannot serve .glb,
       so it loads reneilwe.gltf.json: the same model, repacked as glTF JSON. On your own hosting, point src at reneilwe.glb. No video loops supplied yet. */
    /* Each slot plays through its poses (pose-to-pose animation) on top of a continuous idle motion.
       h = pose height relative to the slot, so a seated pose stays in proportion to a standing one.
       A slot also accepts { type:'video', src, poster } for a transparent loop, or { type:'glb', src, fallback } later. */
    reneilwe_hero:        { type: 'image', glb: { src: 'assets/character/reneilwe.gltf.json', clip: 'Idle', ratio: 0.82, frameMobile: 'threeq', clips: { THINK: 'Think', CREATE: 'Frame|Present', CONNECT: 'Welcome' } }, ar: '349/1260', alt: 'Character render of Reneilwe in a black blazer dress, white shirt and black tie', every: 6400,
                            poses: [{ key: 'THINK', src: C + 'hero.webp' }, { key: 'CREATE', src: C + 'concept_lab.webp' }, { key: 'CONNECT', src: C + 'social.webp' }] },
    /* The five 2D sections: ONE pose each, no timers. The figure is decorative (empty alt); enter = how it first appears:
       'fade' (opacity + 24px), 'rule' (Fashion Pink rule mask), 'crop' (vertical crop). */
    reneilwe_editorial:   { type: 'image', glb: { src: 'assets/character/reneilwe.gltf.json', clip: 'Idle', ratio: 0.9, light: 'dark' }, ar: '366/1320', enter: 'fade', alt: 'Character render of Reneilwe', poses: [{ src: C + 'editorial.webp' }] },
    reneilwe_digital_desk:{ type: 'image', ar: '549/1295', enter: 'rule', poses: [{ src: C + 'digital_desk.webp' }] },
    reneilwe_concept_lab: { type: 'image', ar: '567/890',  enter: 'crop', poses: [{ src: C + 'b_present.webp' }] },
    reneilwe_brands:      { type: 'image', ar: '397/1320', enter: 'rule', poses: [{ src: C + 'brands.webp' }] },
    reneilwe_social:      { type: 'image', ar: '306/840', enter: 'rule', poses: [{ src: C + 'b_kick.webp' }] },
    reneilwe_desk3d:      { type: 'image', glb: { src: 'assets/character/reneilwe.gltf.json', clip: 'Idle', ratio: 0.9, lift: [['RightArm', [0, 0, -0.3]], ['RightForeArm', [0, 0, -2.5]], ['LeftArm', [0, 0, 0.3]], ['LeftForeArm', [0, 0, 2.5]]] }, ar: '349/1100', alt: 'Character render of Reneilwe, gesturing for each stage of the FlexiSolutions project', every: 3600,
                            poses: [{ src: C + 'b_present.webp' }] },
    reneilwe_content:     { type: 'image', glb: { src: 'assets/character/reneilwe.gltf.json', clip: 'Idle', ratio: 0.85, light: 'dark', prop: { bone: 'RightHand', pos: [0, -0.06, 0.02], rot: [0, 0, -0.95], lift: [['RightArm', [0, 0, -0.3]], ['RightForeArm', [0, 0, -2.5]]] } }, ar: '252/893', alt: 'Character render of Reneilwe holding up a phone', every: 3600,
                            poses: [{ src: C + 'b_raise.webp' }] },
    reneilwe_dna:         { type: 'image', glb: { src: 'assets/character/reneilwe.gltf.json', clip: 'Idle', frame: 'half', frameMobile: 'bust', grow: 1.41, ratio: 1.55, sequence: ['Idle', 'Reflect', 'Smile'], lift: [['RightArm', [0, 0, -0.3]], ['RightForeArm', [0, 0, -2.5]], ['LeftArm', [0, 0, 0.3]], ['LeftForeArm', [0, 0, 2.5]]] }, ar: '400/525', alt: 'Character render of Reneilwe, head and shoulders', every: 3400,
                            poses: [{ src: C + 'dna_closing.webp' }] },
    reneilwe_closing:     { type: 'image', glb: { src: 'assets/character/reneilwe.gltf.json', clip: 'Idle', ratio: 0.85, light: 'dark', sequence: ['Idle', 'Invite|Welcome', 'Smile'] }, ar: '400/1251', alt: 'Character render of Reneilwe smiling with hands clasped, then gesturing an invitation', every: 3600,
                            poses: [{ src: C + 'closing.webp' }] }
  },

  /* Hero story: one short sentence per step. */
  story: {
    THINK:   { line: 'Research and insight before the idea.' },
    CREATE:  { line: 'Turning insight into campaigns and experiences.' },
    CONNECT: { line: 'Bringing brands closer to the people they serve.' }
  },
  hero: {
    THINK: ['Research', 'Strategy', 'Insight'],
    CREATE: ['Campaigns', 'Content', 'Brand'],
    CONNECT: ['Digital', 'Social', 'Experience']
  },

  /* 01 DIGITAL DESK — professional work. No screenshots or copy were supplied yet. */
  flexi: {
    questions: [
      'What industries have we actually delivered solutions for?',
      'What business problems do clients approach us with?',
      'What outcomes do clients experience?',
      'What differentiates the team?',
      'What should not be overstated?',
      'What information or visuals would build client trust?'
    ],
    /* Stage 2: findings from Reneilwe's competitor benchmarking deck (Cegeka as the upper benchmark). Text is from the deck. */
    bench: [
      { tab: 'Search visibility', img: 'assets/flexi/bench-search.webp', alt: 'Slide extract: Cegeka’s Services and Solutions menus',
        insight: 'Cegeka achieves high search visibility through clear service segmentation (solutions and services) and consistent messaging leveraging the Power Platform.',
        apply: 'Use Cegeka’s digital presence as a benchmark to improve structure and clarity, while maintaining FlexiSolutions’ specialisation.' },
      { tab: 'Enterprise communication', img: 'assets/flexi/bench-enterprise.webp', alt: 'Slide extract: Cegeka’s customer success stories page',
        insight: 'The website communicates maturity and enterprise capability through structured content and storytelling.',
        apply: 'Bring the same structure to how FlexiSolutions presents its services and proof, without claiming enterprise-level scope.' },
      { tab: 'Case study storytelling', img: 'assets/flexi/bench-cases.webp', alt: 'Slide extract: a Cegeka client success story with key challenges and results',
        insight: 'The case study follows a clear, human-centred narrative: real operational challenges, the solution in simple terms, then measurable outcomes. Technology supports the story but does not dominate it.',
        apply: 'Structure case studies around client challenges, practical Power Platform solutions and clear business improvements, using customer quotes, visuals and outcome-focused results.' },
      { tab: 'Industry listing', img: 'assets/flexi/bench-industries.webp', alt: 'Slide extract: Cegeka’s industries page, listing sectors from energy to telecom',
        insight: 'Listing industries strengthens credibility and search visibility. Buyers often search with industry terms combined with solutions, such as “Power Platform for healthcare” or “Power BI for manufacturing”.',
        apply: 'Introduce a focused list of industries aligned to existing Power Apps, Power Automate and Power BI solutions.',
        points: ['Improve SEO through industry-specific keywords', 'Increase relevance during online research', 'Help prospects quickly identify fit', 'Enable more targeted case studies and content'] }
    ],
    stages: ['Identify', 'Benchmark', 'Discover', 'Strategise', 'Write', 'Build'],
    /* the 3D figure in the Digital Desk header: one gesture per stage (clip name, and whether both hands lift) */
    guide: [['Think', false], ['Think', false], ['Present', false], ['Think', false], ['Present', false], ['Welcome', false]],
    /* banter for the double act in the header: the 3D figure plays "the AI", the seated cut-out is Reneilwe at work. Playful copy, not claims. */
    banter: [
      ['I made the website. You\u2019re welcome.', 'It reads like a robot wrote it. Sit down.'],
      ['I can compare every company on the internet.', 'I only need the ones that matter.'],
      ['I already know what customers want.', 'Did you ask anyone? I did.'],
      ['Shall I add more buzzwords?', 'Fewer. Much fewer.'],
      ['Leveraging synergistic low-code paradigms\u2026', 'In human, please.'],
      ['So I build it and you take the credit?', 'You build. I direct. That\u2019s human led.']
    ],
    busy: ['Busy.', 'Still busy.', 'Typing. Ask the AI.', 'Actually, don\u2019t ask the AI.', 'Deadline. Shh.'],
    seo: [['Core service keywords', ''], ['Outcome-based keywords', ''], ['Industry keywords', ''], ['Buyer intent keywords', ''], ['Long-tail keywords', '']],
    /* keyword examples and principles from Reneilwe's "Keyword Optimisation and Search Visibility" slide and benchmarking deck.
       cat = index of the framework category the example lights up; rule = index of the principle it demonstrates. */
    keywords: [
      { k: 'Power Platform consulting', group: 'High-impact key phrases', cat: 0, rule: 1 },
      { k: 'Power BI development', group: 'High-impact key phrases', cat: 0, rule: 1 },
      { k: 'Microsoft 365 integration', group: 'Supporting terms', cat: 4, rule: 2 },
      { k: 'low-code apps', group: 'Supporting terms', cat: 4, rule: 2 },
      { k: 'Power Platform for healthcare', group: 'Industry terms', cat: 2, rule: 0 },
      { k: 'Power BI for manufacturing', group: 'Industry terms', cat: 2, rule: 0 }
    ],
    keywordRules: [
      ['Align services with search language', 'Visibility grows by matching the services offered with the language potential customers use when searching for solutions.'],
      ['Place high-impact keywords strategically', 'Using key phrases strategically improves search relevance and ranking.'],
      ['Let supporting keywords capture long-tail intent', 'Supporting terms broaden search reach and capture specific intent.'],
      ['Implement it correctly', 'Proper SEO boosts organic ranking and relevance scores, and ensures early visibility during vendor comparisons.']
    ],
    browser: [
      { id: 'positioning', tab: 'Business positioning', img: 'assets/flexi/live-positioning.webp', alt: 'Live FlexiSolutions home page: Operational Excellence, Enterprise Software Engineering and Automation Experts' },
      { id: 'services', tab: 'Services', img: 'assets/flexi/live-services.webp', alt: 'Live services page: Solutions, Architecture and Development, with five service cards' },
      { id: 'partners', tab: 'Professional partnerships', img: 'assets/flexi/live-partners.webp', alt: 'Live Microsoft Power Platform section: Power Apps, Power Automate, Power BI, Copilot Studio and Power Pages' },
      { id: 'cases', tab: 'Case studies', img: 'assets/flexi/live-cases.webp', alt: 'Live case studies page with project cards', note: 'PROPOSED CASE STUDY CONTENT FRAMEWORK' },
      { id: 'growth', tab: 'FlexiGrowth', img: 'assets/flexi/live-growth.webp', alt: 'Live FlexiGrowth page: Talent is everywhere. Opportunity isn’t.' },
      { id: 'blog', tab: 'Blog & thought leadership', img: 'assets/flexi/live-blog.webp', alt: 'Live blog page: Business Excellence and Operations articles' },
      { id: 'careers', tab: 'Careers', img: 'assets/flexi/live-careers.webp', alt: 'Live careers page: Build Practical Solutions. Grow Your Career with FlexiSolutions.' }
    ]
  },

  /* 02 CONCEPT LAB — academic projects. Add a project here and it appears in the lab. */
  projects: [
    {
      id: 'clover',
      title: 'Clover × Tropika × Red Square',
      type: 'ACADEMIC',
      disclosure: 'Academic group project · University of Johannesburg · concept work for a student brief',
      role: 'Marketing Strategist',
      team: 'Group of four ("4Leaves")',
      year: '2026',
      descriptors: ['Retail strategy', 'Shopper experience', 'Campaign development'],
      theme: { bg: '#F7F4EF', fg: '#0A0A0A', accent: '#0F4FB5', accent2: '#F2B705', onAccent: '#FFFFFF' },
      transitionStyle: 'type',
      takeoverText: 'Product. Shelf. Store.',
      line: 'Same Tropika. New moments.',
      artefact: 'assets/concept-lab/clover/can-hero.webp',
      stages: ['Brief', 'Channel', 'Shopper', 'Shelf', 'Store', 'Campaign', 'Execution'],
      challenge: 'Act as a consultancy pitching to Clover’s board: choose one retail channel, one product category, design the store layout and the primary-shelf planogram, then build a campaign to sell more of it.',
      tests: [
        ['Profitability', 'How do we make more money?'],
        ['Volume', 'How do we sell more?'],
        ['Customer value', 'How do the retailer and the consumer win?']
      ],
      channels: [
        { n: '01', name: 'Emerging markets', verdict: 'Ruled out', line: 'Spazas can’t sell her a cooler.', why: 'Already listed where it counts: Checkers, Shoprite, Pick n Pay, TOPS! and Captain’s stock the product, so it does not need a spaza listing.' },
        { n: '02', name: 'Forecourts', verdict: 'Ruled out', line: 'Alcohol and petrol pumps don’t mix.', why: 'Growth is in liquor outlets, not forecourt convenience.' },
        { n: '03', name: 'Africa', verdict: 'Later', line: 'Win at home first.', why: 'Licensed trade only: alcoholic ice lollies are liquor too, so they cannot be sold in grocery or general trade channels.' },
        { n: '04', name: 'Corporate liquor chains', verdict: 'Priority', line: 'Checkers, Shoprite, Pick n Pay.', why: 'Focus on the national liquor chains where the target consumer already shops, including TOPS!.' }
      ],
      missions: [
        { name: 'Planned gathering', barrier: 'Brand overlooked among ready-to-drink options.', response: 'Eye-level cooler facings.' },
        { name: 'Quick purchase', barrier: 'Limited time to browse.', response: 'Visible checkout fridge.' },
        { name: 'Flavour discovery', barrier: 'Unclear link between the original and Red Square.', response: 'Aligned product flavour blocks.' },
        { name: 'Summer social', barrier: 'Low reason to return.', response: 'Approved prize promotion.' }
      ],
      customers: [
        ['assets/concept-lab/clover/customer-1.webp', 'Concept visual: four friends sharing Tropika ice pops'],
        ['assets/concept-lab/clover/customer-2.webp', 'Concept visual: friends raising Tropika Red Square cans at the beach'],
        ['assets/concept-lab/clover/customer-3.webp', 'Concept visual: a woman drinking from a Tropika Red Square can']
      ],
      zoom: {
        product: { img: 'assets/concept-lab/clover/product-range.webp', alt: 'Proposed range: Tropika Red Square spirit coolers, a mix and match pack and ice pops', note: 'The range: Tropika × Red Square spirit coolers, mix-and-match packs and ice pops.' },
        shelf: {
          img: 'assets/concept-lab/clover/merch-fridge.webp', alt: 'Proposed branded fridge, "The Tropika Experience", with four merchandised levels',
          levels: [
            { y: 17, tag: 'Product placement', name: 'Top shelf: brand heritage', text: 'Original 300ml non-alcoholic Tropika juices, grouped by flavour and kept distinct from alcohol.' },
            { y: 39, tag: 'Flavour navigation · age-appropriate communication', name: 'Middle shelf: flavour navigation', text: '440ml Tropika × Red Square coolers in an aligned flavour order, with clear 18+ messaging.' },
            { y: 58, tag: 'Impulse positioning', name: 'Lower shelf: adult host', text: 'Proposed six-packs (three juice, three cooler), same flavour only. Subject to retail approval.' },
            { y: 77, tag: 'Visibility · age-appropriate communication', name: 'Bottom section: alcoholic ice lollies', text: 'Proposed adult-only ice lollies, clearly marked 18+. Subject to product development and retail approval.' }
          ],
          principles: [
            ['Organised product placement', 'Separate shelves for beverage varieties, with ice pops in the bottom freezer section.'],
            ['Encourage impulse purchases', 'A dedicated branded fridge makes the range easy to notice, browse and select.'],
            ['Strong brand visibility', 'Consistent tropical branding, clear flavour groupings and a prominent product label.']
          ]
        },
        store: {
          img: 'assets/concept-lab/clover/store-layout.webp', alt: 'Proposed liquor store floor plan with eight numbered zones',
          env: 'assets/concept-lab/clover/store-environment.webp', envAlt: 'Concept visual: the branded Tropika fridge inside a liquor store',
          key: ['Store entrance with promotional signage', 'Spirits section', 'Wine section', 'Tropika Red Square branded fridge (all three flavours)', 'End-cap display (mix-and-match six-pack and ice lollies)', 'Beers and ciders section', 'Additional promotional signage', 'Checkout counter']
        }
      },
      journey: [
        ['Remember', 'Tap into nostalgia and the trusted Tropika brand love.', '#YourTropikaStory · #SameTropikaNewMoments'],
        ['Rediscover', 'Introduce the adult range and product extensions.', 'The Tropika Experience · product reveal content'],
        ['Experience', 'Bring the brand to life through real occasions and interactive activations.', '#SlushHour activations · pop-up experiences'],
        ['Purchase', 'Drive trial and conversion at Red Square outlets through in-store visibility and promotions.', 'Win Your Own Island · bundle offers'],
        ['Share', 'Encourage user-generated content to build community and keep the conversation going.', 'Community proof · #YourTropikaStory']
      ],
      execution: {
        moments: [
          ['#YourTropikaStory', 'Adult-led original memories. Non-alcoholic heritage only.'],
          ['The Tropika Experience', 'In-store adult discovery. Guided flavour navigation.'],
          ['Win Your Own Island', 'Purchase-linked promotion. Verified 18+ eligible entry.'],
          ['#SlushHour activations', 'Adult summer pop-ups. Safe, responsible serving ideas.']
        ],
        social: [
          ['#YourTropikaStory', 'Twice a week', 'Consent-based original non-alcoholic memories.'],
          ['Find Your Flavour', 'Weekly', 'Store discovery and range trial.'],
          ['Island Countdown', 'Weekly', 'Prize deadline and 18+ valid entry reminders.']
        ],
        socialRule: 'Strict separation required: childhood non-alcoholic memories never mix with adult ready-to-drink calls to action.',
        island: ['Adults 18+ purchase an eligible pack at normal price.', 'Secure age-gated QR code or SMS entry.', 'Proposed trip for two to Réunion, plus weekly prizes.', 'Campaign runs December 2026 to January 2027.'],
        islandNote: 'Proposed mechanics. Requires legal, licensing and partner approval.',
        video: { poster: 'assets/concept-lab/clover/video-poster.webp', ph: '[ADD APPROVED CLOVER VIDEO]' }
      },
      /* concept films from the team's presentation (AI-generated visuals, with sound) */
      films: {
        campaign: { src: K + 'tropika-film.mp4', poster: K + 'film-poster.webp', title: 'Your Tropika Story', cap: 'Concept campaign film · 10-second cut · AI-generated visuals' },
        store: { src: K + 'tropika-store.mp4', poster: K + 'store-poster.webp', title: 'The Tropika Experience', cap: 'Concept store walkthrough · AI-generated visuals · retailer signage is illustrative' }
      },
      /* storyboard for the full campaign film; speakers are scripted, fictional testimonials */
      storyboard: [
        ['00:00 – 00:03', 'Title card: Your Tropika Story. Same Tropika. New moments.'],
        ['00:04 – 00:10', '“Tropika has always been part of my story. It’s my go-to when I’m spending time with the people who make life feel full.”'],
        ['00:11 – 00:17', '“For me, Tropika Red Square is the drink for the good moments. Beach days, brunches, music, and just being around good people.”'],
        ['00:18 – 00:25', '“It’s fresh, it’s flavourful and it brings people together. It just fits the vibe, whether it’s a braai, a girls’ day or a summer get-together.”'],
        ['00:26 – 00:32', '“Tropika feels like a treat. It’s light, it’s easy to enjoy and it makes any moment feel a bit more special.”'],
        ['00:33 – 00:39', '“I love that there are different flavours. It gives everyone a choice and it always works for the occasion.”'],
        ['00:40 – 00:46', '“Tropika Red Square is part of how we make summer ours. Good drinks, good company and unforgettable moments.”'],
        ['00:47 – 00:54', 'Product moment: three flavours raised together. Different stories. Same Tropika.'],
        ['00:55 – 01:02', 'The sip: mango and peach, close up.'],
        ['01:03 – 01:10', 'The Mix & Match Pack in the branded fridge.'],
        ['01:11 – 01:15', 'Win Your Own Island: buy a Mix & Match Pack, scan and stand a chance to win a trip for two to Réunion.'],
        ['01:16 – 01:18', 'End card: Your Tropika Story. Same Tropika. New moments.']
      ].map(function (f, i) { return { src: K + 'sb-' + ('0' + (i + 1)).slice(-2) + '.webp', time: f[0], cap: f[1] }; }),
      /* target customer profile, transcribed from the team's infographic */
      profile: {
        name: 'The Social Escape Seeker', img: K + 'profile-hero.webp', original: K + 'customer-profile.webp',
        line: 'A confident, social and experience-driven woman who enjoys premium, flavourful ready-to-drinks as part of her lifestyle.',
        quote: 'I enjoy social moments with the people who matter. Tropika Red Square is part of how I bring a little tropical flavour to those moments.',
        facts: [['Age', '25 to 35'], ['Gender', 'Female'], ['Location', 'Urban and suburban: Gauteng, Western Cape, KZN, major cities'], ['Occupation', 'Young professional, entrepreneur, creative, corporate, finance, law'], ['Monthly income', '± R15,000 to R40,000'], ['Education', 'Diploma or degree']],
        tabs: [
          ['Lifestyle', [['Social and connected', 'Values quality time with friends and family. Enjoys hosting and attending social gatherings.'], ['Experience driven', 'Looks for new and exciting experiences, from rooftop events to beach trips and day-to-night outings.'], ['Taste and aesthetics', 'Prefers drinks that are flavourful, refreshing and visually appealing.'], ['Balanced lifestyle', 'Works hard, enjoys her downtime and seeks moments of relaxation and enjoyment.']]],
          ['Occasions', [['Weekends and social gatherings', ''], ['Brunches, day parties and picnics', ''], ['Holidays and getaways', ''], ['Celebrations', 'Birthdays, milestones and special moments.']]],
          ['Needs', [['Great-tasting, refreshing flavours', ''], ['A convenient, ready-to-drink option', ''], ['A premium yet accessible product', ''], ['A brand that aligns with her lifestyle and values', '']]],
          ['Barriers', [['Price sensitivity', 'Still considers value for money.'], ['Availability and visibility', 'In her preferred stores.'], ['Competing brands', 'Other ready-to-drink brands and flavour options.'], ['Responsible consumption', 'Awareness of alcohol content.']]],
          ['Media', [['Instagram', 'Reels, lifestyle content, events and creator content.'], ['TikTok', 'Short-form videos, trends, behind-the-scenes.'], ['YouTube', 'Travel, lifestyle vlogs, cocktail inspiration.'], ['Spotify', 'Playlists for social occasions, chill and party moments.'], ['Online searches', 'Cocktail recipes, events, travel and lifestyle inspiration.']]],
          ['Message hooks', [['Tropical flavours', '“A taste of sunshine.”'], ['Social connection', '“Different stories. Same Tropika.”'], ['Experiences', '“Good company takes you further.”'], ['Versatility', '“Day to night. Always a vibe.”']]]
        ]
      },
      metrics: [
        { label: 'Assumed baseline', value: '4', unit: 'cases / week', metricType: 'ILLUSTRATIVE' },
        { label: 'Scenario (+25%)', value: '5', unit: 'cases / week', metricType: 'ILLUSTRATIVE' }
      ],
      metricsNote: 'Illustrative scenario only, as labelled in the team’s presentation. Not a forecast and not a result.',
      kpis: ['Weekly cases and cans sold', 'Sales uplift vs matched control stores', 'Gross margin and incremental contribution', 'Fridge visibility and shelf compliance', 'QR scans and valid competition entries', 'Before-and-after shopper awareness'],
      safeguards: ['Strict 18+ identification and marketing.', 'POPIA consent for stories.', 'Alcoholic ice lollies are a proposed future concept: not developed, not approved.'],
      documents: []
    },
    {
      id: 'graduate',
      title: 'The Graduate',
      type: 'ACADEMIC',
      disclosure: 'Academic marketing project · strategic marketing plan for a concept brand',
      role: null,
      year: null,
      descriptors: ['Brand strategy', 'Gen Z', 'Social', 'Experiential'],
      theme: { bg: '#0A0A0A', fg: '#F3EBD8', accent: '#C8A04A', accent2: '#8C6E2C', onAccent: '#0A0A0A' },
      transitionStyle: 'colour',
      artefact: 'assets/concept-lab/graduate/bottle-packaging.webp',
      stages: ['Discover', 'Define', 'Position', 'Big idea', 'Create', 'Activate', 'Measure'],
      challenge: 'How do you build a celebration brand for Gen Z?',
      description: 'A concept champagne brand for South African Gen Z graduates: the drink for graduations, first job offers and promotions.',
      research: [
        { fig: '82%', dial: 0.82, text: 'of South African Gen Z will pay more for brands that make a positive societal impact.', src: 'InSites / Adcomm, 2022, as cited in the plan' },
        { fig: '84%', dial: 0.84, text: 'favour in-store experiences and immersive activations. Experience is replacing ownership.', src: 'FashionNetwork, 2025, as cited in the plan' },
        { fig: '7%', dial: 0.07, text: 'projected growth in South African personal luxury retail from 2022 to 2027, led by aspirational youth.', src: 'Vogue Business, 2024, as cited in the plan' },
        { fig: '18+', dial: 1, text: 'Alcohol marketing is regulated under the Liquor Act of 2003. Every activation needs strict age compliance and responsible messaging.', src: 'Legal constraint identified in the plan' }
      ],
      insight: 'Luxury champagne houses own exclusivity. None of them speak to the graduate. Image is social currency for this audience, and loyalty has to be earned through experiences worth sharing.',
      audience: 'South African Gen Z graduates aged 21 to 28: ambitious, digitally native and socially expressive. They want prestige that feels relatable, inclusive and shareable.',
      personas: [
        { tag: 'The Celebratory Achiever', name: 'Cassey Sengwane', age: 26, place: 'Braamfontein, Johannesburg', imgs: [{ src: G + 'persona-achiever-grad.webp', cap: 'Graduation day' }, { src: G + 'persona-achiever-portrait.webp', cap: 'Portrait' }], bio: 'Born in rural Limpopo. UJ graduate, interning in Sandton while pursuing postgraduate studies.', behaviour: 'Buys champagne for milestones and chooses brands that elevate social status.', quote: 'I’ve worked hard for this. When I celebrate, I want everyone to know it.' },
        { tag: 'The Social Butterfly', name: 'Naledi Mokoena', age: 22, place: 'Cape Town', imgs: [{ src: G + 'persona-butterfly-post.webp', cap: 'Mock social post' }, { src: G + 'persona-butterfly-stadium.webp', cap: 'Mock social post' }, { src: G + 'persona-student.webp', cap: 'On campus' }], bio: 'Final-year UCT student, active in student clubs. Sustainability-conscious; prefers brands that do good.', behaviour: 'Hosts gatherings, loves photobooths and branded hashtags. Lives on TikTok and Instagram Reels.', quote: 'Celebrating isn’t just for me. It’s for the vibes and the people I share it with.' },
        { tag: 'The Digital Tastemaker', name: 'Aisha Zulu', age: 24, place: 'Durban', imgs: [{ src: G + 'persona-tastemaker.webp', cap: 'At home' }], bio: 'Recent UKZN graduate who runs a small online fashion side hustle.', behaviour: 'Buys premium drinks as lifestyle props and shares every experience online.', quote: 'If it’s not on my socials, did it even happen?' }
      ],
      positioning: {
        statement: 'Accessible milestone luxury for South African Gen Z graduates.',
        promise: 'Celebrate every milestone with boldness, style and confidence.',
        /* price per 750ml as benchmarked in the plan (ZAR) */
        ladder: [
          { brand: 'The Graduate', lo: 800, hi: 1000, pos: 'Accessible luxury celebrating milestones', aud: 'Gen Z graduates, young professionals', own: true },
          { brand: 'Moët & Chandon', lo: 1000, hi: 1500, pos: 'Premium luxury with global recognition', aud: 'Affluent professionals' },
          { brand: 'Veuve Clicquot', lo: 1200, hi: 1800, pos: 'Sophisticated luxury, bold and innovative', aud: 'Trend-conscious individuals, entrepreneurs' },
          { brand: 'Dom Pérignon', lo: 4000, hi: 10000, plus: true, pos: 'Ultra-premium, limited edition', aud: 'High-net-worth individuals, collectors' }
        ],
        pillars: [
          ['Emotional', 'A tangible, shareable way to celebrate personal achievement.'],
          ['Functional', 'Premium champagne at an accessible price point for young adults entering the luxury segment.'],
          ['Experiential', 'Campus activations, mall events, photobooths and social campaigns that build community.']
        ]
      },
      idea: ['Add a degree.', 'Celebrate your moment.'],
      heroImg: { src: G + 'campaign-campus.webp', alt: 'Concept campaign image: a graduate celebrating on campus with a bottle of The Graduate' },
      media: [
        { src: G + 'campaign-campus.webp', cap: 'Campaign artwork: the campus moment' },
        { src: G + 'campaign-selfie.webp', cap: 'Campaign artwork: graduation day selfie' },
        { src: G + 'campaign-rooftop.webp', cap: 'Campaign artwork: the after-party' },
        { src: G + 'activation-booth.webp', cap: 'Experiential activation mock-up: mall photobooth' },
        { src: G + 'campaign-classroom-cheer.webp', cap: 'Campaign artwork: the last lecture' },
        { src: G + 'campaign-classroom.webp', cap: 'Campaign artwork: the work before the moment' },
        { src: G + 'bottle-packaging.webp', cap: 'Bottle and packaging mock-up' },
        { src: G + 'marketing-mix.webp', cap: 'Marketing mix graphic' }
      ],
      videos: [],
      /* mock-up reel: assembled on the page from the plan's own campaign stills and its two lines and hashtags. No video file was supplied. */
      reel: [
        { src: G + 'campaign-classroom.webp', k: 'The work before the moment', big: '' },
        { src: G + 'campaign-classroom-cheer.webp', k: 'The last lecture', big: '' },
        { src: G + 'campaign-campus.webp', k: 'The campus moment', big: 'Add a degree.' },
        { src: G + 'campaign-selfie.webp', k: 'Graduation day', big: '#TheGraduateMoment' },
        { src: G + 'campaign-rooftop.webp', k: 'The after-party', big: 'Celebrate your moment.' },
        { src: G + 'bottle-packaging.webp', k: 'The Graduate', big: '#AddADegree' }
      ],
      mediaNote: 'Concept mock-ups from the plan. Some visuals are AI-generated, as labelled in the source document.',
      channels: [
        ['Instagram', 'Reels, stories and interactive polls, with paid targeting by age, interest and campus location.'],
        ['TikTok', 'Short-form video and hashtag competitions: #AddADegree and #TheGraduateMoment.'],
        ['Influencers', 'Gen Z creators who embody the brand, supported by campus micro-influencers for peer trust.'],
        ['Campus', 'Interactive booths with photobooths, tastings and games at universities including UJ, Wits, Pretoria, Stellenbosch, CPUT and UKZN.'],
        ['Mall', 'Sampling and experiential installations at high student-traffic malls such as Sandton City, V&A Waterfront, Menlyn and Gateway.'],
        ['Experiential', 'Student accommodation events in Johannesburg, Pretoria, Cape Town and Durban, plus sponsored graduate networking events.'],
        ['PR', 'Campus radio, student newspapers and online publications to build pre-event buzz.'],
        ['UGC', 'Graduates share their moments to win limited-edition packs; campus challenges feed real-time content.']
      ],
      plan: { window: 'January to June 2026', budget: 'R100,000', note: 'Planned six-month roll-out and total budget, as proposed in the plan.' },
      /* implementation timeline and budget allocation, both as set out in the plan (planned, not executed) */
      timeline: [
        { m: 'Jan', act: 'Pre-launch digital teaser campaigns, influencer onboarding and AI-generated content creation.', ch: 'Social media (Instagram, TikTok, Facebook, X), influencer platforms' },
        { m: 'Feb', act: 'Campus activations kick off at UJ, Wits, Pretoria and Limpopo. Mall activations start and competitions launch.', ch: 'Campus booths, malls, social media, landing page' },
        { m: 'Mar', act: 'Expansion to the remaining campuses, including Stellenbosch, CPUT and UKZN, with continued mall activations.', ch: 'Campus activations, social campaigns, influencer posts' },
        { m: 'Apr', act: 'Sponsored networking events and student accommodation activations. Social media competitions peak.', ch: 'Event activations, social media, influencer amplification' },
        { m: 'May', act: 'Consolidation of digital campaigns, evaluation of engagement metrics, targeted paid ads and continued mall activations.', ch: 'Social media, search engine marketing, events' },
        { m: 'Jun', act: 'Closing campaigns, reporting, post-event follow-ups, user-generated content recap and brand reinforcement.', ch: 'Social media recap, email, landing page' }
      ],
      budget: [
        ['Digital and social media', 'Paid ads on Instagram, TikTok, Facebook, X and YouTube, AI-assisted content creation, plus radio and newspapers.', 22000],
        ['Influencer marketing', 'Fees for three Gen Z influencers, content creation and campaign promotion.', 18000],
        ['Campus activations', 'Booths, photobooths, games, drink sampling and staff.', 13000],
        ['Mall activations', 'Event installations, sampling stations and branding.', 13000],
        ['Contingency (10%)', 'Buffer for unexpected costs.', 10000],
        ['Student accommodation activations', 'Small-scale experiential events in high-density residences.', 9000],
        ['PR and sponsorships', 'Graduate networking events, press releases and student media partnerships.', 5000],
        ['AI tools and design software', 'Canva AI, Jasper, Midjourney and Adobe Firefly subscriptions.', 5000],
        ['Competitions and engagement', 'Social media contest prizes, giveaways and limited-edition packs.', 5000]
      ],
      metrics: [
        { value: '500,000', label: 'Total social reach across Instagram, TikTok, Facebook and X', metricType: 'TARGET' },
        { value: '50,000', label: 'Engagements: likes, shares, comments and hashtag use', metricType: 'TARGET' },
        { value: '5,000', label: 'Attendees at networking events and campus activations', metricType: 'TARGET' },
        { value: '1,500', label: 'Bottles sold through online and retail channels', metricType: 'TARGET' },
        { value: '3:1', label: 'Minimum return per influencer', metricType: 'TARGET' }
      ],
      metricsNote: 'Proposed campaign targets from the academic plan. None of these are achieved results.',
      documents: [{ label: 'Open full document', href: 'assets/documents/The_Graduate_Strategic_Marketing_Plan.pdf' }]
    },
    {
      /* Clover Retail Sales individual assignment (October 2026). Everything here is from the submitted document. */
      id: 'superm',
      title: 'Super M × Engen Quickshop',
      type: 'ACADEMIC',
      disclosure: 'Academic individual assignment · University of Johannesburg · AI-generated concept poster, not an Engen or Clover advertisement',
      role: 'Individual assignment',
      year: 'October 2026',
      descriptors: ['Forecourt retail', 'Shopper mission', 'AI prompt craft'],
      theme: { bg: '#F7F4EF', fg: '#0A0A0A', accent: '#0B3FA8', accent2: '#FFD400', onAccent: '#FFFFFF' },
      transitionStyle: 'type',
      takeoverText: 'Fill Up. Fuel Up.',
      line: 'Fill Up. Fuel Up.',
      artefact: 'assets/concept-lab/superm/bottles.webp',
      poster: { src: 'assets/concept-lab/superm/poster.webp', alt: 'AI-generated concept poster: two Clover Super M bottles on ice outside an Engen Quickshop, headline Fill Up. Fuel Up., offer Buy 2 Super M for R35' },
      stages: ['Channel', 'Product', 'Shopper', 'Prompts', 'Poster'],
      challenge: 'Pick one retail channel and one Clover product, define the shopper mission and sales drivers, then use AI to build an in-store promotion, refining the prompt five times.',
      channel: {
        name: 'Forecourt · Engen Quickshop',
        stat: { fig: '1,000+', text: 'Engen service stations across South Africa where motorists refuel and buy everyday essentials.', src: 'Engen Petroleum Ltd., n.d., as cited in the assignment' },
        points: [
          ['The store experience brings shoppers back', 'Research on convenience stores links store image, customer experience and satisfaction with intentions to revisit.', 'Gibson, Hsu and Zhou, 2022'],
          ['Forecourts are fighting for footfall', 'South African forecourt retailers are focusing on convenience stores and diversified revenue as fuel volumes decline and competition for shopper traffic intensifies.', 'Trade Intelligence, 2025'],
          ['What it gives Clover', 'Access to motorists and travellers in a convenient setting, where a strong product and promotional experience can support visits and purchases.', '']
        ]
      },
      product: {
        name: 'Super M Flavoured Milk', size: '300 ml',
        flavours: ['Chocolate', 'Strawberry', 'Vanilla', 'Bubble gum'], also: 'Plus high-protein options within the range.',
        src: 'Clover S.A. (Pty) Ltd., n.d., as cited in the assignment',
        fit: [['Portable', 'The 300 ml pack suits motorists making short visits.'], ['Flavour choice', 'A variety of flavours lets shoppers pick what matches their preference.'], ['Ready to drink', 'A single-serve beverage that can be bought quickly and consumed while travelling.']]
      },
      mission: { name: 'Immediate consumption while travelling', text: 'Customers visiting Engen Quickshop are typically motorists and commuters looking for a convenient refreshment during a short stop.' },
      drivers: [
        ['Visibility', 'Shoppers in convenience stores often make quick purchase decisions. More visibility improves the likelihood of being noticed and purchased, so prominent fridge placement and point-of-sale displays matter.', 'Gul, Lim and Xu, 2022'],
        ['Price', 'Promotions increase perceived value and can positively influence purchasing behaviour. Buy 2 Super M for R35 gives a clear value proposition and may encourage multiple-unit purchases.', 'Niu et al., 2024']
      ],
      offer: 'Buy 2 Super M for R35',
      prompts: [
        { tag: 'Establish', prompt: 'Create a promotional poster for Clover Super M flavoured milk in an Engen Quickshop forecourt convenience store. Show a chilled 300ml Super M bottle inside a convenience store environment with a fuel station visible in the background. Include the headline "Fill Up. Fuel Up." and the promotion "Buy 2 Super M for R35". Use bright colours, realistic photography style and a clear call to action encouraging shoppers to purchase Super M while travelling.', outcome: 'A promotional poster showing Super M bottles inside an Engen Quickshop forecourt convenience store, with the headline and the Buy 2 for R35 offer.', why: 'To establish the retail channel, Clover product and promotional offer before refining the design and shopper appeal.' },
        { tag: 'Product focus', prompt: 'Refine the poster by making the Super M bottles larger and the main focal point. Add visible condensation droplets and ice to emphasize that the product is cold and refreshing. Keep the Engen Quickshop forecourt setting and Buy 2 Super M for R35 promotion. Use professional retail advertising style with stronger contrast, improved text readability and more vibrant colours that attract motorists and travellers.', outcome: 'Larger, more prominent bottles, ice and condensation effects, more vibrant colour and a stronger visual focus on the offer.', why: 'To make the product more visually prominent and reinforce the immediate-consumption mission through stronger refreshment cues.' },
        { tag: 'Shopper context', prompt: 'Refine the poster to better target motorists and travellers. Add subtle road trip and travel elements such as a vehicle refuelling, a visible forecourt environment, and convenience shopping cues. Keep the Super M bottles as the main focus and retain the headline "Fill Up. Fuel Up." and the Buy 2 Super M for R35 promotion. Ensure all text remains large, clear and easy to read at a distance.', outcome: 'Stronger travel and forecourt elements: a vehicle refuelling, directional forecourt signage and a road-themed footer.', why: 'To strengthen the link between the promotion and the forecourt mission of buying a convenient beverage while travelling.' },
        { tag: 'Offer and action', prompt: 'Improve the poster\'s promotional impact by making the Buy 2 Super M for R35 offer the most eye catching element after the product. Add a stronger call to action such as "Grab Yours Today" and improve the visual contrast between the promotional price and the background. Keep the Engen Quickshop setting, Super M bottles, travel imagery and Fill Up. Fuel Up. headline. Use a professional FMCG advertising style suitable for a real forecourt campaign.', outcome: 'A larger, more visible offer, a stronger call to action and a better balance between product, promotion and store branding.', why: 'To make the promotion and shopper action more persuasive by increasing the visibility of the price offer.' },
        { tag: 'Polish', prompt: 'Create a polished professional retail advertising poster for Engen Quickshop. Keep the Super M bottles as the main focal point with realistic packaging, ice and condensation. Retain the headline "Fill Up. Fuel Up." and the promotion "Buy 2 Super M for R35". Improve typography, spacing and text alignment for maximum readability. Use premium lighting, sharp image quality, realistic forecourt branding and a clean uncluttered layout suitable for a real in store marketing campaign targeting motorists and travellers.', outcome: 'A polished final advertisement with improved typography, cleaner spacing and stronger visual balance.', why: 'To improve readability, visual balance and overall professional quality so it resembles a realistic in-store promotion.' }
      ],
      posterNotes: [['Headline', 'Fill Up. Fuel Up. Great taste for whatever’s next.'], ['Product', 'Chocolate and strawberry 300 ml bottles on ice, with condensation.'], ['Offer', 'Buy 2 Super M for R35, the loudest element after the product.'], ['Footer', 'Fill up your tank. Fuel up with Super M. Keep going for what’s next.']],
      refs: ['Clover S.A. (Pty) Ltd. n.d. Super M flavoured milk.', 'Engen Petroleum Ltd. n.d. Motorists.', 'Gibson, S., Hsu, M.K. and Zhou, X. 2022. Convenience stores in the digital age: A focus on the customer experience and revisit intentions. Journal of Retailing and Consumer Services, 68: 103014.', 'Gul, E., Lim, A. and Xu, J. 2022. Retail store layout optimization for maximum product visibility. Journal of the Operational Research Society.', 'Niu, J., Jin, S., Chen, G. and Geng, X. 2024. How can price promotions make consumers more interested? An empirical study from a Chinese supermarket. Sustainability, 16(6): 2512.', 'Trade Intelligence. 2025. Forecourt retail in South Africa: Fighting for footfall beyond the fuel pump.']
    }
  ],
  /* 03 Content Studio: the one content project, opened from its own section (not academic work) */
  content: {
      /* Content creation: photographs for The MARC precinct marketing pack. Wording follows what Reneilwe supplied. */
      id: 'marc',
      title: 'The MARC',
      kind: 'Content creation',
      type: 'CONTENT',
      disclosure: 'Content creation · every photograph shot and retouched by Reneilwe on iPhone 16 and Lightroom · store names and signage belong to their owners',
      role: 'Photography and retouching',
      descriptors: ['Photography', 'Retouching', 'Marketing pack content'],
      theme: { bg: '#0C0B0A', fg: '#F7F4EF', accent: '#F0843C', accent2: '#F7F4EF', onAccent: '#0A0A0A' },
      transitionStyle: 'type',
      takeoverText: 'The MARC.',
      line: 'The precinct, frame by frame.',
      artefact: 'assets/concept-lab/marc/01-t.webp',
      stages: ['Brief', 'Frames', 'Palette'],
      description: 'Content creation for The MARC precinct marketing pack.',
      credit: { name: 'Cassey Sengwane', role: 'Asset Management Analyst at Eris Property Group', url: 'https://www.linkedin.com/in/cassey-sengwane-1ab06120a' },
      note: 'Every image here was shot and retouched by Reneilwe, using an iPhone 16 and Lightroom.',
      facts: [['Reneilwe’s role', 'Photography and retouching'], ['Made for', 'The MARC precinct marketing pack'], ['Assisting', 'Cassey Sengwane, Asset Management Analyst'], ['Kit', 'iPhone 16 · Lightroom']],
      specs: [['Shot on', 'iPhone 16'], ['Retouched in', 'Lightroom'], ['Made for', 'The MARC precinct marketing pack'], ['Assisting', 'Cassey Sengwane']],
      back: 'Content Studio',
      groups: [['arch', 'Arrival & architecture'], ['eat', 'Eat & drink'], ['shop', 'Shop & services']],
      heroPicks: [1, 28, 6, 20, 8, 29, 7, 9],
      photos: [{"no": "01", "cap": "Entrance 1, The MARC", "g": "arch", "w": 1200, "h": 1600}, {"no": "02", "cap": "The atrium, with Pantry at its centre", "g": "arch", "w": 1600, "h": 1200}, {"no": "03", "cap": "Pantry, in the atrium", "g": "eat", "w": 1600, "h": 1200}, {"no": "04", "cap": "Entrance 3 plaza, with °Bx Wine Bar & Shop", "g": "arch", "w": 1600, "h": 1200}, {"no": "05", "cap": "Atrium garden under the skylight", "g": "arch", "w": 1200, "h": 1600}, {"no": "06", "cap": "Zioux, from the steps", "g": "eat", "w": 1200, "h": 1600}, {"no": "07", "cap": "Ribs & Burgers Grillhouse", "g": "eat", "w": 1600, "h": 1200}, {"no": "08", "cap": "Kora, beside Entrance 3", "g": "eat", "w": 1600, "h": 1200}, {"no": "09", "cap": "Food Lover’s Eatery entrance", "g": "eat", "w": 1600, "h": 1200}, {"no": "10", "cap": "Milas terrace", "g": "eat", "w": 1600, "h": 1200}, {"no": "11", "cap": "The Bull Run", "g": "eat", "w": 1200, "h": 1600}, {"no": "12", "cap": "Wok n Roll, from the stairs", "g": "eat", "w": 1600, "h": 1200}, {"no": "13", "cap": "Food Lover’s Eatery, from the concourse", "g": "eat", "w": 1600, "h": 1200}, {"no": "14", "cap": "Adega hoarding: coming soon", "g": "eat", "w": 1600, "h": 1200}, {"no": "15", "cap": "Upper-level walkway, medical suites @ The MARC", "g": "arch", "w": 1200, "h": 1600}, {"no": "16", "cap": "The Penthouse, upper level", "g": "shop", "w": 1200, "h": 1600}, {"no": "17", "cap": "That Girl and Execuspecs", "g": "shop", "w": 1600, "h": 1200}, {"no": "18", "cap": "Timbergold", "g": "shop", "w": 1600, "h": 1200}, {"no": "19", "cap": "Urban Life", "g": "shop", "w": 1600, "h": 1200}, {"no": "20", "cap": "Cleanr and Treasury", "g": "shop", "w": 1600, "h": 1200}, {"no": "21", "cap": "The atrium, from the garden bench", "g": "arch", "w": 560, "h": 420}, {"no": "22", "cap": "Nextech", "g": "shop", "w": 420, "h": 560}, {"no": "23", "cap": "Levingers, below Lords Bar", "g": "shop", "w": 420, "h": 560}, {"no": "24", "cap": "PostLink and DHL", "g": "shop", "w": 560, "h": 420}, {"no": "25", "cap": "Rosie", "g": "shop", "w": 420, "h": 560}, {"no": "26", "cap": "Le Rouge and Chê Boutique Barber", "g": "shop", "w": 420, "h": 560}, {"no": "27", "cap": "Pantry, up close", "g": "eat", "w": 420, "h": 560}, {"no": "28", "cap": "Upper-level walkway, towards Clicks and Spec-Savers", "g": "arch", "w": 420, "h": 560}, {"no": "29", "cap": "The towers, from the steps by Seattle Coffee", "g": "arch", "w": 420, "h": 560}, {"no": "30", "cap": "Two levels of the atrium", "g": "arch", "w": 560, "h": 420}, {"no": "31", "cap": "Flow Hair Designs and Chê, upper level", "g": "shop", "w": 560, "h": 420}, {"no": "32", "cap": "Kora, under the towers", "g": "eat", "w": 420, "h": 560}, {"no": "33", "cap": "medical suites @ The MARC", "g": "shop", "w": 420, "h": 560}, {"no": "34", "cap": "Kauai", "g": "eat", "w": 420, "h": 560}, {"no": "35", "cap": "The Penthouse, window display", "g": "shop", "w": 420, "h": 560}, {"no": "36", "cap": "Spec-Savers", "g": "shop", "w": 420, "h": 560}, {"no": "37", "cap": "The Penthouse, second take", "g": "shop", "w": 420, "h": 560}],
      swatches: [{"hex": "#312820", "frames": [31, 5, 7]}, {"hex": "#69553F", "frames": [6, 4, 13]}, {"hex": "#5787A7", "frames": [5, 28, 3]}, {"hex": "#9D8863", "frames": [24, 16, 13]}, {"hex": "#B5B1A1", "frames": [18, 14, 23]}, {"hex": "#D2D7D4", "frames": [19, 26, 11]}],
      studio: { clip: 'Present', shots: [1, 28, 6, 20, 2, 31, 10, 26, 8, 29, 25, 33, 7, 21, 35, 4] }
    },


  /* 03 BRANDS IN MOTION — brand activation and event experience via Eventwa Agency.
     Fields are omitted where the source document does not give them. */
  activations: {
    company: 'Eventwa Agency',
    period: 'November 2023 to present',
    rows: [['candlelight', 'gautrain', 'nedbank', 'standard-bank'], ['aws', 'microsoft', 'global-citizen', 'b20'], ['cisco', 'liqui-fruit', 'absa', 'sasol']],
    brands: {
      "candlelight": { name: "Candlelight", featured: true, cover: "assets/activations/candlelight.webp",
        video: { src: 'assets/activations/candlelight-video.mp4', poster: 'assets/activations/candlelight-video-poster.webp', cap: 'Candlelight venues, set and lit', title: 'Inside the rooms.', scenes: [1, 4, 7, 10, 13, 15], label: 'Video of several Candlelight concert venues with stages surrounded by hundreds of candles' },
        stories: [
          {"event": "Candlelight Concert Series", "date": "February 2025 – Present", "location": "Johannesburg, Pretoria, Durban and Sun City. Venues include Shepstone Gardens, NH Hotel, The Leonardo, Sun City Resort and other venues in Pretoria and Durban.", "role": "Event Assistant, Venue Operations & Guest Experience", "img": "assets/activations/candlelight.webp", "alt": "Reneilwe in a Candlelight T-shirt and black suit, posing in the aisle of a concert venue with tiers of candles and string musicians behind her", "full": true, "contribution": ["Took responsibility for assigned venue preparation activities, including arranging and positioning candles to create the signature Candlelight concert atmosphere.", "Coordinated guest registration and managed attendee arrivals, ensuring an organised and welcoming check-in experience.", "Managed guest movement and ushering operations, directing attendees to their designated seating areas before performances.", "Communicated concert protocols, including maintaining silence during performances and adhering to restrictions on video recording.", "Monitored the guest experience throughout performances and provided assistance where required.", "Managed post-event responsibilities, including collecting, organising and packing away candles.", "Worked alongside event management teams to ensure venues were properly prepared before performances and restored following each event.", "Adapted to different venue environments while supporting recurring events across multiple cities."]}
        ] },
      "gautrain": { name: "Gautrain", featured: true, cover: "assets/activations/gautrain-g20-transfers.webp",
        overview: "My experience with Gautrain spans brand activations, commuter engagement, market research, transport promotions and large-scale delegate transportation operations.",
        stories: [
          {"event": "Gautrain × Calabash Music Festival", "date": "3 February 2024", "location": "Gautrain station activation", "role": "Brand Ambassador", "img": "assets/activations/gt-calabash.webp", "alt": "Reneilwe in a #Gautrain T-shirt with two festival-goers in front of the Gautrain route map", "full": true, "contribution": ["Executed commuter engagement activities promoting Gautrain as a convenient transport alternative for festival attendees.", "Managed the distribution of complimentary Gautrain cards to qualifying attendees travelling to and from the festival.", "Communicated the Gautrain and Calabash partnership and explained the complimentary travel-card initiative.", "Assisted passengers with travel guidance and ensured a positive brand interaction.", "Contributed to promoting Gautrain as a convenient transport option for major entertainment events."]},
          {"event": "Gautrain × Schools Star", "date": "27 February 2024", "role": "Brand Ambassador / Application Support", "img": "assets/activations/gt-schools-1.webp", "alt": "Two Gautrain brand ambassadors in Gautrain caps beside the Schools Star “Unlocking Careers” banner", "full": true, "extra": [{"src": "assets/activations/gt-schools-2.webp", "alt": "A Gautrain brand ambassador guiding learners through an online application on a laptop"}], "contribution": ["Took an active role in assisting matric learners from rural and underprivileged communities with accessing educational bursary opportunities.", "Guided learners through the online application process and helped them understand the required steps.", "Assisted learners who did not have email accounts with creating them so they could complete their applications.", "Provided individual support and practical guidance throughout the application process.", "Contributed to a community-focused initiative aimed at improving access to further education opportunities."]},
          {"event": "Gautrain Midibus Route Expansion Campaign", "date": "6 November 2024", "role": "Person in Charge (PIC)", "img": "assets/activations/gt-midibus.webp", "alt": "Reneilwe at a Gautrain activation stand holding the Midibus survey flyer", "full": true, "contribution": ["Led the activation team responsible for engaging commuters in Gautrain’s proposed Midibus route expansion initiative.", "Coordinated team activities and ensured the campaign was executed consistently.", "Introduced commuters to the proposed expansion and explained the purpose of gathering public feedback.", "Directed commuter engagement activities and encouraged participation in surveys identifying preferred locations and potential routes.", "Oversaw the collection of commuter insights to support Gautrain’s understanding of passenger needs.", "Maintained operational coordination throughout the activation."]},
          {"event": "Gautrain G20 Summit Delegate Transfers", "date": "8–13 December 2024 and 18–25 March 2025", "location": "OR Tambo International Airport, Sandton Gautrain Station and designated hotels (December 2024). OR Tambo International Airport to designated hotels in Hatfield (March 2025).", "role": "Person in Charge (PIC)", "img": "assets/activations/gautrain-g20-transfers.webp", "alt": "Reneilwe in a high-visibility vest on a Gautrain platform", "extra": [{"src": "assets/activations/gt-g20-dec.webp", "alt": "Reneilwe in a high-visibility vest on a Gautrain platform beside a train"}], "contribution": ["Took responsibility for coordinating delegate transportation and assistance during the G20 assignment.", "Oversaw delegate movement from OR Tambo International Airport through the Gautrain transport network to their designated destinations.", "Coordinated assistance and escort arrangements to ensure delegates reached their respective hotels safely.", "Managed operational requirements and maintained communication throughout delegate transfers.", "Provided travel guidance and assistance to international delegates navigating the transport system.", "Prioritised delegate safety, comfort and an organised arrival experience."]},
          {"event": "Gautrain × ABSA Run Your City", "date": "24 August 2025", "location": "Centurion Gautrain Station", "role": "Person in Charge (PIC)", "img": "assets/activations/gt-run-24sep.webp", "alt": "Reneilwe and a colleague holding up complimentary Gautrain cards at the activation stand", "full": true, "contribution": ["Oversaw the activation operations responsible for distributing complimentary Gautrain cards to participating runners.", "Coordinated the distribution process and ensured runners’ race numbers were verified before travel cards were issued.", "Managed the activation team and supported an organised distribution environment.", "Assisted participants with travel-related enquiries and provided guidance on accessing Gautrain services.", "Monitored participant movement through the station during peak activation periods.", "Supported a smooth transportation experience for runners travelling to and from the event."]},
          {"event": "Gautrain × ABSA Run Your City", "date": "24 September 2025", "location": "Centurion Gautrain Station", "role": "Person in Charge (PIC)", "img": "assets/activations/gt-run-28sep-1.webp", "alt": "Reneilwe in a high-visibility vest beside the Gautrain activation stand at Centurion station", "full": true, "extra": [{"src": "assets/activations/gt-run-28sep-2.webp", "alt": "Reneilwe with a large group of runners holding up their Gautrain cards"}, {"src": "assets/activations/gt-run-28sep-3.webp", "alt": "Reneilwe with seven runners in red race shirts at the station"}], "contribution": ["Oversaw the activation operations responsible for distributing complimentary Gautrain cards to participating runners.", "Coordinated the distribution process and ensured runners’ race numbers were verified before travel cards were issued.", "Managed the activation team and supported an organised distribution environment.", "Assisted participants with travel-related enquiries and provided guidance on accessing Gautrain services.", "Monitored participant movement through the station during peak activation periods.", "Supported a smooth transportation experience for runners travelling to and from the event."]},
          {"event": "Gautrain × ABSA Run Your City", "date": "28 September 2025", "location": "Centurion Gautrain Station", "role": "Person in Charge (PIC)", "img": "assets/activations/gt-run-28sep-6.webp", "alt": "Reneilwe in a high-visibility vest with a colleague in a #Gautrain T-shirt at the Gautrain activation stand", "full": true, "extra": [{"src": "assets/activations/gt-run-28sep-5.webp", "alt": "Reneilwe with five runners holding up their Gautrain cards beside the route map"}, {"src": "assets/activations/gt-run-28sep-4.webp", "alt": "Reneilwe with five runners holding Gautrain cards"}], "contribution": ["Oversaw the activation operations responsible for distributing complimentary Gautrain cards to participating runners.", "Coordinated the distribution process and ensured runners’ race numbers were verified before travel cards were issued.", "Managed the activation team and supported an organised distribution environment.", "Assisted participants with travel-related enquiries and provided guidance on accessing Gautrain services.", "Monitored participant movement through the station during peak activation periods.", "Supported a smooth transportation experience for runners travelling to and from the event."]},
          {"event": "Gautrain × Travis Scott Concert", "date": "11 October 2025", "location": "Gautrain Park Station", "role": "On-Train Event Assistant", "img": "assets/activations/gt-travis.webp", "alt": "Reneilwe in a high-visibility vest with three promoters holding “Pick a card and win” boards in a station concourse", "full": true, "contribution": ["Managed assigned passenger engagement activities aboard the Gautrain, creating an energetic experience for concertgoers travelling to the Travis Scott concert.", "Used music and audience interaction to build excitement and connect the Gautrain brand with the entertainment experience.", "Assisted with boarding procedures and ensured passengers were travelling on the appropriate service.", "Guided concertgoers from Park Station towards the designated connecting bus services.", "Coordinated passenger guidance and supported the movement of attendees towards their final transport connection."]},
          {"event": "South Africa Investment Conference", "date": "29–31 March 2026", "location": "Sandton Gautrain Station", "role": "Team Leader / Person in Charge", "img": "assets/activations/gt-saic-1.webp", "alt": "Reneilwe holding a Meet and Greet paddle at the South Africa Investment Conference information counter", "full": true, "extra": [{"src": "assets/activations/gt-saic-2.webp", "alt": "Reneilwe, full length, at the South Africa Investment Conference information counter"}], "contribution": ["Led the team responsible for delegate assistance and transportation operations during the South Africa Investment Conference.", "Coordinated team responsibilities and monitored the execution of delegate transfer activities.", "Oversaw the movement of delegates from the Gautrain station to their designated hotels.", "Managed operational communication and ensured team members understood their assigned responsibilities.", "Provided assistance and guidance to delegates throughout the transfer process.", "Prioritised delegate safety, efficient coordination and a professional arrival experience."]}
        ] },
      "nedbank": { name: "Nedbank", cover: "assets/activations/nedbank-private-wealth.webp",
        overview: "My experience with Nedbank includes corporate events, private wealth experiences and premium client hospitality.",
        stories: [
          {"event": "Nedbank Top Achievers Event / Wealth Gala Dinner", "date": "8 April 2025", "location": "Nedbank Main Office, Sandton", "role": "Event Assistant, Registration", "img": "assets/activations/nedbank-top-achievers.webp", "alt": "Reneilwe in front of a Top Achievers backdrop", "contribution": ["Managed the assigned guest registration process for invited clients attending the Nedbank Top Achievers event.", "Verified guest information against registration records to maintain accurate attendee management.", "Coordinated guest check-in and managed arrivals to ensure an organised registration experience.", "Acted as a professional first point of contact, welcoming clients and assisting with registration enquiries.", "Maintained an efficient and welcoming registration environment throughout the event."]},
          {"event": "Nedbank Private Wealth NexLegacy Experience", "date": "7 June 2025", "location": "Cradle Boutique Hotel", "role": "Event Assistant, Guest Experience", "img": "assets/activations/nedbank-private-wealth.webp", "alt": "Reneilwe in front of a Nedbank Private Wealth media wall", "contribution": ["Managed guest engagement within the designated spa area at the private wealth experience.", "Welcomed attendees and introduced them to the complimentary 20-minute massage experience.", "Proactively engaged guests and encouraged participation in the available spa activities.", "Coordinated guest movement and communicated with spa personnel to facilitate an organised experience.", "Supported the experience for clients and their families, maintaining a welcoming and professional environment."]}
        ] },
      "standard-bank": { name: "Standard Bank", cover: "assets/activations/standard-bank-event.webp",
        overview: "My experience with Standard Bank includes corporate functions, entertainment events and premium guest experiences.",
        stories: [
          {"event": "Standard Bank Idols End-of-Year Celebration", "date": "30 November 2023", "location": "Sandton Convention Centre", "role": "Event Assistant, Guest Registration", "img": "assets/activations/sb-idols.webp", "alt": "Reneilwe in a blue Standard Bank “Join the Move” T-shirt in front of Standard Bank banners", "full": true, "contribution": ["Managed guest registration for Standard Bank employees attending the end-of-year celebration.", "Verified attendee details against registration records and facilitated the accreditation process.", "Coordinated guest check-in and maintained an organised arrival environment.", "Welcomed employees and handled registration enquiries professionally.", "Represented the brand through confident communication and positive guest engagement."]},
          {"event": "Standard Bank Corporate Event", "date": "15 May 2025", "location": "Standard Bank Offices, 30 Baker Street, Rosebank", "role": "Event Assistant, Registration & Ushering", "img": "assets/activations/standard-bank-event.webp", "alt": "Reneilwe beside a blue Standard Bank wall graphic", "contribution": ["Managed assigned registration responsibilities and facilitated attendee check-in.", "Welcomed guests and coordinated their movement towards the designated event floor.", "Provided venue guidance and assisted attendees with event-related enquiries.", "Maintained an organised guest arrival process and supported smooth movement throughout the venue.", "Took ownership of guest-facing responsibilities while maintaining professional brand representation."]},
          {"event": "Standard Bank Joy of Jazz", "date": "26–28 September 2025", "location": "Sandton Convention Centre", "role": "Event Assistant, Ushering", "img": "assets/activations/standard-bank-joy-of-jazz.webp", "alt": "Reneilwe at the Sandton Convention Centre", "contribution": ["Managed assigned ushering responsibilities throughout the three-day event.", "Welcomed guests and directed attendees to their designated performance venues.", "Coordinated guest movement and assisted attendees navigating the different event spaces.", "Provided event information and responded to enquiries.", "Maintained a professional and welcoming environment while supporting the overall hospitality experience."]},
          {"event": "Standard Bank Prelude to Joy of Jazz", "date": "23 September 2026", "location": "Sandhurst, Sandton", "role": "Event Assistant, Guest Experience & Ushering", "img": "assets/activations/sb-prelude-1.webp", "alt": "Reneilwe in a white shirt, blue neck scarf and navy pleated skirt in a marble lobby", "full": true, "extra": [{"src": "assets/activations/sb-prelude-2.webp", "alt": "Reneilwe smiling in a white shirt and blue neck scarf, close up"}], "contribution": ["Coordinated guest positioning and assisted with ensuring event personnel were appropriately positioned before and during the event.", "Managed guest reception and ushering, ensuring attendees were welcomed and guided into the venue professionally.", "Supported organised guest movement and maintained an efficient event environment.", "Coordinated the distribution of post-event gifts to attendees.", "Distributed QR codes providing guests with access to the jazz music featured at the event through Spotify and other music-streaming platforms.", "Contributed to extending the guest experience beyond the event through a digital music engagement touchpoint."]}
        ] },
      "aws": { name: "AWS", featured: true, cover: "assets/activations/aws-summit.webp",
        overview: "My AWS experience demonstrates exposure to technology conferences, registration operations and delegate management.",
        stories: [
          {"event": "AWS Summit", "date": "18–20 August 2025", "location": "Johannesburg", "role": "Registration & Ushering", "img": "assets/activations/aws-summit.webp", "alt": "Reneilwe wearing an event lanyard at the AWS Summit venue", "contribution": ["Managed attendee registration and facilitated delegate check-in throughout the three-day summit.", "Oversaw badge scanning and accreditation distribution to support organised conference access.", "Verified attendee credentials and assisted delegates with registration requirements.", "Coordinated attendee movement by directing participants to designated conference areas.", "Managed general delegate assistance and responded to event-related enquiries.", "Maintained an organised registration environment while supporting smooth conference operations."]}
        ] },
      "microsoft": { name: "Microsoft", featured: true, cover: "assets/activations/microsoft-ai.webp",
        overview: "My Microsoft experience includes technology events, delegate registration and corporate event operations.",
        stories: [
          {"event": "Microsoft AI Event", "date": "23 January 2025", "location": "Sandton Convention Centre, Johannesburg", "role": "Event Assistant, Registration", "img": "assets/activations/microsoft-ai.webp", "alt": "Reneilwe in a purple Microsoft T-shirt", "contribution": ["Managed assigned attendee registration operations and facilitated delegate check-in.", "Verified attendee identities by requesting valid identification documents before proceeding with registration.", "Checked and processed attendee information to support accurate registration.", "Coordinated the arrival process and assisted delegates with registration enquiries.", "Maintained an organised and professional registration environment."]},
          {"event": "Microsoft AI Tour", "date": "29 January 2026", "location": "Sandton Convention Centre, Johannesburg", "role": "Event Assistant, Registration", "img": "assets/activations/ms-ai-tour.webp", "alt": "Reneilwe in a purple Microsoft T-shirt under the Microsoft AI Tour entrance arch", "full": true, "contribution": ["Managed assigned registration responsibilities and facilitated attendee check-in.", "Verified attendee identities using valid identification documents.", "Assisted with registration procedures and attendee information verification.", "Provided delegate guidance and supported the arrival process.", "Maintained an organised and professional registration experience."]}
        ] },
      "global-citizen": { name: "Global Citizen", featured: true, cover: "assets/activations/global-citizen.webp",
        overview: "My experience with Global Citizen includes international event support, guest reception and event hospitality.",
        stories: [
          {"event": "Global Citizen NOW Johannesburg", "date": "21 November 2025", "location": "Sandton Convention Centre", "role": "Event Assistant, Guest Welcoming & Ushering", "img": "assets/activations/global-citizen.webp", "alt": "Reneilwe holding a Global Citizen sign", "contribution": ["Managed assigned guest reception and ushering responsibilities.", "Welcomed attendees and provided a professional first point of contact.", "Directed guests to their designated event areas and assisted with venue navigation.", "Coordinated guest movement and provided event guidance.", "Responded to attendee enquiries and maintained an organised, welcoming environment."]}
        ] },
      "b20": { name: "B20", featured: true, cover: "assets/activations/b20-summit.webp",
        overview: "My B20 experience includes corporate event operations, delegate coordination and meeting room management.",
        stories: [
          {"event": "B20 Summer Cocktail Event", "date": "18 November 2025", "location": "Sandton Convention Centre", "role": "Event Assistant, Ushering & Guest Welcome", "img": "assets/activations/b20-cocktail.webp", "alt": "Reneilwe in front of a B20 South Africa 2025 media wall", "contribution": ["Managed guest reception responsibilities and welcomed attendees upon arrival.", "Coordinated guest movement and directed attendees to the designated cocktail venue.", "Provided event guidance and responded to guest enquiries.", "Maintained a professional hospitality environment.", "Supported organised guest arrivals and smooth event operations."]},
          {"event": "B20 Summit, Anglo American Delegation", "date": "19–20 November 2025", "location": "Sandton Convention Centre", "role": "Event Assistant, Anglo American Delegation Operations & Meeting Room Coordination", "img": "assets/activations/b20-summit.webp", "alt": "Reneilwe in front of a B20 South Africa 2025 banner", "contribution": ["Played an active role in the day-to-day operational coordination of the dedicated Anglo American delegation.", "Participated in operational discussions and decisions concerning delegates’ daily requirements, including catering arrangements and hospitality.", "Coordinated catering requirements to ensure appropriate meals and refreshments were arranged for delegates.", "Managed access to designated Anglo American meeting spaces, ensuring only authorised delegates and associated individuals entered the allocated venue.", "Verified guest affiliations and maintained controlled access to private meeting areas.", "Took responsibility for supporting meeting room readiness and ensuring designated spaces were organised for scheduled engagements.", "Welcomed delegates and coordinated their movement between meeting rooms and designated event areas.", "Worked closely with B20 event leadership, contributing to hospitality, access management and delegate requirements."]}
        ] },
      "cisco": { name: "Cisco", cover: "assets/activations/cisco.webp",
        overview: "My Cisco experience includes conference operations, breakout room coordination and attendee access management.",
        stories: [
          {"event": "Cisco Connect Southern Africa", "date": "23 August 2025", "location": "Kyalami Grand Prix Circuit", "role": "Breakaway Room Assistant", "img": "assets/activations/cisco-connect.webp", "alt": "Reneilwe in a light blue polo shirt beside a Cisco Connect Southern Africa breakaway sessions screen", "full": true, "extra": [{"src": "assets/activations/cisco.webp", "alt": "Reneilwe beside a Cisco Connect session screen"}], "contribution": ["Managed access to designated breakout sessions by scanning attendee badges and verifying registration credentials.", "Monitored session attendance through regular headcounts to ensure room capacity was maintained.", "Controlled access for walk-in attendees according to available seating and registration requirements.", "Ensured only authorised and registered participants accessed designated breakout sessions.", "Coordinated attendee access and assisted delegates with session-related enquiries.", "Maintained an organised environment to support the smooth delivery of conference sessions."]}
        ] },
      "liqui-fruit": { name: "Liqui Fruit", cover: "assets/activations/liqui-fruit.webp",
        overview: "My experience with Liqui Fruit includes product marketing, consumer engagement and experiential sampling.",
        more: [
          { src: 'assets/activations/liqui-fruit-backdrop.webp', alt: 'Pink and orange Liqui Fruit and Liqui Fruit Sparkling backdrop boards dressed with flowers and fruit, with cartons and cans on black plinths', cap: 'Branded backdrop and product plinths' },
          { src: 'assets/activations/liqui-fruit-display.webp', alt: 'Black arched Liqui Fruit display shelf stocked with cartons and sparkling cans in a garden', cap: 'Product display shelf' }
        ],
        stories: [
          {"event": "Liqui Fruit Sparkling Product Sampling", "date": "27 October 2024", "role": "Brand Promoter / Product Sampling Ambassador", "img": "assets/activations/liqui-fruit.webp", "alt": "Reneilwe at an orange Liqui Fruit stand", "contribution": ["Executed product sampling activities to introduce consumers to Liqui Fruit’s Sparkling beverage range.", "Managed direct consumer engagement and encouraged attendees to explore the new flavour offerings.", "Presented the Cranberry Sparkling, Strawberry Lemonade and Sparkling Apple options.", "Explained flavour differences and helped consumers distinguish the sparkling range from the brand’s existing offerings.", "Responded to product-related questions and encouraged product trial through interactive engagement.", "Maintained a friendly and approachable brand presence throughout the activations."]},
          {"event": "Liqui Fruit Sparkling Product Sampling", "date": "24 November 2024", "role": "Brand Promoter / Product Sampling Ambassador", "img": "assets/activations/lf-nov.webp", "alt": "A four-part collage: Reneilwe in an orange Liqui Fruit polo beside a branded bicycle, baskets of Liqui Fruit Sparkling cans, and three promoters raising drinks", "full": true, "contribution": ["Executed product sampling activities to introduce consumers to Liqui Fruit’s Sparkling beverage range.", "Managed direct consumer engagement and encouraged attendees to explore the new flavour offerings.", "Presented the Cranberry Sparkling, Strawberry Lemonade and Sparkling Apple options.", "Explained flavour differences and helped consumers distinguish the sparkling range from the brand’s existing offerings.", "Responded to product-related questions and encouraged product trial through interactive engagement.", "Maintained a friendly and approachable brand presence throughout the activations."]},
          {"event": "Liqui Fruit Sparkling Product Sampling", "date": "15 December 2024", "role": "Brand Promoter / Product Sampling Ambassador", "img": "assets/activations/lf-dec.webp", "alt": "Reneilwe with three fellow promoters in orange Liqui Fruit polos under branded umbrellas in a garden", "full": true, "contribution": ["Executed product sampling activities to introduce consumers to Liqui Fruit’s Sparkling beverage range.", "Managed direct consumer engagement and encouraged attendees to explore the new flavour offerings.", "Presented the Cranberry Sparkling, Strawberry Lemonade and Sparkling Apple options.", "Explained flavour differences and helped consumers distinguish the sparkling range from the brand’s existing offerings.", "Responded to product-related questions and encouraged product trial through interactive engagement.", "Maintained a friendly and approachable brand presence throughout the activations."]},
          {"event": "Liqui Fruit Sparkling Product Sampling at the Kaytranada event", "date": "11 January 2025", "role": "Brand Promoter / Product Sampling Ambassador", "img": "assets/activations/liqui-fruit-floor.webp", "alt": "A promoter in an orange Liqui Fruit polo shirt reaching out to seated guests holding Liqui Fruit cans, under an orange and purple festival tent at the Kaytranada event", "full": true, "contribution": ["Executed product sampling activities to introduce consumers to Liqui Fruit’s Sparkling beverage range.", "Managed direct consumer engagement and encouraged attendees to explore the new flavour offerings.", "Presented the Cranberry Sparkling, Strawberry Lemonade and Sparkling Apple options.", "Explained flavour differences and helped consumers distinguish the sparkling range from the brand’s existing offerings.", "Responded to product-related questions and encouraged product trial through interactive engagement.", "Maintained a friendly and approachable brand presence throughout the activations."]}
        ] },
      "absa": { name: "ABSA", cover: "assets/activations/absa-registration.webp",
        overview: "My experience with ABSA includes corporate functions, brand launches and registration operations.",
        stories: [
          {"event": "ABSA End-of-Year Function", "date": "12 December 2023", "location": "Kyalami Grand Prix Circuit", "role": "Event Assistant, Guest Registration", "img": "assets/activations/absa-end-year.webp", "alt": "Reneilwe in a Concierge apron beside the accreditation tent", "full": true, "contribution": ["Managed guest registration and welcomed employees upon arrival.", "Verified attendee names and surnames against the registration list.", "Coordinated the check-in process and facilitated accreditation distribution.", "Provided assistance with registration enquiries.", "Maintained a professional and organised guest arrival experience."]},
          {"event": "ABSA Brand Launch", "date": "23 February 2024", "location": "Kyalami Grand Prix Circuit", "role": "Registration Coordinator", "img": "assets/activations/absa-launch.webp", "alt": "Reneilwe in a white ABSA T-shirt and red trousers outside the venue", "full": true, "contribution": ["Coordinated guest registration and managed the attendee check-in process.", "Verified guest information against registration records.", "Oversaw accreditation distribution and assisted with guest arrivals.", "Responded to registration enquiries and provided guidance.", "Maintained an organised registration environment while representing the brand professionally."]},
          {"event": "ABSA Corporate Event", "date": "18–19 November 2024", "role": "Registration & Ushering Assistant", "img": "assets/activations/absa-registration.webp", "alt": "Reneilwe outside an event venue", "contribution": ["Managed assigned registration activities and supported attendee check-in.", "Welcomed guests and coordinated their movement to the appropriate event areas.", "Managed ushering responsibilities and assisted with venue navigation.", "Coordinated the distribution of gifts to attendees.", "Supported a smooth guest experience through organised registration, ushering and gifting activities."]}
        ] },
      "sasol": { name: "Sasol Rewards", cover: "assets/activations/sasol-rewards.webp",
        overview: "My experience with Sasol includes digital engagement, customer education and app adoption.",
        stories: [
          {"event": "Sasol Rewards App Activation", "date": "22 November 2024", "role": "Brand Promoter / Digital Engagement Ambassador", "img": "assets/activations/sasol-rewards.webp", "alt": "Reneilwe in front of a Sasol Rewards gazebo", "contribution": ["Executed customer engagement activities promoting the Sasol Rewards App.", "Guided customers through downloading and installing the application.", "Assisted with account setup and customer registration.", "Demonstrated the application’s functionality and explained its digital rewards benefits.", "Educated customers on the convenience of accessing rewards through the app rather than relying solely on a physical rewards card.", "Provided individual assistance to help customers understand and navigate the platform."]}
        ] }
    }
  },

  /* 04 AFTER HOURS — personal social content. Figures read from the supplied screenshots. */
  social: {
    stats: [
      { value: '1,795', label: 'Instagram followers', metricType: 'ACTUAL' },
      { value: '125.4K', label: 'views on the pinned TikTok', metricType: 'ACTUAL' },
      { value: '7,770', label: 'TikTok likes', metricType: 'ACTUAL' }
    ],
    statsNote: 'From the profile screenshots supplied in November 2026.',
    feed: [
      { kind: 'image', src: 'assets/social/portrait-01.webp', alt: 'Reneilwe smiling in a black blazer and tie', cap: 'Profile imagery', handle: '@reneilwe._mm' },
      { kind: 'video', video: 'assets/social/tt-unboxing.mp4', src: 'assets/social/tt-unboxing.webp', alt: 'TikTok video: unboxing a rose gold watch', cap: 'TikTok · Unboxing', handle: '@reneilwe_mm' },
      { kind: 'image', src: 'assets/social/portrait-02.webp', alt: 'Reneilwe, full-length portrait', cap: 'Profile imagery', handle: '@reneilwe._mm' },
      { kind: 'video', video: 'assets/social/ig-moments.mp4', src: 'assets/social/ig-moments.webp', alt: 'Instagram reel: moments from a getaway', cap: 'Instagram · Moments', handle: '@reneilwe._mm' }
    ]
  },

  /* 05 MARKETING DNA — each evidence line points at work shown elsewhere on the site. */
  /* Five capability groups; each lists its secondary capabilities and the evidence shown elsewhere on the site. */
  dna: [
    { id: 'strategy', clip: 'Think', name: 'Strategy', sub: ['Research', 'Positioning', 'Campaign planning'],
      ev: [['FlexiSolutions competitor benchmarking', 'PROFESSIONAL', 'digital-desk'], ['Internal stakeholder questionnaire', 'PROFESSIONAL', 'digital-desk'], ['FlexiSolutions marketing strategy', 'PROFESSIONAL', 'digital-desk'], ['The Graduate strategic marketing plan', 'ACADEMIC', 'concept-lab'], ['Clover retail channel strategy', 'ACADEMIC', 'concept-lab']] },
    { id: 'digital', clip: 'Point', name: 'Digital', sub: ['SEO', 'Analytics', 'Social', 'AI-assisted build'],
      ev: [['Live website revamp, co-built with a team member', 'PROFESSIONAL', 'digital-desk'], ['SEO keyword framework', 'PROFESSIONAL', 'digital-desk'], ['Campaign KPI design', 'ACADEMIC', 'concept-lab'], ['Instagram and TikTok', 'PERSONAL', 'after-hours'], ['Google Analytics Certification', 'CERTIFICATION', 'dna']] },
    { id: 'content', clip: 'Present', name: 'Content', sub: ['Copywriting', 'Campaign messaging', 'Case study storytelling'],
      ev: [['Website copywriting', 'PROFESSIONAL', 'digital-desk'], ['Case study structure', 'PROFESSIONAL', 'digital-desk'], ['Campaign messaging', 'ACADEMIC', 'concept-lab']] },
    { id: 'brand', clip: 'Idle', lift: true, name: 'Brand', sub: ['Audience definition', 'Value proposition', 'Brand storytelling'],
      ev: [['Positioning: The Graduate', 'ACADEMIC', 'concept-lab'], ['Audience definition and personas', 'ACADEMIC', 'concept-lab'], ['Value propositions', 'ACADEMIC', 'concept-lab'], ['Digital positioning: FlexiSolutions', 'PROFESSIONAL', 'digital-desk']] },
    { id: 'experience', clip: 'Goodbye', name: 'Experience', sub: ['Activations', 'Events', 'Shopper experience', 'Experiential marketing'],
      ev: [['Candlelight, Person in Charge for selected activations', 'ACTIVATION', 'brands'], ['Gautrain, AWS Summit, Microsoft AI, B20, Global Citizen', 'ACTIVATION', 'brands'], ['Nedbank and Standard Bank events', 'ACTIVATION', 'brands'], ['Clover shopper and store experience', 'ACADEMIC', 'concept-lab'], ['The Graduate experiential activations', 'ACADEMIC', 'concept-lab']] }
  ],
  sectionNo: { 'digital-desk': '01', 'concept-lab': '02', content: '03', brands: '04', 'after-hours': '05', dna: '06' },

  /* Recruiter shortcut — from the A4 CV. */
  cv: {
    education: [
      ['Advanced Diploma in Marketing', 'University of Johannesburg', 'Feb 2026 to present'],
      ['Diploma in Marketing', 'University of Johannesburg', 'Feb 2023 to Nov 2025'],
      ['Higher Certificate in Marketing', 'University of Johannesburg', 'Feb 2022 to Nov 2022'],
      ['National Senior Certificate', 'Hoërskool Ben Vorster', 'Jan 2016 to Dec 2021']
    ],
    experience: [
      ['Marketing Internship', 'FlexiSolutions', 'Apr 2026 to Sep 2026'],
      ['Brand Activation and Event Marketing', 'Eventwa Agency', 'Nov 2023 to present']
    ],
    certifications: [
      ['Google Analytics Certification', 'Google Analytics'],
      ['Digital Marketing Certification', 'HubSpot'],
      ['AI Prompting Certificate', 'Semrush']
    ],
    tools: ['SEO and SEM', 'Google Analytics', 'Microsoft Word, PowerPoint, Excel', 'Microsoft Power Platform and Power Apps', 'Canva', 'AI-assisted content development and prompting']
  }
};
