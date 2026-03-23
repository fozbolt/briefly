export interface RefinementLeaf {
  id: string;
  name: string;
  image: string;
}

export interface RefinementBranch {
  id: string;
  name: string;
  image: string;
  leaves: RefinementLeaf[];
}

export interface InterestRefinementConfig {
  levelTwoLabel: string;
  levelThreeLabel: string;
  branches: RefinementBranch[];
}

const IMG = {
  world: 'https://images.unsplash.com/photo-1517935706615-2717063c2225?w=200&h=200&fit=crop',
  europe: 'https://images.unsplash.com/photo-1467269204594-9661b134dd2b?w=200&h=200&fit=crop',
  asia: 'https://images.unsplash.com/photo-1480796927426-f609979314bd?w=200&h=200&fit=crop',
  americas: 'https://images.unsplash.com/photo-1485738422979-f5c462d49f04?w=200&h=200&fit=crop',
  africa: 'https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?w=200&h=200&fit=crop',
  science: 'https://images.unsplash.com/photo-1507413245164-6160d8298b31?w=200&h=200&fit=crop',
  technology: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=200&h=200&fit=crop',
  finance: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=200&h=200&fit=crop',
  health: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=200&h=200&fit=crop',
  crypto: 'https://images.unsplash.com/photo-1621761191319-c6fb62004040?w=200&h=200&fit=crop',
  philosophy: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=200&h=200&fit=crop',
  stoicism: 'https://images.unsplash.com/photo-1583500178450-e59a4309b539?w=200&h=200&fit=crop',
  city: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=200&h=200&fit=crop',
  lab: 'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=200&h=200&fit=crop',
  startup: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=200&h=200&fit=crop',
  market: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=200&h=200&fit=crop',
  gym: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=200&h=200&fit=crop',
  meditation: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=200&h=200&fit=crop',
};

