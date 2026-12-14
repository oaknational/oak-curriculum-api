import {
  limitSchema,
  offsetSchema,
  subjectSlugSchema,
  keyStageSlugSchema,
  unitSlugSchema,
} from '@/lib/handlers/commonTypes';
import * as z from 'zod/v4';

export const keyStageSubjectLessonsRequestSchema = z.object({
  keyStage: keyStageSlugSchema,
  subject: subjectSlugSchema,
  unit: z
    .string()
    .describe('Optional unit slug to additionally filter by')
    .optional(),
  offset: offsetSchema,
  limit: limitSchema,
});

const unitDescription = 'Optional unit slug to additionally filter by';

// From v1, `unit` is validated as a slug, as key stage and subject are, and an
// empty one reads as no filter. `/api/v0` keeps the schema above.
export const keyStageSubjectLessonsRequestSchemaV1 =
  keyStageSubjectLessonsRequestSchema.extend({
    unit: z
      .preprocess(
        (unit) => (unit === '' ? undefined : unit),
        unitSlugSchema.describe(unitDescription).optional(),
      )
      .describe(unitDescription),
  });
