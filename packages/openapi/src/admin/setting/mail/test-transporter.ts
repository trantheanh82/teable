import type { RouteConfig } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';
import { axios } from '../../../axios';
import { registerRoute } from '../../../utils';
import { mailTransporterSchema } from './set-transporter';

export const TEST_MAIL_TRANSPORTER = '/admin/setting/test-mail-transporter';

export const testMailTransporterRoSchema = z.object({
  to: z.string().email(),
  message: z.string().optional().default('Test'),
  transporter: mailTransporterSchema,
});

export type ITestMailTransporterRo = z.infer<typeof testMailTransporterRoSchema>;

export const testMailTransporterVoSchema = testMailTransporterRoSchema;

export type ITestMailTransporterVo = z.infer<typeof testMailTransporterVoSchema>;

export const TestMailTransporterRoute: RouteConfig = registerRoute({
  method: 'post',
  path: TEST_MAIL_TRANSPORTER,
  description: 'Test mail transporter',
  request: {
    body: {
      content: {
        'application/json': {
          schema: testMailTransporterRoSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Test mail transporter successfully.',
      content: {
        'application/json': {
          schema: testMailTransporterVoSchema,
        },
      },
    },
  },
  tags: ['admin', 'setting'],
});

export const testMailTransporter = async (
  data: ITestMailTransporterRo
): Promise<ITestMailTransporterVo> => {
  const response = await axios.post<ITestMailTransporterVo>(TEST_MAIL_TRANSPORTER, data);
  return response.data;
};
