import type { GraphQLClient } from 'graphql-request';
import { describe, expect, it, vi } from 'vitest';
import { getAllSubjects } from '@/lib/bulk-data/get-data';
import { subjectSlugs } from '@/lib/keyStageAndSubjects';
import { currentCycle, subjectPhaseView } from '@/lib/owaClient';

function fakeClient() {
  const request = vi.fn().mockResolvedValue({
    [subjectPhaseView]: [
      {
        cycle: '1',
        title: 'Maths',
        slug: 'maths',
        keystages: [],
        phases: [{ title: 'Primary', slug: 'primary' }],
        ks4_options: null,
        display_order: 1,
      },
    ],
  });

  return { client: { request } as unknown as GraphQLClient, request };
}

/** The query and variables of the one request sent, the query on one line. */
function sentRequest(request: ReturnType<typeof vi.fn>) {
  expect(request).toHaveBeenCalledOnce();
  const [query, variables] = request.mock.calls[0] as [
    string,
    Record<string, unknown>,
  ];
  return { query: query.replace(/\s+/g, ' ').trim(), variables };
}

function subjectsQuery(declarations: string, slugFilter: string) {
  return `query ($currentCycle: String!${declarations}) @cached(ttl: 300) { ${subjectPhaseView}( where: { cycle: { _eq: $currentCycle } ${slugFilter} _not: {slug: {_eq: "financial-education"}} } order_by: { display_order: asc } ) { title slug keystages phases ks4_options display_order } }`;
}

describe('getAllSubjects', () => {
  it('passes the subject of a sequence filter as the GraphQL variable $subjectSlug', async () => {
    const { client, request } = fakeClient();

    const res = await getAllSubjects(client, 'maths-primary');

    const { query, variables } = sentRequest(request);
    expect(query).toBe(
      subjectsQuery(', $subjectSlug: String!', 'slug: { _eq: $subjectSlug }'),
    );
    expect(variables).toStrictEqual({ currentCycle, subjectSlug: 'maths' });
    expect(res).toStrictEqual([
      { sequenceSlug: 'maths-primary', subjectTitle: 'Maths' },
    ]);
  });

  it('asks for every served subject without a sequence filter', async () => {
    const { client, request } = fakeClient();

    await getAllSubjects(client);

    const { query, variables } = sentRequest(request);
    expect(query).toBe(
      subjectsQuery('', `slug: { _in: ${JSON.stringify(subjectSlugs)} }`),
    );
    expect(variables).toStrictEqual({ currentCycle });
  });
});
