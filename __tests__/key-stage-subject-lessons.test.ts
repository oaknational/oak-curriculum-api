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
    key: 'getKeyStageSubjectLessonsV1',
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

const v0Procedures = procedures.filter(({ major }) => major === 'v0');
const v1Procedures = procedures.filter(({ major }) => major === 'v1');

const lessonsKeys = {
  v0: 'getKeyStageSubjectLessons',
  v1: 'getKeyStageSubjectLessonsV1',
} as const;

const notSlugs = [
  'Perimeter And Area',
  'perimeter_and_area',
  'perimeter and area',
  'Perimeter-And-Area',
  'perimeter--and-area',
  '-perimeter',
  'perimeter-',
];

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

describe.each(procedures)('$name', ({ major, key, fields }) => {
  it('sends the same query for any unit, with the unit in the variables', async () => {
    const units = ['perimeter-and-area', 'fractions-of-amounts-123'];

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

describe.each(v0Procedures)('$name', ({ major, key, noLessons }) => {
  it.each(notSlugs)(
    'accepts the unit %j, any string, and answers with no lessons when no unit has that slug',
    async (unit) => {
      const res = await send(major, key, { ...scope, unit });

      expect(res).toStrictEqual(noLessons);
      const [{ variables }] = sentRequests();
      expect(variables).toStrictEqual({ ...pageVariables, unit });
    },
  );
});

describe.each(v1Procedures)('$name', ({ major, key }) => {
  it.each(notSlugs)(
    'refuses the unit %j, which is not a slug, before any query is sent',
    async (unit) => {
      const request = send(major, key, { ...scope, unit });

      await expect(request).rejects.toBeInstanceOf(TRPCError);
      await expect(request).rejects.toMatchObject({ code: 'BAD_REQUEST' });
      expect(mocks.owaClientRequestMock).not.toHaveBeenCalled();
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

      const res = await send(major, lessonsKeys[major], {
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

// The surface snapshots leave out `pattern` and `example`, so these check the
// parameter itself.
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

  it('is a slug on v1', () => {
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
