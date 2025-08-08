import type { ISetMailTransporterRo, ITestMailTransporterRo } from '@teable/openapi';
import { match } from 'ts-pattern';
import type { IEventContext } from '../core-event';
import { CoreEvent } from '../core-event';
import { Events } from '../event.enum';

export type IMailTransporterUpdatePayload = ISetMailTransporterRo;

export class MailTransporterUpdateEvent extends CoreEvent<IMailTransporterUpdatePayload> {
  public readonly name = Events.MAIL_TRANSPORTER_UPDATE;

  constructor(payload: IMailTransporterUpdatePayload, context: IEventContext) {
    super(payload, context);
  }
}

export type IMailTransporterTestPayload = ITestMailTransporterRo;

export class MailTransporterTestEvent extends CoreEvent<IMailTransporterTestPayload> {
  public readonly name = Events.MAIL_TRANSPORTER_TEST;

  constructor(payload: IMailTransporterTestPayload, context: IEventContext) {
    super(payload, context);
  }
}

export class MailEventFactory {
  static create(
    name: string,
    payload: IMailTransporterUpdatePayload | IMailTransporterTestPayload,
    context: IEventContext
  ) {
    return match(name)
      .with(Events.MAIL_TRANSPORTER_UPDATE, () => {
        return new MailTransporterUpdateEvent(payload as IMailTransporterUpdatePayload, context);
      })
      .with(Events.MAIL_TRANSPORTER_TEST, () => {
        return new MailTransporterTestEvent(payload as IMailTransporterTestPayload, context);
      })
      .otherwise(() => null);
  }
}