export const interestRefinements: Record<string, InterestRefinementConfig> = {
  'World News': {
    levelTwoLabel: 'Regions',
    levelThreeLabel: 'Specific Local Focus',
    branches: [
      {
        id: 'wn-europe',
        name: 'Europe',
        image: IMG.europe,
        leaves: [
          { id: 'wn-europe-berlin', name: 'Berlin', image: IMG.city },
          { id: 'wn-europe-paris', name: 'Paris', image: IMG.city },
          { id: 'wn-europe-warsaw', name: 'Warsaw', image: IMG.city },
          { id: 'wn-europe-zagreb', name: 'Zagreb', image: IMG.city },
        ],
      },
      {
        id: 'wn-asia',
        name: 'Asia',
        image: IMG.asia,
        leaves: [
          { id: 'wn-asia-tokyo', name: 'Tokyo', image: IMG.city },
          { id: 'wn-asia-seoul', name: 'Seoul', image: IMG.city },
          { id: 'wn-asia-singapore', name: 'Singapore', image: IMG.city },
          { id: 'wn-asia-mumbai', name: 'Mumbai', image: IMG.city },
        ],
      },
      {
        id: 'wn-africa',
        name: 'Africa',
        image: IMG.africa,
        leaves: [
          { id: 'wn-africa-cairo', name: 'Cairo', image: IMG.city },
          { id: 'wn-africa-lagos', name: 'Lagos', image: IMG.city },
          { id: 'wn-africa-nairobi', name: 'Nairobi', image: IMG.city },
          { id: 'wn-africa-cape-town', name: 'Cape Town', image: IMG.city },
        ],
      },
      {
        id: 'wn-americas',
        name: 'Americas',
        image: IMG.americas,
        leaves: [
          { id: 'wn-americas-nyc', name: 'New York', image: IMG.city },
          { id: 'wn-americas-toronto', name: 'Toronto', image: IMG.city },
          { id: 'wn-americas-sao-paulo', name: 'Sao Paulo', image: IMG.city },
          { id: 'wn-americas-mexico-city', name: 'Mexico City', image: IMG.city },
        ],
      },
    ],
  },
  Stoicism: {
    levelTwoLabel: 'Themes',
    levelThreeLabel: 'Practice Focus',
    branches: [
      {
        id: 'st-principles',
        name: 'Core Principles',
        image: IMG.stoicism,
        leaves: [
          { id: 'st-principles-virtue', name: 'Virtue Ethics', image: IMG.stoicism },
          { id: 'st-principles-control', name: 'Dichotomy of Control', image: IMG.stoicism },
          { id: 'st-principles-logos', name: 'Living with Logos', image: IMG.stoicism },
          { id: 'st-principles-memento', name: 'Memento Mori', image: IMG.stoicism },
        ],
      },
      {
        id: 'st-writers',
        name: 'Classical Texts',
        image: IMG.philosophy,
        leaves: [
          { id: 'st-writers-marcus', name: 'Marcus Aurelius', image: IMG.philosophy },
          { id: 'st-writers-seneca', name: 'Seneca', image: IMG.philosophy },
          { id: 'st-writers-epictetus', name: 'Epictetus', image: IMG.philosophy },
          { id: 'st-writers-musonius', name: 'Musonius Rufus', image: IMG.philosophy },
        ],
      },
      {
        id: 'st-modern',
        name: 'Modern Application',
        image: IMG.meditation,
        leaves: [
          { id: 'st-modern-stress', name: 'Stress Management', image: IMG.meditation },
          { id: 'st-modern-leadership', name: 'Leadership', image: IMG.startup },
          { id: 'st-modern-habits', name: 'Daily Habits', image: IMG.meditation },
          { id: 'st-modern-resilience', name: 'Resilience', image: IMG.meditation },
        ],
      },
    ],
  },
  Science: {
    levelTwoLabel: 'Subcategories',
    levelThreeLabel: 'Specific Science Focus',
    branches: [
      {
        id: 'sc-space',
        name: 'Space',
        image: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=200&h=200&fit=crop',
        leaves: [
          { id: 'sc-space-astro', name: 'Astrophysics', image: IMG.science },
          { id: 'sc-space-rockets', name: 'Rocket Systems', image: IMG.technology },
          { id: 'sc-space-exoplanets', name: 'Exoplanets', image: IMG.science },
          { id: 'sc-space-telescopes', name: 'Telescope Missions', image: IMG.science },
        ],
      },
      {
        id: 'sc-bio',
        name: 'Biology',
        image: 'https://images.unsplash.com/photo-1530026405186-ed1f139313f8?w=200&h=200&fit=crop',
        leaves: [
          { id: 'sc-bio-genetics', name: 'Genetics', image: IMG.lab },
          { id: 'sc-bio-neuro', name: 'Neuroscience', image: IMG.lab },
          { id: 'sc-bio-immunology', name: 'Immunology', image: IMG.lab },
          { id: 'sc-bio-longevity', name: 'Longevity Research', image: IMG.health },
        ],
      },
      {
        id: 'sc-physics',
        name: 'Physics',
        image: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=200&h=200&fit=crop',
        leaves: [
          { id: 'sc-physics-quantum', name: 'Quantum Mechanics', image: IMG.science },
          { id: 'sc-physics-materials', name: 'Materials Science', image: IMG.lab },
          { id: 'sc-physics-energy', name: 'Energy Systems', image: IMG.science },
          { id: 'sc-physics-fusion', name: 'Fusion', image: IMG.science },
        ],
      },
      {
        id: 'sc-climate',
        name: 'Climate',
        image: 'https://images.unsplash.com/photo-1569163139394-de44cb5894d4?w=200&h=200&fit=crop',
        leaves: [
          { id: 'sc-climate-modeling', name: 'Climate Modeling', image: IMG.world },
          { id: 'sc-climate-oceans', name: 'Ocean Systems', image: IMG.world },
          { id: 'sc-climate-policy', name: 'Climate Policy', image: IMG.world },
          { id: 'sc-climate-adaptation', name: 'Adaptation', image: IMG.world },
        ],
      },
    ],
  },
  Technology: {
    levelTwoLabel: 'Domains',
    levelThreeLabel: 'Narrow Tech Focus',
    branches: [
      {
        id: 'tech-ai',
        name: 'AI & Automation',
        image: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=200&h=200&fit=crop',
        leaves: [
          { id: 'tech-ai-agents', name: 'Agentic Systems', image: IMG.technology },
          { id: 'tech-ai-llms', name: 'LLM Products', image: IMG.technology },
          { id: 'tech-ai-robotics', name: 'Robotics', image: IMG.technology },
          { id: 'tech-ai-mlops', name: 'MLOps', image: IMG.technology },
        ],
      },
      {
        id: 'tech-startups',
        name: 'Startups',
        image: IMG.startup,
        leaves: [
          { id: 'tech-startups-funding', name: 'Funding Rounds', image: IMG.market },
          { id: 'tech-startups-products', name: 'Product Launches', image: IMG.startup },
          { id: 'tech-startups-b2b', name: 'B2B SaaS', image: IMG.startup },
          { id: 'tech-startups-consumer', name: 'Consumer Apps', image: IMG.startup },
        ],
      },
      {
        id: 'tech-security',
        name: 'Cybersecurity',
        image: 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=200&h=200&fit=crop',
        leaves: [
          { id: 'tech-security-breaches', name: 'Breach Reports', image: IMG.technology },
          { id: 'tech-security-cloud', name: 'Cloud Security', image: IMG.technology },
          { id: 'tech-security-identity', name: 'Identity & Access', image: IMG.technology },
          { id: 'tech-security-regulation', name: 'Compliance', image: IMG.technology },
        ],
      },
    ],
  },
  Finance: {
    levelTwoLabel: 'Markets',
    levelThreeLabel: 'Investment Focus',
    branches: [
      {
        id: 'fin-equity',
        name: 'Equities',
        image: IMG.market,
        leaves: [
          { id: 'fin-equity-mega', name: 'Mega Caps', image: IMG.market },
          { id: 'fin-equity-growth', name: 'Growth Stocks', image: IMG.market },
          { id: 'fin-equity-dividend', name: 'Dividend Stocks', image: IMG.market },
          { id: 'fin-equity-emerging', name: 'Emerging Markets', image: IMG.world },
        ],
      },
      {
        id: 'fin-macro',
        name: 'Macro',
        image: IMG.finance,
        leaves: [
          { id: 'fin-macro-rates', name: 'Interest Rates', image: IMG.finance },
          { id: 'fin-macro-cpi', name: 'Inflation', image: IMG.finance },
          { id: 'fin-macro-jobs', name: 'Employment Data', image: IMG.finance },
          { id: 'fin-macro-central', name: 'Central Banks', image: IMG.finance },
        ],
      },
      {
        id: 'fin-etf',
        name: 'ETFs',
        image: IMG.finance,
        leaves: [
          { id: 'fin-etf-broad', name: 'Broad Market ETFs', image: IMG.finance },
          { id: 'fin-etf-sectors', name: 'Sector ETFs', image: IMG.finance },
          { id: 'fin-etf-country', name: 'Country ETFs', image: IMG.world },
          { id: 'fin-etf-bonds', name: 'Bond ETFs', image: IMG.finance },
        ],
      },
    ],
  },
  Health: {
    levelTwoLabel: 'Health Domains',
    levelThreeLabel: 'Personal Focus',
    branches: [
      {
        id: 'hl-fitness',
        name: 'Fitness',
        image: IMG.gym,
        leaves: [
          { id: 'hl-fitness-strength', name: 'Strength', image: IMG.gym },
          { id: 'hl-fitness-cardio', name: 'Cardio', image: IMG.gym },
          { id: 'hl-fitness-mobility', name: 'Mobility', image: IMG.gym },
          { id: 'hl-fitness-recovery', name: 'Recovery', image: IMG.health },
        ],
      },
      {
        id: 'hl-nutrition',
        name: 'Nutrition',
        image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=200&h=200&fit=crop',
        leaves: [
          { id: 'hl-nutrition-protein', name: 'Protein Planning', image: IMG.health },
          { id: 'hl-nutrition-gut', name: 'Gut Health', image: IMG.health },
          { id: 'hl-nutrition-weight', name: 'Weight Management', image: IMG.health },
          { id: 'hl-nutrition-hydration', name: 'Hydration', image: IMG.health },
        ],
      },
      {
        id: 'hl-mental',
        name: 'Mental Wellbeing',
        image: IMG.meditation,
        leaves: [
          { id: 'hl-mental-sleep', name: 'Sleep', image: IMG.meditation },
          { id: 'hl-mental-stress', name: 'Stress', image: IMG.meditation },
          { id: 'hl-mental-focus', name: 'Focus', image: IMG.meditation },
          { id: 'hl-mental-mindfulness', name: 'Mindfulness', image: IMG.meditation },
        ],
      },
    ],
  },
  'AI & ML': {
    levelTwoLabel: 'AI Tracks',
    levelThreeLabel: 'Specific AI Scope',
    branches: [
      {
        id: 'ai-research',
        name: 'Research',
        image: IMG.technology,
        leaves: [
          { id: 'ai-research-multimodal', name: 'Multimodal', image: IMG.technology },
          { id: 'ai-research-reasoning', name: 'Reasoning Models', image: IMG.technology },
          { id: 'ai-research-evals', name: 'Evals & Benchmarks', image: IMG.technology },
          { id: 'ai-research-safety', name: 'AI Safety', image: IMG.technology },
        ],
      },
      {
        id: 'ai-product',
        name: 'Product & UX',
        image: IMG.startup,
        leaves: [
          { id: 'ai-product-copilots', name: 'Copilots', image: IMG.startup },
          { id: 'ai-product-automation', name: 'Workflow Automation', image: IMG.startup },
          { id: 'ai-product-voice', name: 'Voice Interfaces', image: IMG.startup },
          { id: 'ai-product-search', name: 'AI Search', image: IMG.startup },
        ],
      },
      {
        id: 'ai-infra',
        name: 'Infrastructure',
        image: IMG.technology,
        leaves: [
          { id: 'ai-infra-gpu', name: 'GPU Compute', image: IMG.technology },
          { id: 'ai-infra-serve', name: 'Model Serving', image: IMG.technology },
          { id: 'ai-infra-finetune', name: 'Fine-tuning', image: IMG.technology },
          { id: 'ai-infra-cost', name: 'Cost Optimization', image: IMG.technology },
        ],
      },
    ],
  },
  Crypto: {
    levelTwoLabel: 'Crypto Domains',
    levelThreeLabel: 'Token / Sector Focus',
    branches: [
      {
        id: 'cr-l1',
        name: 'Layer 1',
        image: IMG.crypto,
        leaves: [
          { id: 'cr-l1-btc', name: 'Bitcoin', image: IMG.crypto },
          { id: 'cr-l1-eth', name: 'Ethereum', image: IMG.crypto },
          { id: 'cr-l1-sol', name: 'Solana', image: IMG.crypto },
          { id: 'cr-l1-alt', name: 'Other L1s', image: IMG.crypto },
        ],
      },
      {
        id: 'cr-defi',
        name: 'DeFi',
        image: IMG.crypto,
        leaves: [
          { id: 'cr-defi-lending', name: 'Lending', image: IMG.crypto },
          { id: 'cr-defi-dex', name: 'DEX Activity', image: IMG.crypto },
          { id: 'cr-defi-stable', name: 'Stablecoins', image: IMG.crypto },
          { id: 'cr-defi-yield', name: 'Yield Strategies', image: IMG.crypto },
        ],
      },
      {
        id: 'cr-regulation',
        name: 'Policy',
        image: IMG.finance,
        leaves: [
          { id: 'cr-reg-us', name: 'US Regulation', image: IMG.finance },
          { id: 'cr-reg-eu', name: 'EU MiCA', image: IMG.finance },
          { id: 'cr-reg-institutions', name: 'Institutional Flows', image: IMG.finance },
          { id: 'cr-reg-etf', name: 'Spot ETFs', image: IMG.finance },
        ],
      },
    ],
  },
  Philosophy: {
    levelTwoLabel: 'Schools',
    levelThreeLabel: 'Topic Focus',
    branches: [
      {
        id: 'ph-ethics',
        name: 'Ethics',
        image: IMG.philosophy,
        leaves: [
          { id: 'ph-ethics-utilitarianism', name: 'Utilitarianism', image: IMG.philosophy },
          { id: 'ph-ethics-deontology', name: 'Deontology', image: IMG.philosophy },
          { id: 'ph-ethics-virtue', name: 'Virtue Ethics', image: IMG.philosophy },
          { id: 'ph-ethics-care', name: 'Ethics of Care', image: IMG.philosophy },
        ],
      },
      {
        id: 'ph-mind',
        name: 'Mind & Consciousness',
        image: IMG.science,
        leaves: [
          { id: 'ph-mind-dualism', name: 'Dualism vs Physicalism', image: IMG.philosophy },
          { id: 'ph-mind-ai', name: 'Machine Consciousness', image: IMG.technology },
          { id: 'ph-mind-free-will', name: 'Free Will', image: IMG.philosophy },
          { id: 'ph-mind-identity', name: 'Personal Identity', image: IMG.philosophy },
        ],
      },
      {
        id: 'ph-society',
        name: 'Political Philosophy',
        image: IMG.world,
        leaves: [
          { id: 'ph-society-justice', name: 'Justice', image: IMG.world },
          { id: 'ph-society-liberalism', name: 'Liberalism', image: IMG.world },
          { id: 'ph-society-communitarian', name: 'Communitarianism', image: IMG.world },
          { id: 'ph-society-democracy', name: 'Democracy', image: IMG.world },
        ],
      },
    ],
  },
};

