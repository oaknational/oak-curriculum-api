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

/** The query, on one line, and the variables of each request sent. */
function sentRequests(): {
  query: string;
  variables: Record<string, unknown>;
}[] {
  return mocks.owaClientRequestMock.mock.calls.map(([query, variables]) => ({
    query: String(query).replace(/\s+/g, ' ').trim(),
    variables: variables as Record<string, unknown>,
  }));
}

function lessonsQuery(fields: string, withUnit: boolean) {
  const declarations = withUnit ? ', $unit: String' : '';
  const unitFilter = withUnit ? ' unit_slug: { _eq: $unit }' : '';
  return `query ($filter: jsonb!, $offset: Int! $limit: Int!${declarations}) { ${unitVariantLessonsView}( where: { programme_fields: { _contains: $filter } is_legacy: { _eq: false }${unitFilter} }, offset: $offset, limit: $limit, order_by: {unit_slug: asc} ) { ${fields} } }`;
}

const lessonSlugField = 'lesson_slug: lesson_data(path: "slug")';
const lessonFields = `${lessonSlugField} lesson_title: lesson_data(path: "title") unit_slug unit_title:unit_data(path:"title")`;

interface Input {
  keyStage: string;
  subject: string;
  unit?: string;
}

// Callers are built on the shared router, so a procedure is reached by its key
// whatever the major.
const procedures = [
  {
    name: 'GET /key-stages/{keyStage}/subject/{subject}/lessons on v0',
    major: 'v0',
    key: 'getKeyStageSubjectLessons',
    fields: lessonFields,
    noLessons: [],
  },
  {
    name: 'GET /key-stages/{keyStage}/subject/{subject}/lessons on v1',
    major: 'v1',
    key: 'getKeyStageSubjectLessons',
    fields: lessonFields,
    noLessons: [],
  },
  {
    name: 'GET /key-stages/{keyStage}/subject/{subject}/check-restricted on v0',
    major: 'v0',
    key: 'getKeyStageSubjectLessonRestrictions',
    fields: lessonSlugField,
    noLessons: {},
  },
  {
    name: 'GET /key-stages/{keyStage}/subject/{subject}/check-restricted on v1',
    major: 'v1',
    key: 'getKeyStageSubjectLessonRestrictionsV1',
    fields: lessonSlugField,
    noLessons: {},
  },
] as const satisfies readonly {
  name: string;
  major: ApiMajor;
  key: string;
  fields: string;
  noLessons: unknown;
}[];

async function send(
  major: ApiMajor,
  key: (typeof procedures)[number]['key'],
  input: Input,
): Promise<unknown> {
  const { authedCaller } = await import('./helper');
  const { getKeyStageSubjectLessons } = authedCaller(1, major).caller;
  return getKeyStageSubjectLessons[key](input);
}

const scope = { keyStage: 'ks3', subject: 'maths' };
const pageVariables = {
  filter: { subject_slug: 'maths', keystage_slug: 'ks3' },
  offset: 0,
  limit: 20,
};

beforeEach(() => {
  mocks.owaClientRequestMock.mockReset();
  // no lessons, so check-restricted never asks the gate and only the lessons
  // query is sent
  mocks.owaClientRequestMock.mockResolvedValue({
    [unitVariantLessonsView]: [],
  });
});

describe.each(procedures)('$name', ({ major, key, fields, noLessons }) => {
  it('sends the same query for any unit, with the unit in the variables', async () => {
    const units = [
      'perimeter-and-area',
      'fractions-of-amounts-123',
      'Perimeter And Area',
    ];

    for (const unit of units) {
      await send(major, key, { ...scope, unit });
    }

    const sent = sentRequests();
    expect(sent.map(({ query }) => query)).toStrictEqual(
      units.map(() => lessonsQuery(fields, true)),
    );
    expect(sent.map(({ variables }) => variables.unit)).toStrictEqual(units);
  });

  it.each(['perimeter-and-area', 'perimeter-and-area-123'])(
    'filters by the unit slug %s',
    async (unit) => {
      await send(major, key, { ...scope, unit });

      const [{ query, variables }] = sentRequests();
      expect(query).toBe(lessonsQuery(fields, true));
      expect(variables).toStrictEqual({ ...pageVariables, unit });
    },
  );

  it.each(['Perimeter And Area', 'perimeter_and_area', 'perimeter and area'])(
    'accepts the unit %j and answers with no lessons when no unit has that slug',
    async (unit) => {
      const res = await send(major, key, { ...scope, unit });

      expect(res).toStrictEqual(noLessons);
      const [{ variables }] = sentRequests();
      expect(variables).toStrictEqual({ ...pageVariables, unit });
    },
  );

  it.each([undefined, ''])(
    'sends no unit filter when unit is %j',
    async (unit) => {
      await send(major, key, { ...scope, unit });

      const [{ query, variables }] = sentRequests();
      expect(query).toBe(lessonsQuery(fields, false));
      expect(variables).toStrictEqual(pageVariables);
    },
  );
});

describe.each(['v0', 'v1'] as const)(
  'GET /key-stages/{keyStage}/subject/{subject}/lessons on %s',
  (major) => {
    it('groups the lessons of the unit by unit', async () => {
      const unit = 'perimeter-and-area';
      mocks.owaClientRequestMock.mockResolvedValue({
        [unitVariantLessonsView]: [
          lessonRow(unit, 'first-lesson'),
          lessonRow(unit, 'second-lesson'),
        ],
      });

      const res = await send(major, 'getKeyStageSubjectLessons', {
        ...scope,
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
    });
  },
);
