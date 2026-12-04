import { z } from 'zod';

export const SupportCategoryEnum = z.enum(['GENERAL', 'BILLING', 'CLINICAL', 'TECHNICAL']);

export const CreateSupportTicketDtoSchema = z.object({
  category: SupportCategoryEnum.default('GENERAL'),
  subject: z.string().min(3, 'Subject must be at least 3 characters').max(140),
  message: z.string().min(5, 'Please include ticket details').max(2000),
});
export type CreateSupportTicketDto = z.infer<typeof CreateSupportTicketDtoSchema>;

export const GlobalSearchResultSchema = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string().optional(),
  category: z.string(),
  href: z.string(),
});
export type GlobalSearchResult = z.infer<typeof GlobalSearchResultSchema>;
