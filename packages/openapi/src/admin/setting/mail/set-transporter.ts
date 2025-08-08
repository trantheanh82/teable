import type { RouteConfig } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';
import { axios } from '../../../axios';
import { registerRoute } from '../../../utils';

export enum MailTransporterType {
  DEFAULT = 'default',
  TEST = 'test123456',
  NOTIFY = 'notify',
  AUTOMATION = 'automation',
}

export const SET_MAIL_TRANSPORTER = '/admin/setting/set-mail-transporter';

export const mailTransporterSchema = z.object({
  senderName: z.string().optional(),
  sender: z.string(),
  host: z.string(),
  port: z.number(),
  secure: z.boolean().optional(),
  auth: z.object({
    user: z.string(),
    pass: z.string(),
  }),
});
export type IMailTransporter = z.infer<typeof mailTransporterSchema>;

const nameSchema = z.literal('notifyMailTransporter').or(z.literal('automationMailTransporter'));

export const setMailTransporterRoSchema = z.object({
  name: nameSchema,
  transporter: mailTransporterSchema,
});

export type ISetMailTransporterRo = z.infer<typeof setMailTransporterRoSchema>;

export const setMailTransporterVoSchema = z.object({
  name: nameSchema,
  transporter: mailTransporterSchema,
});

export type ISetMailTransporterVo = z.infer<typeof setMailTransporterVoSchema>;

export const SetMailTransporterRoute: RouteConfig = registerRoute({
  method: 'put',
  path: SET_MAIL_TRANSPORTER,
  description: 'Set mail transporter',
  request: {
    body: {
      content: {
        'application/json': {
          schema: setMailTransporterRoSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Set mail transporter successfully.',
      content: {
        'application/json': {
          schema: setMailTransporterVoSchema,
        },
      },
    },
  },
  tags: ['admin', 'setting'],
});

export const setMailTransporter = async (
  data: ISetMailTransporterRo
): Promise<ISetMailTransporterVo> => {
  const response = await axios.put<ISetMailTransporterVo>(SET_MAIL_TRANSPORTER, data);
  return response.data;
};
