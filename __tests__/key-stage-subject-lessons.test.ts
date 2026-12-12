import { TRPCError } from '@trpc/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ApiMajor } from '@/lib/apiVersion';
import { unitVariantLessonsView } from '@/lib/owaClient';

const mocks = vi.hoisted(() => ({
  owaClientRequestMock: vi.fn(),
}));

vi.mock('@/lib/owaClient', async () => {
  const actual = await vi.importActual('@/lib/owaClient');
  return {
    ...actual,
    getClient: () => ({ request: mocks.owaClientRequestMock }),
  };
});

function lessonRow(unitSlug: string, lessonSlug: string) {
  return {
    lesson_slug: lessonSlug,
    lesson_title: `Title of ${lessonSlug}`,
    unit_slug: unitSlug,
    unit_title: `Title of ${unitSlug}`,
  };
}

/** The query text and variables of each request sent to the GraphQL client. */
function sentRequests(): {
  query: string;
  variables: Record<string, unknown>;
}[] {
  return mocks.owaClientRequestMock.mock.calls.map(([query, variables]) => ({
    query: String(query),
    variables: variables as Record<string, unknown>,
  }));
}

const notSlugs = [
  'perimeter" } _or: { is_legacy: { _eq: true } } x: { _eq: "y',
  'Perimeter-And-Area',
  'perimeter and area',
  'perimeter--and-area',
  '-perimeter',
  'perimeter-',
  '',
];

async function caller(major: ApiMajor = 'v0') {
  const { authedCaller } = await import('./helper');
  return authedCaller(1, major).caller;
}

describe('GET /key-stages/{keyStage}/subject/{subject}/lessons', () => {
  beforeEach(() => {
    mocks.owaClientRequestMock.mockReset();
    mocks.owaClientRequestMock.mockResolvedValue({
      [unitVariantLessonsView]: [],
    });
  });

  it('sends the same query text whatever the unit, with the unit in the variables', async () => {
    const { getKeyStageSubjectLessons } = await caller();

    for (const unit of ['perimeter-and-area', 'fractions-of-amounts-123']) {
      await getKeyStageSubjectLessons.getKeyStageSubjectLessons({
        keyStage: 'ks3',
        subject: 'maths',
        unit,
      });
    }

    const [first, second] = sentRequests();
    expect(first.query).toBe(second.query);
    expect(first.query).not.toContain('perimeter-and-area');
    expect(second.query).not.toContain('fractions-of-amounts-123');
    expect(first.variables.unit).toBe('perimeter-and-area');
    expect(second.variables.unit).toBe('fractions-of-amounts-123');
  });

  it.each(notSlugs)('refuses a unit that is not a slug: %j', async (unit) => {
    const { getKeyStageSubjectLessons } = await caller();

    const request = getKeyStageSubjectLessons.getKeyStageSubjectLessons({
      keyStage: 'ks3',
      subject: 'maths',
      unit,
    });

    await expect(request).rejects.toBeInstanceOf(TRPCError);
    await expect(request).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    expect(mocks.owaClientRequestMock).not.toHaveBeenCalled();
  });

  it.each(['perimeter-and-area', 'perimeter-and-area-123'])(
    'filters by the unit slug %s',
    async (unit) => {
      mocks.owaClientRequestMock.mockResolvedValue({
        [unitVariantLessonsView]: [
          lessonRow(unit, 'first-lesson'),
          lessonRow(unit, 'second-lesson'),
        ],
      });
      const { getKeyStageSubjectLessons } = await caller();

      const res = await getKeyStageSubjectLessons.getKeyStageSubjectLessons({
        keyStage: 'ks3',
        subject: 'maths',
        unit,
      });

      const [{ query, variables }] = sentRequests();
      expect(query).toMatch(/\$unit: String\b/);
      expect(query).toMatch(/unit_slug: \{ _eq: \$unit \}/);
      expect(variables).toStrictEqual({
        filter: { subject_slug: 'maths', keystage_slug: 'ks3' },
        offset: 0,
        limit: 20,
        unit,
      });
      expect(res).toStrictEqual([
        {
          unitSlug: unit,
          unitTitle: `Title of ${unit}`,
          lessons: [
            {
              lessonSlug: 'first-lesson',
              lessonTitle: 'Title of first-lesson',
            },
            {
              lessonSlug: 'second-lesson',
              lessonTitle: 'Title of second-lesson',
            },
          ],
        },
      ]);
    },
  );

  it('sends no unit filter when unit is omitted', async () => {
    const { getKeyStageSubjectLessons } = await caller();

    await getKeyStageSubjectLessons.getKeyStageSubjectLessons({
      keyStage: 'ks3',
      subject: 'maths',
    });

    const [{ query, variables }] = sentRequests();
    expect(query).not.toContain('$unit');
    expect(variables).toStrictEqual({
      filter: { subject_slug: 'maths', keystage_slug: 'ks3' },
      offset: 0,
      limit: 20,
    });
  });
});

describe('GET /key-stages/{keyStage}/subject/{subject}/check-restricted', () => {
  beforeEach(() => {
    mocks.owaClientRequestMock.mockReset();
    // no lessons, so the gate is never asked and only the slug query is sent
    mocks.owaClientRequestMock.mockResolvedValue({
      [unitVariantLessonsView]: [],
    });
  });

  it('sends the same query text whatever the unit, with the unit in the variables', async () => {
    const { getKeyStageSubjectLessons } = await caller();

    for (const unit of ['perimeter-and-area', 'fractions-of-amounts-123']) {
      await getKeyStageSubjectLessons.getKeyStageSubjectLessonRestrictions({
        keyStage: 'ks3',
        subject: 'maths',
        unit,
      });
    }

    const [first, second] = sentRequests();
    expect(first.query).toBe(second.query);
    expect(first.query).toMatch(/unit_slug: \{ _eq: \$unit \}/);
    expect(first.query).not.toContain('perimeter-and-area');
    expect(second.query).not.toContain('fractions-of-amounts-123');
    expect(first.variables.unit).toBe('perimeter-and-area');
    expect(second.variables.unit).toBe('fractions-of-amounts-123');
  });

  it('refuses a unit that is not a slug', async () => {
    const { getKeyStageSubjectLessons } = await caller('v1');

    const request =
      getKeyStageSubjectLessons.getKeyStageSubjectLessonRestrictionsV1({
        keyStage: 'ks3',
        subject: 'maths',
        unit: notSlugs[0],
      });

    await expect(request).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    expect(mocks.owaClientRequestMock).not.toHaveBeenCalled();
  });

  it('sends no unit filter when unit is omitted', async () => {
    const { getKeyStageSubjectLessons } = await caller();

    await getKeyStageSubjectLessons.getKeyStageSubjectLessonRestrictions({
      keyStage: 'ks3',
      subject: 'maths',
    });

    const [{ query, variables }] = sentRequests();
    expect(query).not.toContain('$unit');
    expect(variables).not.toHaveProperty('unit');
  });
});
