import type { INestApplication } from '@nestjs/common';
import type { ISetMailTransporterRo, ITestMailTransporterRo } from '@teable/openapi';
import {
  MailTransporterType,
  setMailTransporter,
  SettingKey,
  testMailTransporter,
} from '@teable/openapi';
import dayjs from 'dayjs';
import { EventEmitterService } from '../src/event-emitter/event-emitter.service';
import { Events } from '../src/event-emitter/events';
import { MailSenderService } from '../src/features/mail-sender/mail-sender.service';
import { createEventPromise } from './utils/event-promise';
import { initApp } from './utils/init-app';

const mockMailTransporter = {
  sender: 'xxx',
  senderName: 'TestSender',
  host: 'smtp.qq.com',
  port: 465,
  secure: true,
  auth: {
    user: 'xxx',
    pass: 'xxx',
  },
};

const mockMailTo = 'demo@teable.io';

const mockMailOptions = () => ({
  to: mockMailTo,
  title: 'Test',
  message: 'hi, this is a test mail at ' + dayjs().format('YYYY-MM-DD HH:mm:ss'),
  buttonUrl: 'https://teable.ai',
  buttonText: 'Text',
});

describe.skip('Mail sender  (e2e)', () => {
  let app: INestApplication;
  let mailSenderService: MailSenderService;
  let eventEmitterService: EventEmitterService;

  beforeAll(async () => {
    const appCtx = await initApp();
    app = appCtx.app;
    mailSenderService = app.get(MailSenderService);
    eventEmitterService = app.get(EventEmitterService);
  });

  afterAll(async () => {
    await app.close();
  });

  it('should set mail transporter and send mail', async () => {
    const mailSenderService = app.get(MailSenderService);
    mailSenderService.addTransporter(MailTransporterType.NOTIFY, mockMailTransporter);

    // change to your email
    const commonEmailOptions = await mailSenderService.htmlEmailOptions(mockMailOptions());
    const mailOptions = {
      transporterName: MailTransporterType.NOTIFY,
      to: mockMailTo,
      ...commonEmailOptions,
    };

    const sendRes = await mailSenderService.sendMail(mailOptions);
    expect(sendRes).toBe(true);
  });

  it('should save mail transporter and send mail', async () => {
    const mailTransporterUpdateEvent = createEventPromise(
      eventEmitterService,
      Events.MAIL_TRANSPORTER_UPDATE
    );

    const ro: ISetMailTransporterRo = {
      name: SettingKey.NOTIFY_MAIL_TRANSPORTER,
      transporter: mockMailTransporter,
    };

    const setRes = await setMailTransporter(ro);
    expect(setRes).toMatchObject(ro);

    await mailTransporterUpdateEvent;

    const commonEmailOptions = await mailSenderService.htmlEmailOptions(mockMailOptions());
    const mailOptions = {
      transporterName: MailTransporterType.NOTIFY,
      to: mockMailTo,
      ...commonEmailOptions,
    };
    const sendRes = await mailSenderService.sendMail(mailOptions);
    expect(sendRes).toBe(true);
  });

  it('should test mail transporter', async () => {
    const mailTransporterTestEvent = createEventPromise(
      eventEmitterService,
      Events.MAIL_TRANSPORTER_TEST
    );

    const ro: ITestMailTransporterRo = {
      to: mockMailTo,
      message: mockMailOptions().message,
      transporter: mockMailTransporter,
    };

    const setRes = await testMailTransporter(ro);

    await mailTransporterTestEvent;

    // wait for mail to be sent
    await new Promise((resolve) => setTimeout(resolve, 1000));

    expect(setRes).toMatchObject(ro);
  });
});
