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

// From v1, `unit` must be a slug. `/api/v0` is frozen and keeps the schema
// above.
export const keyStageSubjectLessonsRequestSchemaV1 =
  keyStageSubjectLessonsRequestSchema.extend({
    unit: unitSlugSchema
      .describe('Optional unit slug to additionally filter by')
      .optional(),
  });
