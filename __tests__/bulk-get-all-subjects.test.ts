import type { GraphQLClient } from 'graphql-request';
import { describe, expect, it, vi } from 'vitest';
import { getAllSubjects } from '@/lib/bulk-data/get-data';
import { subjectPhaseView } from '@/lib/owaClient';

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

describe('getAllSubjects', () => {
  it('sends the subject of a sequence filter as a variable, not as query text', async () => {
    const { client, request } = fakeClient();

    const res = await getAllSubjects(client, 'maths-primary');

    const [query, variables] = request.mock.calls[0] as [
      string,
      Record<string, unknown>,
    ];
    expect(query).toMatch(/\$subjectSlug: String!/);
    expect(query).toMatch(/slug: \{ _eq: \$subjectSlug \}/);
    expect(query).not.toContain('"maths"');
    expect(variables).toMatchObject({ subjectSlug: 'maths' });
    expect(res).toStrictEqual([
      { sequenceSlug: 'maths-primary', subjectTitle: 'Maths' },
    ]);
  });

  it('declares no subject variable without a sequence filter', async () => {
    const { client, request } = fakeClient();

    await getAllSubjects(client);

    const [query, variables] = request.mock.calls[0] as [
      string,
      Record<string, unknown>,
    ];
    expect(query).not.toContain('$subjectSlug');
    expect(variables).not.toHaveProperty('subjectSlug');
  });
});
