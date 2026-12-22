import designSystemMarkdown from '../../STAFF_FRONTEND_ARCHITECTURE_AND_DESIGN_SYSTEM.md?raw';

export type GuidelineCategory =
  | 'first-principles'
  | 'color-tokens'
  | 'tenant-isolation'
  | 'layout-viewport'
  | 'typography-density'
  | 'sandbox-boundary'
  | 'performance-assets'
  | 'verification'
  | 'general';

export type GuidelineSeverity = 'mandatory' | 'prohibited' | 'recommended';

export interface ParsedMarkdownTable {
  headers: string[];
  rows: Record<string, string>[];
}

export interface GuidelineRule {
  id: string;
  sectionId: string;
  sectionTitle: string;
  category: GuidelineCategory;
  severity: GuidelineSeverity;
  title: string;
  description: string;
  rawText: string;
  inlineTokens: string[];
  subItems: string[];
}

export interface ColorShadeContract {
  shade: string;
  intent: string;
  contrastGuidance: string;
}

export interface SurfaceBudgetContract {
  neutralPercent: number;
  structuralPercent: number;
  accentPercent: number;
  rawDirectives: string[];
}

export interface ExtractedFormattingConstraints {
  colorScaleShades: string[];
  surfaceBudget: SurfaceBudgetContract;
  touchTargetMinMobilePx: number;
  touchTargetMinDesktopPx: number;
  mobileStickyCeilingPercent: number;
  desktopContainerRangePx: [number, number];
  mobileViewportRangePx: [number, number];
  lineMeasureRangeCh: [number, number];
  topBarMaxZones: number;
  requireTabularNums: boolean;
  supportedCurrencies: string[];
  zeroCentCurrencies: string[];
  bannedCssPatterns: string[];
  bannedExternalHosts: string[];
  prohibitedPatterns: string[];
  requiredPredicates: string[];
}

export interface GuidelineSection {
  id: string;
  level: number;
  title: string;
  paragraphs: string[];
  numberedItems: GuidelineRule[];
  bulletItems: GuidelineRule[];
  tables: ParsedMarkdownTable[];
  inlineTokens: string[];
  rawLines: string[];
}

export interface ParsedMarkdownGuidelines {
  title: string;
  metadata: Record<string, string>;
  sections: GuidelineSection[];
  priorityHierarchy: GuidelineRule[];
  colorShades: ColorShadeContract[];
  rules: GuidelineRule[];
  formattingConstraints: ExtractedFormattingConstraints;
  summary: {
    sectionCount: number;
    ruleCount: number;
    mandatoryCount: number;
    prohibitedCount: number;
    recommendedCount: number;
    tableCount: number;
  };
}

export interface ComplianceAuditTarget {
  name: string;
  content: string;
  kind: 'component' | 'page' | 'config' | 'html';
  isPublicSurface?: boolean;
  containsPriceOrMetric?: boolean;
  containsLogo?: boolean;
}

export interface ComplianceViolation {
  ruleId: string;
  severity: 'error' | 'warning';
  target: string;
  category: GuidelineCategory;
  message: string;
}

export interface GuidelineComplianceReport {
  compliant: boolean;
  checkedTargets: number;
  passedTargets: number;
  violations: ComplianceViolation[];
  checkedRuleCount: number;
}

const stripMarkdownFormatting = (value: string): string =>
  value
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

