import { beforeEach, describe, expect, it, vi } from 'vitest';
import { API_MAJORS } from '@/lib/apiVersion';
import { sequenceView } from '@/lib/owaClient';

const mocks = vi.hoisted(() => ({
  owaClientRequestMock: vi.fn(),
}));

vi.mock('@/lib/owaClient', async () => {
  const actual = await vi.importActual('@/lib/owaClient');
  return {
    ...actual,
    getClient: () => ({
      request: mocks.owaClientRequestMock,
    }),
  };
});

function makeSequenceRow(overrides: {
  slug: string;
  subject: string;
  subject_parent: string;
  subject_slug: string;
}) {
  return {
    title: 'A unit',
    description: 'A unit description',
    keystage_slug: 'ks3',
    lessons: [],
    notes: '',
    phase_slug: 'secondary',
    pathway: null,
    pathway_slug: null,
    tier: null,
    tier_slug: null,
    unit_options: [],
    why_this_why_now: '',
    threads: [],
    year: '7',
    examboard: null,
    examboard_slug: null,
    subjectcategories: [],
    prior_knowledge_requirements: [],
    national_curriculum_content: [],
    ...overrides,
  };
}

// the handler asks first whether the unit exists, then for the unit itself
function mockUnit(...rows: ReturnType<typeof makeSequenceRow>[]) {
  mocks.owaClientRequestMock.mockResolvedValueOnce({
    [sequenceView]: [{ slug: rows[0].slug }],
  });
  mocks.owaClientRequestMock.mockResolvedValueOnce({
    [sequenceView]: rows,
  });
}

const servedRow = makeSequenceRow({
  slug: 'money-and-number',
  subject: 'Maths',
  subject_parent: 'Maths',
  subject_slug: 'maths',
});

// sorts before the served row, by subject slug
const unservedRow = makeSequenceRow({
  slug: 'money-and-number',
  subject: 'Financial education',
  subject_parent: 'Financial education',
  subject_slug: 'financial-education',
});

describe.each(API_MAJORS)('/units/{unit}/summary subject at %s', (major) => {
  beforeEach(() => {
    mocks.owaClientRequestMock.mockReset();
  });

  it('returns NOT_FOUND for a unit of a subject this API does not serve', async () => {
    mockUnit(
      makeSequenceRow({
        slug: 'managing-money',
        subject: 'Financial education',
        subject_parent: 'Financial education',
        subject_slug: 'financial-education',
      }),
    );

    const { authedCaller } = await import('./helper');
    const { caller } = authedCaller(1, major);

    await expect(
      caller.getUnits.getUnit({ unit: 'managing-money' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', message: 'Unit not found' });
  });

  it('returns a unit of a subject this API serves', async () => {
    mockUnit(
      makeSequenceRow({
        slug: 'programming-subroutines',
        subject: 'Computing',
        subject_parent: 'Computing',
        subject_slug: 'computing',
      }),
    );

    const { authedCaller } = await import('./helper');
    const { caller } = authedCaller(1, major);

    const res = await caller.getUnits.getUnit({
      unit: 'programming-subroutines',
    });

    expect(res.unitSlug).toBe('programming-subroutines');
    expect(res.subjectSlug).toBe('computing');
  });

  it.each([
    ['served row first', [servedRow, unservedRow]],
    ['unserved row first', [unservedRow, servedRow]],
  ])(
    'returns the served row when rows of two subjects share the slug (%s)',
    async (_order, rows) => {
      mockUnit(...rows);

      const { authedCaller } = await import('./helper');
      const { caller } = authedCaller(1, major);

      const res = await caller.getUnits.getUnit({ unit: 'money-and-number' });

      expect(res.unitSlug).toBe('money-and-number');
      expect(res.subjectSlug).toBe('maths');
    },
  );

  it('returns a unit of a science child subject', async () => {
    mockUnit(
      makeSequenceRow({
        slug: 'cell-biology',
        subject: 'Biology',
        subject_parent: 'Science',
        subject_slug: 'biology',
      }),
    );

    const { authedCaller } = await import('./helper');
    const { caller } = authedCaller(1, major);

    const res = await caller.getUnits.getUnit({ unit: 'cell-biology' });

    expect(res.unitSlug).toBe('cell-biology');
    expect(res.subjectSlug).toBe('biology');
  });
});