export interface FocusSubcategory {
  id: string;
  name: string;
}

export interface FocusArea {
  id: string;
  name: string;
  image: string;
  subcategories: FocusSubcategory[];
}

export interface FocusSection {
  id: string;
  title: string;
  icon: string;
  areas: FocusArea[];
}

export const focusSections: FocusSection[] = [
  {
    id: 'knowledge',
    title: 'Knowledge & Learning',
    icon: 'book-outline',
    areas: [
      {
        id: 'books',
        name: 'Book Summaries',
        image: IMG.philosophy,
        subcategories: [
          { id: 'books-business', name: 'Business' },
          { id: 'books-psychology', name: 'Psychology' },
          { id: 'books-history', name: 'History' },
          { id: 'books-science', name: 'Science' },
        ],
      },
      {
        id: 'micro-learning',
        name: 'Micro Learning',
        image: IMG.lab,
        subcategories: [
          { id: 'micro-5min', name: '5-minute Lessons' },
          { id: 'micro-case', name: 'Case Studies' },
          { id: 'micro-vocab', name: 'Vocabulary' },
          { id: 'micro-trends', name: 'Trend Briefs' },
        ],
      },
      {
        id: 'languages',
        name: 'Language Learning',
        image: IMG.world,
        subcategories: [
          { id: 'lang-english', name: 'English' },
          { id: 'lang-spanish', name: 'Spanish' },
          { id: 'lang-german', name: 'German' },
          { id: 'lang-business', name: 'Business Writing' },
        ],
      },
      {
        id: 'critical-thinking',
        name: 'Critical Thinking',
        image: IMG.philosophy,
        subcategories: [
          { id: 'ct-logic', name: 'Logic' },
          { id: 'ct-argument', name: 'Argument Mapping' },
          { id: 'ct-decision', name: 'Decision Models' },
          { id: 'ct-bias', name: 'Cognitive Biases' },
        ],
      },
    ],
  },
  {
    id: 'career',
    title: 'Career & Productivity',
    icon: 'briefcase-outline',
    areas: [
      {
        id: 'job-growth',
        name: 'Job Growth',
        image: IMG.startup,
        subcategories: [
          { id: 'job-growth-promo', name: 'Promotion Planning' },
          { id: 'job-growth-leadership', name: 'Leadership Skills' },
          { id: 'job-growth-networking', name: 'Networking' },
          { id: 'job-growth-negotiation', name: 'Salary Negotiation' },
        ],
      },
      {
        id: 'execution',
        name: 'Execution Systems',
        image: IMG.market,
        subcategories: [
          { id: 'execution-priority', name: 'Prioritization' },
          { id: 'execution-focus', name: 'Focus Blocks' },
          { id: 'execution-meetings', name: 'Meeting Hygiene' },
          { id: 'execution-review', name: 'Weekly Reviews' },
        ],
      },
      {
        id: 'communication',
        name: 'Communication',
        image: IMG.world,
        subcategories: [
          { id: 'comm-writing', name: 'Writing' },
          { id: 'comm-story', name: 'Storytelling' },
          { id: 'comm-presenting', name: 'Presenting' },
          { id: 'comm-feedback', name: 'Feedback' },
        ],
      },
      {
        id: 'founder',
        name: 'Founder Toolkit',
        image: IMG.startup,
        subcategories: [
          { id: 'founder-product', name: 'Product Strategy' },
          { id: 'founder-sales', name: 'Early Sales' },
          { id: 'founder-hiring', name: 'Hiring' },
          { id: 'founder-fundraising', name: 'Fundraising' },
        ],
      },
    ],
  },
];

