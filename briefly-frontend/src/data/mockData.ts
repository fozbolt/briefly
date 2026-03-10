export const mockUser = {
  id: '1',
  name: 'Alex',
  fullName: 'Alex Chen',
  email: 'alex.jordan@gmail.com',
  avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face',
  level: 'Explorer',
  summaries: 42,
  timeSaved: '12h 40m',
  streak: 7,
  xp: 680,
  maxXp: 1000,
  nextLevel: 'Scholar',
};

export const mockInterests = [
  { id: '1', name: 'World News', image: 'https://picsum.photos/seed/world-news/200/200', selected: false },
  { id: '2', name: 'Stoicism', image: 'https://picsum.photos/seed/stoicism/200/200', selected: false },
  { id: '3', name: 'Science', image: 'https://images.unsplash.com/photo-1507413245164-6160d8298b31?w=200&h=200&fit=crop', selected: false },
  { id: '4', name: 'Technology', image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=200&h=200&fit=crop', selected: false },
  { id: '5', name: 'Finance', image: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=200&h=200&fit=crop', selected: false },
  { id: '6', name: 'Health', image: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=200&h=200&fit=crop', selected: false },
  { id: '7', name: 'AI & ML', image: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=200&h=200&fit=crop', selected: false },
  { id: '8', name: 'Crypto', image: 'https://images.unsplash.com/photo-1621761191319-c6fb62004040?w=200&h=200&fit=crop', selected: false },
  { id: '9', name: 'Philosophy', image: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=200&h=200&fit=crop', selected: false },
];

export const mockRegions = [
  { id: '1', name: 'Europe', image: 'https://images.unsplash.com/photo-1467269204594-9661b134dd2b?w=200&h=200&fit=crop' },
  { id: '2', name: 'Asia', image: 'https://images.unsplash.com/photo-1480796927426-f609979314bd?w=200&h=200&fit=crop' },
  { id: '3', name: 'Africa', image: 'https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?w=200&h=200&fit=crop' },
  { id: '4', name: 'Americas', image: 'https://images.unsplash.com/photo-1485738422979-f5c462d49f04?w=200&h=200&fit=crop' },
];

export const mockLocalFocus = [
  { id: '1', name: 'Tokyo', image: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=200&h=200&fit=crop' },
  { id: '2', name: 'Seoul', image: 'https://images.unsplash.com/photo-1534274988757-a28bf1a57c17?w=200&h=200&fit=crop' },
  { id: '3', name: 'Singapore', image: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=200&h=200&fit=crop' },
  { id: '4', name: 'Mumbai', image: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=200&h=200&fit=crop' },
];

export const mockIntegrations = [
  { id: '1', name: 'Calendar Digest', icon: 'calendar-outline', description: 'Summarize your upcoming schedule into a daily view.', connected: false },
  { id: '2', name: 'Todo List Digest', icon: 'checkbox-outline', description: 'Priority view of your daily tasks and goals.', connected: false },
  { id: '3', name: 'Reminders Digest', icon: 'mail-outline', description: 'Never miss a critical nudge or upcoming deadline.', connected: false },
  { id: '4', name: 'Outlook', icon: 'mail-outline', description: 'Sync your enterprise mail and keep track of your meetings.', connected: false },
  { id: '5', name: 'Slack', icon: 'chatbubbles-outline', description: "Get highlights from channels you've been mentioned in.", connected: false },
];

export const mockAssets = [
  { id: '1', name: 'Gold (XAU)', type: 'Commodity Track', icon: '🪙', color: '#FF9800', added: false },
  { id: '2', name: 'Bitcoin (BTC)', type: 'Digital Asset', icon: '₿', color: '#F7931A', added: true },
  { id: '3', name: 'Nvidia (NVDA)', type: 'Equity Market', icon: '📈', color: '#76B900', added: false },
  { id: '4', name: 'Ethereum (ETH)', type: 'Digital Asset', icon: 'Ξ', color: '#627EEA', added: false },
  { id: '5', name: 'S&P 500', type: 'Index', icon: '📊', color: '#2196F3', added: false },
];

export const mockGrowthAreas = {
  knowledgeLearning: [
    { id: '1', name: 'Book Recommendations', image: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=200&h=200&fit=crop', selected: false },
    { id: '2', name: 'Micro Learning Nuggets', image: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=200&h=200&fit=crop', selected: false },
  ],
  careerProductivity: [
    { id: '3', name: 'Job Tips', image: 'https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?w=200&h=200&fit=crop', selected: false },
  ],
};

export const mockDigestSchedule = [
  { id: '1', name: 'Morning Digest', subtitle: 'Start your day informed', icon: '☀️', time: '08:30 AM', enabled: true },
  { id: '2', name: 'Midday Break', subtitle: 'A quick lunch update', icon: '🌤️', time: '12:45 PM', enabled: false },
  { id: '3', name: 'Evening Recap', subtitle: 'Wind down with the news', icon: '🌙', time: '07:00 PM', enabled: true },
];

export const mockFeedCategories = [
  { id: '1', name: 'World News', subtitle: 'Global events & politics', icon: '📰', value: 8, max: 10, image: 'https://images.unsplash.com/photo-1504711434969-e33886168d3c?w=200&h=200&fit=crop' },
  { id: '2', name: 'Crypto & Finance', subtitle: 'Market trends & blockchain', icon: '💰', value: 3, max: 10, image: 'https://images.unsplash.com/photo-1621761191319-c6fb62004040?w=200&h=200&fit=crop' },
  { id: '3', name: 'Deep Knowledge', subtitle: 'Long-form essays & philosophy', icon: '📚', value: 5, max: 10, image: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=200&h=200&fit=crop' },
];

export const mockSocialSettings = {
  topSocialMentions: [
    { id: '1', name: 'Twitter / X Keywords', subtitle: '#AI, #Web3, #ProductDesign, #SaaS', icon: 'logo-twitter' },
    { id: '2', name: 'LinkedIn Connections', subtitle: 'Mentions from 1st-degree network...', icon: 'logo-linkedin' },
  ],
  careerProductivity: [
    { id: '3', name: 'Daily Job Tips', subtitle: 'Career growth insights & interview prep', icon: 'briefcase', enabled: true },
    { id: '4', name: 'LinkedIn Newsletter Sync', subtitle: 'Summarize subbed newsletters', icon: 'mail', enabled: false },
  ],
  personalProductivity: [
    { id: '5', name: 'Calendar Summaries', subtitle: 'Morning brief of your upcoming meetings', icon: 'calendar', enabled: true },
    { id: '6', name: 'Task Aggregator', subtitle: 'Sync Notion & Linear tasks to digest', icon: 'checkmark-circle', enabled: true },
  ],
};

export const mockWeather = {
  temp: 72,
  unit: 'F',
  condition: 'Partly Cloudy',
  description: 'Perfect for an evening commute. High of 78°.',
  icon: '⛅',
};

export const mockTasks = [
  { id: '1', title: 'Team Sync', subtitle: 'Conference Rm 4 • 45 min', time: '9:00', done: false },
  { id: '2', title: 'Review Project Proposal', subtitle: 'Priority • Due today', time: '', done: false },
  { id: '3', title: 'Pick up laundry', subtitle: 'Wednesday • 4:30 PM', time: '', done: false },
];

export const mockEmails = [
  { id: '1', title: 'Project Phoenix Update', sender: 'Sarah', time: '2h ago', preview: 'Sarah requested your review on the Q4 roadmap. Deadline moved to Friday. 3 action items identified.' },
  { id: '2', title: 'Trip to San Francisco', sender: 'Travel', time: '3h ago', preview: 'Your flight UA1410 is confirmed. Hotel check-in at 3 PM. Weather: expected to be cloudy.' },
];

export const mockThreeThings = [
  { id: '1', title: 'Global Trade Surge', description: 'Manufacturing indices hit an 18-month high as supply chains fully stabilize across the Pacific.', signal: 'SIGNAL 01', icon: '🌍', url: 'https://www.reddit.com/r/worldnews/' },
  { id: '2', title: 'Tech Policy Shift', description: 'EU regulators propose new guidelines for generative AI transparency in political campaigning.', signal: 'SIGNAL 02', icon: '⚡', url: 'https://www.reddit.com/r/technology/' },
  { id: '3', title: 'Climate Accord Updates', description: 'Coastal cities announce $40B joint initiative for next-gen sea level infrastructure defense.', signal: 'SIGNAL 03', icon: '🌱', url: 'https://www.reddit.com/r/science/' },
];

export const mockPortfolio = {
  total: '$42,850.40',
  change: '+2.4%',
  stocks: [
    { name: 'S&P 500', change: '+0.85%', positive: true },
    { name: 'NASDAQ', change: '-0.12%', positive: false },
  ],
};

export const mockBook = {
  title: 'Atomic Habits by James Clear',
  readTime: '12 min read summary',
  image: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=200&h=300&fit=crop',
  sourceUrl: 'https://jamesclear.com/atomic-habits',
};

export const mockCareerTip = {
  title: 'Mastering Remote Communication in 2024',
  readTime: '3 minutes to read',
  tag: 'PRO TIP',
  sourceUrl: 'https://hbr.org/topic/communication',
};

export const mockSocialPulse = {
  twitter: {
    text: '"Generative AI is shifting from hype to real-world integration in mid-sized enterprises..."',
    author: '@techinsider',
    time: '2h ago',
  },
  linkedin: {
    text: '"Thrilled to announce that our team has hit the Q3 targets ahead of schedule. Culture is everything."',
    author: 'Sarah Jenkins',
    time: '4h ago',
  },
};

export const mockRecommendations = [
  { id: '1', title: 'How AI will transform intelligence agencies', subtitle: 'Exploring the shift from data collection...', interest: 'AI & DEFENSE' },
  { id: '2', title: "The return of the '15-minute city' in post-industrial hubs", subtitle: 'How mid-sized cities are redesigning...', interest: 'URBANISM' },
  { id: '3', title: 'Why our brains crave narrative over raw data', subtitle: 'New research into the neurobiology of...', interest: 'NEUROSCIENCE' },
];

export const mockSavedItems = [
  { id: '1', type: 'NEWS', title: 'The Future of Quantum Computing: Why 2024 is the...', readTime: '5M READ', savedAt: 'Saved 2 hours ago', image: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=200&h=200&fit=crop', color: '#2196F3' },
  { id: '2', type: 'QUOTE', title: '"Simplicity is the ultimate sophistication."', author: 'Leonardo da Vinci', savedAt: 'Saved yesterday', color: '#FF9800' },
  { id: '3', type: 'EMAIL DIGEST', title: 'Productivity Weekly: Mastering...', subtitle: 'From: James Clear • 12 min read', savedAt: 'Saved Yesterday', color: '#9C27B0' },
  { id: '4', type: 'DAILY FACT', title: 'Honey never spoils. Archaeologists have found pots of honey in ancient Egyptian tombs that are over 3,000 years old and still perfectly edible.', tags: ['HISTORY', 'SCIENCE'], savedAt: '', color: '#4CAF50' },
  { id: '5', type: 'NEWS', title: 'Global Connectivity: The Next Decade of Satellite Internet', readTime: '8M READ', savedAt: 'Archived 3 days ago', image: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=200&h=200&fit=crop', color: '#2196F3' },
];

export const mockListenSections = [
  { id: '1', name: 'World News', status: 'Now Playing', duration: '1:45', icon: '🌍', playing: true },
  { id: '2', name: 'Finance & Markets', status: 'Up Next', duration: '2:10', icon: '💰', playing: false },
  { id: '3', name: 'AI Curiosity', status: 'Coming up', duration: '0:50', icon: '🧠', playing: false },
];

export const mockChatMessages = [
  {
    id: '1',
    sender: 'bri',
    text: "Hello! I'm Bri, your AI assistant. I've finished processing your morning digest. How can I help you navigate your updates today?",
    time: 'Just now',
  },
  {
    id: '2',
    sender: 'user',
    text: 'Can you give me a quick overview of my morning news?',
    time: '2 min ago',
  },
  {
    id: '3',
    sender: 'bri',
    text: 'Of course! Your morning digest covers 3 main topics:\n\n📈 The tech market rally continues with significant gains in AI stocks.\n\n🌍 New environmental regulations were passed in the European Parliament.\n\n⚽ Your local sports teams had a successful night of',
    time: '2 min ago',
  },
];

export const mockChatSuggestions = [
  'Summarize my morning emails',
  "What's the outlook",
];

export const mockTopInterests = [
  { id: '1', name: 'AI & Machine Learning', percentage: 45, color: '#2196F3' },
  { id: '2', name: 'Geopolitics', percentage: 30, color: '#FF9800' },
  { id: '3', name: 'Finance', percentage: 25, color: '#009688' },
];

export const mockDigestTabs = ['Digest', 'News', 'Finance', 'Social apps'];
