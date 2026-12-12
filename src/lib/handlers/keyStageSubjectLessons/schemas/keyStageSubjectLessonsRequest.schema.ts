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
  unit: unitSlugSchema
    .describe('Optional unit slug to additionally filter by')
    .optional(),
  offset: offsetSchema,
  limit: limitSchema,
});
