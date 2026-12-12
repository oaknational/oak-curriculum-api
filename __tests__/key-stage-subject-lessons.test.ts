import { TRPCError } from '@trpc/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ApiMajor } from '@/lib/apiVersion';
import { unitVariantLessonsView } from '@/lib/owaClient';
import { openApiDocumentFor } from '@/lib/zod-openapi/schema/generateDocument';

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

// The variable declarations of the lessons query when no unit is passed as a
// variable.
const headerWithoutUnitVariable =
  'query ($filter: jsonb!, $offset: Int! $limit: Int!) {';

// Callers are built on the shared router, so a procedure is reached by its key
// rather than by the major: the v1 tests call the v1 twins by name.
async function caller(major: ApiMajor) {
  const { authedCaller } = await import('./helper');
  return authedCaller(1, major).caller;
}

beforeEach(() => {
  mocks.owaClientRequestMock.mockReset();
  // no lessons, so check-restricted never asks the gate and only the lessons
  // query is sent
  mocks.owaClientRequestMock.mockResolvedValue({
    [unitVariantLessonsView]: [],
  });
});

describe('GET /key-stages/{keyStage}/subject/{subject}/lessons from v1', () => {
  it('sends the same query text whatever the unit, with the unit in the variables', async () => {
    const { getKeyStageSubjectLessons } = await caller('v1');

    for (const unit of ['perimeter-and-area', 'fractions-of-amounts-123']) {
      await getKeyStageSubjectLessons.getKeyStageSubjectLessonsV1({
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
    const { getKeyStageSubjectLessons } = await caller('v1');

    const request = getKeyStageSubjectLessons.getKeyStageSubjectLessonsV1({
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
      const { getKeyStageSubjectLessons } = await caller('v1');

      const res = await getKeyStageSubjectLessons.getKeyStageSubjectLessonsV1({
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
    const { getKeyStageSubjectLessons } = await caller('v1');

    await getKeyStageSubjectLessons.getKeyStageSubjectLessonsV1({
      keyStage: 'ks3',
      subject: 'maths',
    });

    const [{ query, variables }] = sentRequests();
    expect(query).toContain(headerWithoutUnitVariable);
    expect(query).not.toContain('unit_slug: {');
    expect(variables).toStrictEqual({
      filter: { subject_slug: 'maths', keystage_slug: 'ks3' },
      offset: 0,
      limit: 20,
    });
  });
});

// `/api/v0` is frozen and is left as it is until it is retired. These describe
// what it does today, so that a change to it has to be deliberate.
describe('GET /key-stages/{keyStage}/subject/{subject}/lessons on v0', () => {
  it.each([
    'perimeter-and-area',
    'perimeter-and-area-123',
    'Perimeter-And-Area',
    'perimeter and area',
  ])('writes the unit %j into the query text', async (unit) => {
    const { getKeyStageSubjectLessons } = await caller('v0');

    await getKeyStageSubjectLessons.getKeyStageSubjectLessons({
      keyStage: 'ks3',
      subject: 'maths',
      unit,
    });

    const [{ query, variables }] = sentRequests();
    expect(query).toContain(headerWithoutUnitVariable);
    expect(query).toContain(`unit_slug: {_eq: "${unit}"}`);
    expect(query).not.toContain('$unit');
    expect(variables).toStrictEqual({
      filter: { subject_slug: 'maths', keystage_slug: 'ks3' },
      offset: 0,
      limit: 20,
    });
  });

  it.each([undefined, ''])(
    'sends no unit filter when unit is %j',
    async (unit) => {
      const { getKeyStageSubjectLessons } = await caller('v0');

      await getKeyStageSubjectLessons.getKeyStageSubjectLessons({
        keyStage: 'ks3',
        subject: 'maths',
        unit,
      });

      const [{ query, variables }] = sentRequests();
      expect(query).toContain(headerWithoutUnitVariable);
      expect(query).not.toContain('unit_slug: {');
      expect(variables).toStrictEqual({
        filter: { subject_slug: 'maths', keystage_slug: 'ks3' },
        offset: 0,
        limit: 20,
      });
    },
  );
});

describe('GET /key-stages/{keyStage}/subject/{subject}/check-restricted from v1', () => {
  it('sends the same query text whatever the unit, with the unit in the variables', async () => {
    const { getKeyStageSubjectLessons } = await caller('v1');

    for (const unit of ['perimeter-and-area', 'fractions-of-amounts-123']) {
      await getKeyStageSubjectLessons.getKeyStageSubjectLessonRestrictionsV1({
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

  it.each(notSlugs)('refuses a unit that is not a slug: %j', async (unit) => {
    const { getKeyStageSubjectLessons } = await caller('v1');

    const request =
      getKeyStageSubjectLessons.getKeyStageSubjectLessonRestrictionsV1({
        keyStage: 'ks3',
        subject: 'maths',
        unit,
      });

    await expect(request).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    expect(mocks.owaClientRequestMock).not.toHaveBeenCalled();
  });

  it('sends no unit filter when unit is omitted', async () => {
    const { getKeyStageSubjectLessons } = await caller('v1');

    await getKeyStageSubjectLessons.getKeyStageSubjectLessonRestrictionsV1({
      keyStage: 'ks3',
      subject: 'maths',
    });

    const [{ query, variables }] = sentRequests();
    expect(query).toContain(headerWithoutUnitVariable);
    expect(query).not.toContain('unit_slug: {');
    expect(variables).not.toHaveProperty('unit');
  });
});

// `/api/v0` is frozen: see the lessons tests above.
describe('GET /key-stages/{keyStage}/subject/{subject}/check-restricted on v0', () => {
  it.each(['perimeter-and-area', 'perimeter and area'])(
    'writes the unit %j into the query text',
    async (unit) => {
      const { getKeyStageSubjectLessons } = await caller('v0');

      await getKeyStageSubjectLessons.getKeyStageSubjectLessonRestrictions({
        keyStage: 'ks3',
        subject: 'maths',
        unit,
      });

      const [{ query, variables }] = sentRequests();
      expect(query).toContain(headerWithoutUnitVariable);
      expect(query).toContain(`unit_slug: {_eq: "${unit}"}`);
      expect(query).not.toContain('$unit');
      expect(variables).not.toHaveProperty('unit');
    },
  );

  it.each([undefined, ''])(
    'sends no unit filter when unit is %j',
    async (unit) => {
      const { getKeyStageSubjectLessons } = await caller('v0');

      await getKeyStageSubjectLessons.getKeyStageSubjectLessonRestrictions({
        keyStage: 'ks3',
        subject: 'maths',
        unit,
      });

      const [{ query, variables }] = sentRequests();
      expect(query).not.toContain('unit_slug: {');
      expect(variables).not.toHaveProperty('unit');
    },
  );
});

// The surface snapshots leave out `pattern` and `example`, so they cannot see
// this difference between the majors.
describe.each([
  '/key-stages/{keyStage}/subject/{subject}/lessons',
  '/key-stages/{keyStage}/subject/{subject}/check-restricted',
])('the unit parameter of %s', (path) => {
  function unitParameter(major: ApiMajor) {
    const operation = openApiDocumentFor(major).paths?.[path]?.get;
    return operation?.parameters?.find(
      (parameter) => 'name' in parameter && parameter.name === 'unit',
    );
  }

  it('is any string on v0', () => {
    expect(unitParameter('v0')).toStrictEqual({
      in: 'query',
      name: 'unit',
      schema: {
        type: 'string',
        description: 'Optional unit slug to additionally filter by',
      },
      description: 'Optional unit slug to additionally filter by',
    });
  });

  it('is a slug from v1', () => {
    expect(unitParameter('v1')).toStrictEqual({
      in: 'query',
      name: 'unit',
      schema: {
        type: 'string',
        pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$',
        description: 'Optional unit slug to additionally filter by',
        example: 'perimeter-and-area',
      },
      description: 'Optional unit slug to additionally filter by',
    });
  });
});
