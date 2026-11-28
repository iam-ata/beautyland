export interface MediaUsageRef {
  kind: 'product' | 'category' | 'brand' | 'post' | 'cms' | 'page';
  id: string;
  label: string;
}

interface MediaUsageInput {
  products?: { id: string; title: string; thumbnail?: string; images?: string[] }[];
  categories?: {
    id: string;
    title: string;
    image?: string;
    coverImage?: string;
    iconImg?: string;
  }[];
  brands?: { name: string; logo?: string }[];
  blogPosts?: { id: string; title: string; image?: string }[];
  cms?: Record<string, unknown>;
  customPages?: { id: string; title: string; blocks?: unknown[]; templateData?: unknown }[];
}

const pushRef = (
  map: Record<string, MediaUsageRef[]>,
  url: unknown,
  ref: MediaUsageRef
) => {
  if (typeof url !== 'string') return;
  const trimmed = url.trim();
  if (!trimmed) return;
  if (!trimmed.startsWith('/') && !/^https?:\/\//i.test(trimmed) && !trimmed.startsWith('data:image/')) {
    return;
  }
  const bucket = (map[trimmed] = map[trimmed] || []);
  if (!bucket.some((x) => x.kind === ref.kind && x.id === ref.id && x.label === ref.label)) {
    bucket.push(ref);
  }
};

const scanStringsDeep = (
  value: unknown,
  onStr: (s: string) => void
) => {
  if (typeof value === 'string') {
    onStr(value);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item) => scanStringsDeep(item, onStr));
    return;
  }
  if (value && typeof value === 'object') {
    Object.values(value as Record<string, unknown>).forEach((v) =>
      scanStringsDeep(v, onStr)
    );
  }
};

export const computeMediaUsageMap = (
  input: MediaUsageInput
): Record<string, MediaUsageRef[]> => {
  const map: Record<string, MediaUsageRef[]> = {};

  (input.products || []).forEach((p) => {
    pushRef(map, p.thumbnail, { kind: 'product', id: p.id, label: `محصول: ${p.title}` });
    (p.images || []).forEach((img) =>
      pushRef(map, img, { kind: 'product', id: p.id, label: `گالری: ${p.title}` })
    );
  });

  (input.categories || []).forEach((c) => {
    [c.image, c.coverImage, c.iconImg].forEach((img) =>
      pushRef(map, img, { kind: 'category', id: c.id, label: `دسته: ${c.title}` })
    );
  });

  (input.brands || []).forEach((b) => {
    pushRef(map, b.logo, { kind: 'brand', id: b.name, label: `برند: ${b.name}` });
  });

  (input.blogPosts || []).forEach((post) => {
    pushRef(map, post.image, { kind: 'post', id: post.id, label: `مقاله: ${post.title}` });
  });

  if (input.cms) {
    scanStringsDeep(input.cms, (s) =>
      pushRef(map, s, { kind: 'cms', id: 'cms', label: 'تنظیمات و ظاهر سایت' })
    );
  }

  (input.customPages || []).forEach((pg) => {
    scanStringsDeep({ blocks: pg.blocks, templateData: pg.templateData }, (s) =>
      pushRef(map, s, { kind: 'page', id: pg.id, label: `برگه: ${pg.title}` })
    );
  });

  return map;
};
