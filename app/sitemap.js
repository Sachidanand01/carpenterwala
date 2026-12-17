import { getAllBlogPosts } from '@/lib/blog-service';
import { supabase } from '@/lib/supabase';
import { getProUrl } from '@/lib/pro-slug';

function sanitizeImageUrl(url, baseUrl) {
  if (!url || typeof url !== 'string') return undefined;
  let trimmed = url.trim();
  // Filter out base64 data URIs completely - Google Search Console rejects data: URIs in XML sitemaps
  if (trimmed.startsWith('data:') || trimmed.length > 2048) {
    return undefined;
  }
  // Convert relative URLs to absolute HTTPS URLs
  if (trimmed.startsWith('/')) {
    trimmed = `${baseUrl}${trimmed}`;
  }
  // Must be valid HTTP or HTTPS
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    return undefined;
  }
  // XML-escape reserved characters because Next.js template string injects directly into <image:loc>${image}</image:loc> without XML escaping
  return trimmed
    .replace(/&(?!amp;|lt;|gt;|quot;|apos;)/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export default async function sitemap() {
  const baseUrl = 'https://carpenterwala.com';
  const buildDate = new Date('2026-09-01T00:00:00.000Z');

  // 1. Core static high-intent discovery pages
  const staticHighPriority = [
    {
      url: `${baseUrl}/`,
      lastModified: buildDate,
      changeFrequency: 'daily',
      priority: 1.0,
      images: [sanitizeImageUrl('/images/og-image.png', baseUrl)].filter(Boolean),
    },
    {
      url: `${baseUrl}/services`,
      lastModified: buildDate,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/find-a-professional`,
      lastModified: buildDate,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/blog`,
      lastModified: buildDate,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/join`,
      lastModified: buildDate,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/diy-reels`,
      lastModified: buildDate,
      changeFrequency: 'daily',
      priority: 0.9,
    },
  ];

  // 2. Mid-priority informational & hub pages
  const staticMidPriority = [
    '/about',
    '/faq',
    '/help',
    '/how-it-works',
    '/contact',
    '/sitemap',
    '/pro/hindi',
    '/pro/login',
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: buildDate,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  // 3. Legal pages
  const staticLegal = [
    '/privacy',
    '/terms',
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date('2026-06-01T00:00:00.000Z'),
    changeFrequency: 'monthly',
    priority: 0.3,
  }));

  // 4. Trade service pages with hero image metadata
  const serviceImages = {
    carpentry: `${baseUrl}/images/carpentry-hero.png`,
    painting: `${baseUrl}/images/painting-hero.png`,
    plumbing: `${baseUrl}/images/plumbing-hero.jpg`,
    electrical: `${baseUrl}/images/electrical-hero.jpg`,
  };

  const serviceNames = ['carpentry', 'painting', 'plumbing', 'electrical'];
  const locations = [
    'koramangala',
    'indiranagar',
    'whitefield',
    'hsr-layout',
    'thanisandra',
    'jayanagar',
    'jp-nagar',
    'bellandur',
    'marathahalli',
    'hebbal',
    'sarjapur-road',
    'electronic-city',
    'yelahanka'
  ];

  const services = serviceNames.map((service) => {
    const img = sanitizeImageUrl(serviceImages[service], baseUrl);
    return {
      url: `${baseUrl}/services/${service}`,
      lastModified: buildDate,
      changeFrequency: 'weekly',
      priority: 0.8,
      images: img ? [img] : undefined,
    };
  });

  // 5. Localized Trade + Locality Hub Pages
  const locationServices = [];
  serviceNames.forEach((service) => {
    locations.forEach((location) => {
      locationServices.push({
        url: `${baseUrl}/services/${service}/${location}`,
        lastModified: buildDate,
        changeFrequency: 'weekly',
        priority: 0.8,
      });
    });
  });

  // 6. Dynamic Blog Articles with structured image tags & accurate publication dates
  const allPosts = await getAllBlogPosts();
  const blogPosts = allPosts.map((post) => {
    const img = sanitizeImageUrl(post.image, baseUrl);
    return {
      url: `${baseUrl}/blog/${post.slug}`,
      lastModified: post.date ? new Date(post.date) : buildDate,
      changeFrequency: 'monthly',
      priority: 0.6,
      images: img ? [img] : undefined,
    };
  });

  // 7. Dynamic Blog Categories
  const categories = Array.from(new Set(allPosts.map((post) => post.category)));
  const blogCategories = categories.map((cat) => ({
    url: `${baseUrl}/blog/category/${cat.toLowerCase().replace(/\s+/g, '-')}`,
    lastModified: buildDate,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  // 8. Dynamic Verified Professional Profiles from database (strictly excluding sandbox test profiles)
  let profileRoutes = [];
  try {
    const { data: profiles, error } = await supabase
      .from('profiles')
      .select('id, pro_code, trade, name, slug, created_at, avatar, verified, is_test')
      .eq('verified', true)
      .or('is_test.is.null,is_test.eq.false');
    if (!error && profiles) {
      profileRoutes = profiles
        .filter((profile) => profile && !profile.is_test && String(profile.pro_code || '').toUpperCase() !== 'TEST001' && (profile.slug || profile.pro_code))
        .map((profile) => {
          const avatar = sanitizeImageUrl(profile.avatar, baseUrl);
          return {
            url: `${baseUrl}${getProUrl(profile)}`,
            lastModified: profile.created_at ? new Date(profile.created_at) : buildDate,
            changeFrequency: 'daily',
            priority: 0.8,
            images: avatar ? [avatar] : undefined,
          };
        });
    }
  } catch (err) {
    console.error("Error fetching profiles for sitemap:", err);
  }

  return [
    ...staticHighPriority,
    ...staticMidPriority,
    ...staticLegal,
    ...services,
    ...locationServices,
    ...blogPosts,
    ...blogCategories,
    ...profileRoutes,
  ];
}