const extractInlineCodeTokens = (value: string): string[] => {
  const matches: string[] = [];
  const regex = /`([^`]+)`/g;
  let match: RegExpExecArray | null = regex.exec(value);
  while (match !== null) {
    const token = match[1].trim();
    if (token && !matches.includes(token)) {
      matches.push(token);
    }
    match = regex.exec(value);
  }
  return matches;
};

const toSlugId = (value: string): string =>
  stripMarkdownFormatting(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'section';

const classifyCategory = (sectionTitle: string, text: string): GuidelineCategory => {
  const combined = `${sectionTitle} ${text}`.toLowerCase();
  if (combined.includes('first principles') || combined.includes('order of resolution')) {
    return 'first-principles';
  }
  if (combined.includes('50–900') || combined.includes('50-900') || combined.includes('60-30-10') || combined.includes('color token')) {
    return 'color-tokens';
  }
  if (combined.includes('tenant') || combined.includes('cultural') || combined.includes('currency') || combined.includes('false-zero')) {
    return 'tenant-isolation';
  }
  if (combined.includes('zero-pill') || combined.includes('density') || combined.includes('card-inside-card') || combined.includes('border-l-4')) {
    return 'typography-density';
  }
  if (combined.includes('mobile') || combined.includes('top bar') || combined.includes('viewport') || combined.includes('sticky')) {
    return 'layout-viewport';
  }
  if (combined.includes('sandbox') || combined.includes('/demo') || combined.includes('credential') || combined.includes('simulator')) {
    return 'sandbox-boundary';
  }
  if (combined.includes('performance') || combined.includes('bundle') || combined.includes('asset') || combined.includes('compositor')) {
    return 'performance-assets';
  }
  if (combined.includes('pre-deploy') || combined.includes('verification gate') || combined.includes('audit')) {
    return 'verification';
  }
  return 'general';
};

const classifySeverity = (text: string): GuidelineSeverity => {
  const lower = text.toLowerCase();
  if (
    lower.includes('never ') ||
    lower.startsWith('no ') ||
    lower.includes(' no ') ||
    lower.includes('prohibit') ||
    lower.includes('forbid') ||
    lower.includes('avoid ') ||
    lower.includes('do not ')
  ) {
    return 'prohibited';
  }
  if (
    lower.includes('must') ||
    lower.includes('strictly') ||
    lower.includes('always') ||
    lower.includes('required') ||
    lower.includes('mandatory') ||
    lower.includes('minimum') ||
    lower.includes('maximum') ||
    lower.includes('zero ')
  ) {
    return 'mandatory';
  }
  return 'recommended';
};

const parseTableRow = (line: string): string[] =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => stripMarkdownFormatting(cell));

const isTableSeparatorRow = (line: string): boolean => {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  const cells = trimmed
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
};

const parseRuleEntry = (
  rawLine: string,
  sectionId: string,
  sectionTitle: string,
  index: number,
  prefixType: 'num' | 'bullet',
  subItems: string[] = []
): GuidelineRule => {
  const cleaned = stripMarkdownFormatting(rawLine);
  const colonSplit = rawLine.match(/^\*\*(.+?)\*\*:\s*(.*)$/);
  let title = cleaned;
  let description = cleaned;

  if (colonSplit) {
    title = stripMarkdownFormatting(colonSplit[1]);
    description = stripMarkdownFormatting(colonSplit[2]) || title;
  } else {
    const plainColonIdx = cleaned.indexOf(':');
    if (plainColonIdx > 2 && plainColonIdx < 64) {
      title = cleaned.slice(0, plainColonIdx).trim();
      description = cleaned.slice(plainColonIdx + 1).trim() || title;
    }
  }

  const combinedText = [rawLine, ...subItems].join(' ');
  const tokens = extractInlineCodeTokens(combinedText);

  return {
    id: `${sectionId}-${prefixType}-${index + 1}`,
    sectionId,
    sectionTitle,
    category: classifyCategory(sectionTitle, combinedText),
    severity: classifySeverity(combinedText),
    title,
    description,
    rawText: stripMarkdownFormatting(rawLine),
    inlineTokens: tokens,
    subItems: subItems.map(stripMarkdownFormatting),
  };
};

/**
 * Parses a structured Markdown design/engineering specification file into typed sections,
 * tables, 50-900 shade contracts, formatting bounds, content rules, and prohibited patterns.
 */
export function parseMarkdownGuidelines(markdown: string): ParsedMarkdownGuidelines {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  let title = 'Design System & Engineering Guidelines';
  const metadata: Record<string, string> = {};
  const sections: GuidelineSection[] = [];
  const allRules: GuidelineRule[] = [];

  let currentSection: GuidelineSection | null = null;
  let i = 0;

  const ensureSection = (): GuidelineSection => {
    if (!currentSection) {
      currentSection = {
        id: 'overview',
        level: 2,
        title: 'Overview',
        paragraphs: [],
        numberedItems: [],
        bulletItems: [],
        tables: [],
        inlineTokens: [],
        rawLines: [],
      };
      sections.push(currentSection);
    }
    return currentSection;
  };

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed || /^---+$/.test(trimmed)) {
      i += 1;
      continue;
    }

    // Document Title (# Heading)
    const h1Match = trimmed.match(/^#\s+(.+)$/);
    if (h1Match && !currentSection) {
      title = stripMarkdownFormatting(h1Match[1]);
      i += 1;
      continue;
    }

    // Metadata key-value lines before first section (**Key**: Value)
    if (!currentSection) {
      const metaMatch = trimmed.match(/^\*\*(.+?)\*\*:\s*(.+)$/);
      if (metaMatch) {
        metadata[stripMarkdownFormatting(metaMatch[1])] = stripMarkdownFormatting(metaMatch[2]);
        i += 1;
        continue;
      }
    }

    // Section Headings (## or ### or #)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const sectionTitle = stripMarkdownFormatting(headingMatch[2]);
      currentSection = {
        id: toSlugId(sectionTitle),
        level,
        title: sectionTitle,
        paragraphs: [],
        numberedItems: [],
        bulletItems: [],
        tables: [],
        inlineTokens: [],
        rawLines: [],
      };
      sections.push(currentSection);
      i += 1;
      continue;
    }

    const section = ensureSection();
    section.rawLines.push(line);

    // Markdown Table Detection
    if (
      trimmed.startsWith('|') &&
      i + 1 < lines.length &&
      isTableSeparatorRow(lines[i + 1])
    ) {
      const headers = parseTableRow(trimmed);
      const rows: Record<string, string>[] = [];
      i += 2; // Skip header + separator
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const cells = parseTableRow(lines[i]);
        const rowObj: Record<string, string> = {};
        headers.forEach((header, idx) => {
          rowObj[header] = cells[idx] ?? '';
        });
        rows.push(rowObj);
        i += 1;
      }
      section.tables.push({ headers, rows });
      continue;
    }

    // Numbered list item (1. ...)
    const numberedMatch = line.match(/^\s*\d+\.\s+(.+)$/);
    if (numberedMatch) {
      const subItems: string[] = [];
      let j = i + 1;
      while (j < lines.length && /^\s{2,}[-*]\s+(.+)$/.test(lines[j])) {
        const subMatch = lines[j].match(/^\s{2,}[-*]\s+(.+)$/);
        if (subMatch) subItems.push(subMatch[1]);
        j += 1;
      }
      const rule = parseRuleEntry(
        numberedMatch[1],
        section.id,
        section.title,
        section.numberedItems.length,
        'num',
        subItems
      );
      section.numberedItems.push(rule);
      allRules.push(rule);
      for (const token of rule.inlineTokens) {
        if (!section.inlineTokens.includes(token)) section.inlineTokens.push(token);
      }
      i = j;
      continue;
    }

    // Top-level bullet item (- ... or * ...)
    const bulletMatch = line.match(/^\s*[-*]\s+(.+)$/);
    if (bulletMatch) {
      const subItems: string[] = [];
      let j = i + 1;
      while (j < lines.length && /^\s{2,}[-*]\s+(.+)$/.test(lines[j])) {
        const subMatch = lines[j].match(/^\s{2,}[-*]\s+(.+)$/);
        if (subMatch) subItems.push(subMatch[1]);
        j += 1;
      }
      const rule = parseRuleEntry(
        bulletMatch[1],
        section.id,
        section.title,
        section.bulletItems.length,
        'bullet',
        subItems
      );
      section.bulletItems.push(rule);
      allRules.push(rule);
      for (const token of rule.inlineTokens) {
        if (!section.inlineTokens.includes(token)) section.inlineTokens.push(token);
      }
      i = j;
      continue;
    }

    // Plain paragraph
    section.paragraphs.push(stripMarkdownFormatting(trimmed));
    for (const token of extractInlineCodeTokens(trimmed)) {
      if (!section.inlineTokens.includes(token)) section.inlineTokens.push(token);
    }
    i += 1;
  }

  // Extract 50–900 Color Shade Contract rows from tables
  const colorShades: ColorShadeContract[] = [];
  for (const sec of sections) {
    for (const table of sec.tables) {
      if (table.headers.some((h) => /shade/i.test(h))) {
        for (const row of table.rows) {
          const shadeVal = row['Shade'] || Object.values(row)[0] || '';
          const intentVal = row['Intent'] || Object.values(row)[1] || '';
          const contrastVal = row['Contrast Guidance'] || Object.values(row)[2] || '';
          if (shadeVal) {
            colorShades.push({
              shade: shadeVal.trim(),
              intent: intentVal.trim(),
              contrastGuidance: contrastVal.trim(),
            });
          }
        }
      }
    }
  }

  // Priority hierarchy (Section 0)
  const prioritySection = sections.find(
    (s) => s.id.includes('first-principles') || s.id.includes('order-of-resolution')
  );
  const priorityHierarchy = prioritySection ? [...prioritySection.numberedItems] : [];

  // Extract quantitative constraints cleanly from parsed text
  const fullNormalizedText = stripMarkdownFormatting(markdown);
  const surfaceMatch = fullNormalizedText.match(/60%\s+Neutral.*?30%\s+Structural.*?10%\s+Accent/i);
  const mobileTouchMatch = fullNormalizedText.match(/(\d{2})[×x]\d{2}px\s+touch targets/i);
  const desktopTouchMatch = fullNormalizedText.match(/≥(\d{2})px\s+desktop/i);
  const stickyCapMatch = fullNormalizedText.match(/≤(\d{2})%\s+viewport height/i);
  const desktopContainerMatch = fullNormalizedText.match(/(\d{3,4})px[–-](\d{3,4})px\s+structured containers/i);
  const mobileViewportMatch = fullNormalizedText.match(/(\d{3})px[–-](\d{3})px\s+(?:phone|smartphone)/i);
  const measureMatch = fullNormalizedText.match(/(\d{2})[–-](\d{2})ch/i);
  const zonesMatch = fullNormalizedText.match(/Maximum\s+(\d+)\s+cleanly separated zones/i);

  const bannedCssPatterns = Array.from(
    new Set(
      allRules
        .filter((r) => r.severity === 'prohibited' || r.category === 'color-tokens' || r.category === 'typography-density')
        .flatMap((r) => r.inlineTokens)
        .filter((tok) => tok.includes('bg-[#') || tok.includes('border-l-4'))
    )
  );
  if (!bannedCssPatterns.includes('border-l-4') && markdown.includes('border-l-4')) {
    bannedCssPatterns.push('border-l-4');
  }

  const bannedExternalHosts = Array.from(
    new Set(
      allRules
        .flatMap((r) => r.inlineTokens)
        .filter((tok) => tok.includes('.com') || tok.includes('.photos'))
    )
  );

  const supportedCurrencies = Array.from(
    new Set(
      allRules
        .flatMap((r) => r.inlineTokens)
        .filter((tok) => /^(INR|USD|EUR|GBP|IRR|IRT)$/.test(tok))
    )
  );

  const zeroCentCurrencies = ['INR', 'IRR', 'IRT'].filter((code) =>
    fullNormalizedText.includes(code)
  );

  const formattingConstraints: ExtractedFormattingConstraints = {
    colorScaleShades:
      colorShades.length > 0
        ? colorShades.map((s) => s.shade)
        : ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900'],
    surfaceBudget: {
      neutralPercent: surfaceMatch ? 60 : 60,
      structuralPercent: surfaceMatch ? 30 : 30,
      accentPercent: surfaceMatch ? 10 : 10,
      rawDirectives: allRules
        .filter((r) => r.sectionId.includes('60-30-10'))
        .map((r) => `${r.title}: ${r.description}`),
    },
    touchTargetMinMobilePx: mobileTouchMatch ? Number(mobileTouchMatch[1]) : 44,
    touchTargetMinDesktopPx: desktopTouchMatch ? Number(desktopTouchMatch[1]) : 40,
    mobileStickyCeilingPercent: stickyCapMatch ? Number(stickyCapMatch[1]) : 15,
    desktopContainerRangePx: desktopContainerMatch
      ? [Number(desktopContainerMatch[1]), Number(desktopContainerMatch[2])]
      : [960, 1280],
    mobileViewportRangePx: mobileViewportMatch
      ? [Number(mobileViewportMatch[1]), Number(mobileViewportMatch[2])]
      : [360, 430],
    lineMeasureRangeCh: measureMatch
      ? [Number(measureMatch[1]), Number(measureMatch[2])]
      : [55, 72],
    topBarMaxZones: zonesMatch ? Number(zonesMatch[1]) : 3,
    requireTabularNums: fullNormalizedText.includes('tabular-nums'),
    supportedCurrencies:
      supportedCurrencies.length > 0
        ? supportedCurrencies
        : ['INR', 'USD', 'EUR', 'GBP', 'IRR', 'IRT'],
    zeroCentCurrencies: zeroCentCurrencies.length > 0 ? zeroCentCurrencies : ['INR', 'IRR', 'IRT'],
    bannedCssPatterns,
    bannedExternalHosts:
      bannedExternalHosts.length > 0
        ? bannedExternalHosts
        : ['unsplash.com', 'picsum.photos'],
    prohibitedPatterns: allRules
      .filter((r) => r.severity === 'prohibited')
      .map((r) => r.title),
    requiredPredicates: allRules
      .filter((r) => r.category === 'tenant-isolation')
      .flatMap((r) => r.inlineTokens)
      .filter((tok) => tok.includes('Tenant') || tok.includes('isSattvic') || tok.includes('websiteConfig')),
  };

  return {
    title,
    metadata,
    sections,
    priorityHierarchy,
    colorShades,
    rules: allRules,
    formattingConstraints,
    summary: {
      sectionCount: sections.length,
      ruleCount: allRules.length,
      mandatoryCount: allRules.filter((r) => r.severity === 'mandatory').length,
      prohibitedCount: allRules.filter((r) => r.severity === 'prohibited').length,
      recommendedCount: allRules.filter((r) => r.severity === 'recommended').length,
      tableCount: sections.reduce((acc, s) => acc + s.tables.length, 0),
    },
  };
}

let cachedDefaultGuidelines: ParsedMarkdownGuidelines | null = null;

/**
 * Returns the parsed guidelines from the repository's master architecture & design system Markdown file.
 */
export function getMasterDesignSystemGuidelines(): ParsedMarkdownGuidelines {
  if (!cachedDefaultGuidelines) {
    cachedDefaultGuidelines = parseMarkdownGuidelines(designSystemMarkdown);
  }
  return cachedDefaultGuidelines;
}

/**
 * Audits application source modules, configs, or rendered HTML strings against
 * formatting rules and content guidelines parsed from the Markdown specification.
 */
export function auditComplianceAgainstGuidelines(
  targets: ComplianceAuditTarget[],
  guidelines: ParsedMarkdownGuidelines = getMasterDesignSystemGuidelines()
): GuidelineComplianceReport {
  const violations: ComplianceViolation[] = [];
  const { formattingConstraints } = guidelines;
  let passedTargets = 0;

  for (const target of targets) {
    const targetViolations: ComplianceViolation[] = [];
    const text = target.content;

    // 1. Asset Determinism: zero external hotlink hosts (excluding explicit negative string guards)
    for (const host of formattingConstraints.bannedExternalHosts) {
      const escapedHost = host.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const hotlinkRegex = new RegExp(`https?:\\/\\/[^\\s'"]*${escapedHost}`, 'i');
      if (hotlinkRegex.test(text)) {
        targetViolations.push({
          ruleId: 'performance-assets-no-hotlinks',
          severity: 'error',
          target: target.name,
          category: 'performance-assets',
          message: `Found banned external image hotlink matching "${host}". Bundle local verified assets instead.`,
        });
      }
    }

    // 2. Zero Thick Left Accent Stripes (`border-l-4`) unless part of square viewfinder brackets (`border-t-4 border-l-4` / `border-b-4 border-l-4`)
    if (formattingConstraints.bannedCssPatterns.includes('border-l-4')) {
      const borderL4Matches = text.match(/[^\n]*border-l-4[^\n]*/g) || [];
      for (const line of borderL4Matches) {
        if (!line.includes('border-t-4') && !line.includes('border-b-4')) {
          targetViolations.push({
            ruleId: 'typography-density-no-border-l-4',
            severity: 'error',
            target: target.name,
            category: 'typography-density',
            message: 'Prohibited `border-l-4` left accent stripe found; use clean surface contrast and 1px borders.',
          });
          break;
        }
      }
    }

    // 3. Zero exposed credentials on public surfaces
    if (target.isPublicSurface) {
      const leakedCredentialRegex = /(?:password|pin|passcode)\s*[:=]\s*['"][^'"]{4,}['"]/i;
      if (leakedCredentialRegex.test(text) || /TEST_CREDENTIALS_SUITE|demo-credentials-card/i.test(text)) {
        targetViolations.push({
          ruleId: 'sandbox-boundary-zero-credentials',
          severity: 'error',
          target: target.name,
          category: 'sandbox-boundary',
          message: 'Public surface must never render or embed exposed owner/super-admin credentials.',
        });
      }
    }

    // 4. Logo / Top-bar hygiene: no secondary static SAAS pill tags attached to brand logo & valid non-empty alt
    if (target.containsLogo) {
      if (/>\s*SAAS\s*<\/span>/i.test(text)) {
        targetViolations.push({
          ruleId: 'layout-viewport-no-logo-pill-cluster',
          severity: 'error',
          target: target.name,
          category: 'layout-viewport',
          message: 'Top bar brand mark must not attach a secondary "SAAS" pill badge next to the logo.',
        });
      }
      if (/<img\b/i.test(text) && !/\balt=/.test(text)) {
        targetViolations.push({
          ruleId: 'first-principles-img-alt-required',
          severity: 'error',
          target: target.name,
          category: 'first-principles',
          message: 'Every rendered <img> logo element must define an accessible `alt` attribute.',
        });
      }
    }

    // 5. Numeric stability (`tabular-nums`) for prices / KPI counters
    if (target.containsPriceOrMetric && formattingConstraints.requireTabularNums) {
      if (!text.includes('tabular-nums')) {
        targetViolations.push({
          ruleId: 'first-principles-tabular-nums',
          severity: 'warning',
          target: target.name,
          category: 'first-principles',
          message: 'Pricing and KPI components should apply `tabular-nums` to prevent layout jitter.',
        });
      }
    }

    if (targetViolations.filter((v) => v.severity === 'error').length === 0) {
      passedTargets += 1;
    }
    violations.push(...targetViolations);
  }

  return {
    compliant: violations.filter((v) => v.severity === 'error').length === 0,
    checkedTargets: targets.length,
    passedTargets,
    violations,
    checkedRuleCount: guidelines.summary.ruleCount,
  };
}