export type IntegrationCategory =
  | 'all'
  | 'phone'
  | 'world-news'
  | 'finance'
  | 'tech'
  | 'productivity'
  | 'social';

export interface IntegrationOption {
  id: string;
  title: string;
  description: string;
  emoji: string;
  color: string;
  categories: IntegrationCategory[];
  connectionType: 'oauth' | 'api' | 'native';
  provider?: 'gmail' | 'outlook' | 'slack' | 'messenger' | 'linkedin';
}

export const integrationTabs: Array<{ id: IntegrationCategory; label: string; emoji: string }> = [
  { id: 'all', label: 'All', emoji: '✨' },
  { id: 'phone', label: 'Phone', emoji: '📱' },
  { id: 'world-news', label: 'News', emoji: '🌍' },
  { id: 'finance', label: 'Finance', emoji: '💰' },
  { id: 'tech', label: 'Tech', emoji: '💻' },
  { id: 'productivity', label: 'Productivity', emoji: '📅' },
  { id: 'social', label: 'Social', emoji: '🫱🏼‍🫲🏽' },
];

export const integrationOptions: IntegrationOption[] = [
  {
    id: 'phone-todos',
    title: 'Phone Todos',
    description: 'Import reminder and todo items from your phone into daily task widgets.',
    emoji: '✅',
    color: '#0EA5E9',
    categories: ['all', 'phone', 'productivity'],
    connectionType: 'native',
  },
  {
    id: 'phone-schedule',
    title: 'Phone Schedule',
    description: 'Read native calendar events from your phone and show upcoming agenda items.',
    emoji: '🗓️',
    color: '#6366F1',
    categories: ['all', 'phone', 'productivity'],
    connectionType: 'native',
  },
  {
    id: 'phone-notes',
    title: 'Phone Notes',
    description: 'Sync pinned notes and highlights from your phone into the digest knowledge feed.',
    emoji: '📝',
    color: '#14B8A6',
    categories: ['all', 'phone', 'productivity'],
    connectionType: 'native',
  },
  {
    id: 'gmail',
    title: 'Gmail',
    description: 'Connect your Gmail inbox and surface unread summaries in your digest.',
    emoji: '📧',
    color: '#EA4335',
    categories: ['all', 'productivity', 'world-news'],
    connectionType: 'oauth',
    provider: 'gmail',
  },
  {
    id: 'outlook',
    title: 'Outlook',
    description: 'Sync Outlook unread emails and priority updates from Microsoft Graph.',
    emoji: '📨',
    color: '#0078D4',
    categories: ['all', 'productivity'],
    connectionType: 'oauth',
    provider: 'outlook',
  },
  {
    id: 'slack',
    title: 'Slack',
    description: 'Bring unread channel and DM highlights into your Unread Messages section.',
    emoji: '💬',
    color: '#611F69',
    categories: ['all', 'social', 'productivity'],
    connectionType: 'oauth',
    provider: 'slack',
  },
  {
    id: 'messenger',
    title: 'Facebook Page Messenger',
    description: 'Add unread conversations from a connected Facebook Page Messenger inbox.',
    emoji: '🟦',
    color: '#0084FF',
    categories: ['all', 'social'],
    connectionType: 'oauth',
    provider: 'messenger',
  },
  {
    id: 'google-news',
    title: 'Google News Topics',
    description: 'Pull top stories by selected regions and topics.',
    emoji: '📰',
    color: '#1E88E5',
    categories: ['all', 'world-news'],
    connectionType: 'api',
  },
  {
    id: 'reddit',
    title: 'Reddit Signals',
    description: 'Track curated subreddits for community pulse.',
    emoji: '👽',
    color: '#FF4500',
    categories: ['all', 'world-news', 'tech', 'social'],
    connectionType: 'api',
  },
  {
    id: 'yahoo-finance',
    title: 'Yahoo Finance',
    description: 'Live quote snapshots for stocks, ETFs, and indices.',
    emoji: '📈',
    color: '#673AB7',
    categories: ['all', 'finance'],
    connectionType: 'api',
  },
  {
    id: 'coingecko',
    title: 'CoinGecko',
    description: 'Crypto market coverage and alertable price changes.',
    emoji: '🪙',
    color: '#4CAF50',
    categories: ['all', 'finance'],
    connectionType: 'api',
  },
  {
    id: 'github',
    title: 'GitHub Activity',
    description: 'Follow repos, releases, and engineering discussions.',
    emoji: '🐙',
    color: '#24292E',
    categories: ['all', 'tech'],
    connectionType: 'oauth',
  },
  {
    id: 'product-hunt',
    title: 'Product Hunt',
    description: 'Daily product launches and maker highlights.',
    emoji: '🚀',
    color: '#DA552F',
    categories: ['all', 'tech'],
    connectionType: 'api',
  },
  {
    id: 'google-calendar',
    title: 'Google Calendar',
    description: 'Generate daily scheduling summary from your calendar.',
    emoji: '📅',
    color: '#4285F4',
    categories: ['all', 'productivity'],
    connectionType: 'oauth',
  },
  {
    id: 'notion',
    title: 'Notion Tasks',
    description: 'Collect due tasks and priorities into your digest.',
    emoji: '🧾',
    color: '#212121',
    categories: ['all', 'productivity'],
    connectionType: 'oauth',
  },
  {
    id: 'linear',
    title: 'Linear',
    description: 'Track assigned issues and release timelines.',
    emoji: '📌',
    color: '#5E6AD2',
    categories: ['all', 'productivity'],
    connectionType: 'oauth',
  },
  {
    id: 'linkedin',
    title: 'LinkedIn Mentions',
    description: 'Highlight connection activity and relevant posts.',
    emoji: '💼',
    color: '#0A66C2',
    categories: ['all', 'social'],
    connectionType: 'oauth',
    provider: 'linkedin',
  },
  {
    id: 'x',
    title: 'X / Twitter Lists',
    description: 'Monitor selected lists and keyword streams.',
    emoji: '🧵',
    color: '#111111',
    categories: ['all', 'social'],
    connectionType: 'api',
  },
];

