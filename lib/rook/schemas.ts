import { z } from "zod";

export const authorizerResponse = z.object({
  data_source: z.string(),
  authorized: z.boolean(),
  authorization_url: z.string().url().nullish(),
});
export type AuthorizerResponse = z.infer<typeof authorizerResponse>;

export const authorizedSourcesResponse = z
  .object({
    data_sources: z.array(z.object({ data_source: z.string(), authorized: z.boolean(), image: z.string().nullish() })),
  })
  .passthrough();
export type AuthorizedSource = z.infer<typeof authorizedSourcesResponse>["data_sources"][number];

export const bindingResponse = z
  .object({
    qr_code: z.string(),
    universal_link: z.string().nullish(),
  })
  .passthrough();
export type BindingResponse = z.infer<typeof bindingResponse>;

export const messageResponse = z.object({ message: z.string().optional() }).passthrough();

export const usersStatusResponse = z
  .object({
    total_created_users: z.number().optional(),
    total_active_users: z.number().optional(),
    users: z.array(z.object({ user_id: z.string(), active: z.boolean().optional(), data_sources: z.array(z.unknown()).optional() }).passthrough()).optional(),
  })
  .passthrough();

/** Documento de ROOK (API y webhooks comparten esquema). Validación mínima: el resto se guarda en bruto. */
export const rookDocument = z
  .object({
    client_uuid: z.string().optional(),
    user_id: z.string().optional(),
    version: z.number().optional(),
    document_version: z.number().int().optional(),
    data_structure: z.string(),
    auto_detected: z.boolean().optional(),
  })
  .passthrough();
export type RookDocument = z.infer<typeof rookDocument> & Record<string, unknown>;

export const rookNotification = z
  .object({
    client_uuid: z.string().optional(),
    user_id: z.string().optional(),
    action: z.string(),
    action_datetime: z.string().optional(),
    data_source: z.string().nullish(),
    level: z.string().nullish(),
    message: z.string().nullish(),
  })
  .passthrough();
export type RookNotification = z.infer<typeof rookNotification>;