export interface AssetOption {
  id: string;
  symbol: string;
  name: string;
  type: string;
  icon: string;
  color: string;
}

export const popularAssets: AssetOption[] = [
  { id: 'aapl', symbol: 'AAPL', name: 'Apple', type: 'Equity', icon: '🍎', color: '#111827' },
  { id: 'msft', symbol: 'MSFT', name: 'Microsoft', type: 'Equity', icon: '🪟', color: '#0284C7' },
  { id: 'nvda', symbol: 'NVDA', name: 'NVIDIA', type: 'Equity', icon: '📈', color: '#16A34A' },
  { id: 'amzn', symbol: 'AMZN', name: 'Amazon', type: 'Equity', icon: '📦', color: '#F59E0B' },
  { id: 'meta', symbol: 'META', name: 'Meta', type: 'Equity', icon: '∞', color: '#2563EB' },
  { id: 'googl', symbol: 'GOOGL', name: 'Alphabet', type: 'Equity', icon: '🔍', color: '#1D4ED8' },
  { id: 'spy', symbol: 'SPY', name: 'SPDR S&P 500 ETF', type: 'ETF', icon: '🧭', color: '#0EA5E9' },
  { id: 'qqq', symbol: 'QQQ', name: 'Invesco QQQ', type: 'ETF', icon: '⚙️', color: '#4338CA' },
  { id: 'vti', symbol: 'VTI', name: 'Vanguard Total Market ETF', type: 'ETF', icon: '🧺', color: '#0F766E' },
  { id: 'vea', symbol: 'VEA', name: 'Vanguard Developed Markets ETF', type: 'ETF', icon: '🌍', color: '#0D9488' },
  { id: 'vwo', symbol: 'VWO', name: 'Vanguard Emerging Markets ETF', type: 'ETF', icon: '🌎', color: '#14B8A6' },
  { id: 'iemg', symbol: 'IEMG', name: 'iShares Core MSCI Emerging Markets ETF', type: 'ETF', icon: '🗺️', color: '#0F766E' },
  { id: 'arkk', symbol: 'ARKK', name: 'ARK Innovation ETF', type: 'ETF', icon: '🚀', color: '#7C3AED' },
  { id: 'xle', symbol: 'XLE', name: 'Energy Select Sector SPDR', type: 'ETF', icon: '⚡', color: '#B45309' },
  { id: 'xlf', symbol: 'XLF', name: 'Financial Select Sector SPDR', type: 'ETF', icon: '🏦', color: '#1E3A8A' },
  { id: 'btc', symbol: 'BTC-USD', name: 'Bitcoin', type: 'Crypto', icon: '₿', color: '#F59E0B' },
  { id: 'eth', symbol: 'ETH-USD', name: 'Ethereum', type: 'Crypto', icon: 'Ξ', color: '#6366F1' },
  { id: 'sol', symbol: 'SOL-USD', name: 'Solana', type: 'Crypto', icon: '◎', color: '#A855F7' },
  { id: 'xau', symbol: 'GC=F', name: 'Gold Futures', type: 'Commodity', icon: '🥇', color: '#D97706' },
  { id: 'cl', symbol: 'CL=F', name: 'Crude Oil Futures', type: 'Commodity', icon: '🛢️', color: '#374151' },
  { id: 'dxy', symbol: 'DX-Y.NYB', name: 'US Dollar Index', type: 'Currency Index', icon: '💵', color: '#15803D' },
  { id: 'us10y', symbol: '^TNX', name: 'US 10Y Treasury Yield', type: 'Rates', icon: '🏛️', color: '#1F2937' },
];
