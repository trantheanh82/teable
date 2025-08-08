import type { OnModuleInit } from '@nestjs/common';
import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import type { ISendMailOptions } from '@nestjs-modules/mailer';
import { MailerService } from '@nestjs-modules/mailer';
import type { IMailTransporter } from '@teable/openapi';
import { CollaboratorType, MailTransporterType, SettingKey } from '@teable/openapi';
import { IMailConfig, MailConfig } from '../../configs/mail.config';
import { Events, MailTransporterTestEvent } from '../../event-emitter/events';
import { SettingOpenApiService } from '../setting/open-api/setting-open-api.service';
import { buildEmailFrom } from './mail-helpers';

@Injectable()
export class MailSenderService implements OnModuleInit {
  private logger = new Logger(MailSenderService.name);
  private readonly transporterMap: Record<string, IMailTransporter> = {};
  constructor(
    private readonly mailService: MailerService,
    @MailConfig() private readonly mailConfig: IMailConfig,
    private readonly settingOpenApiService: SettingOpenApiService
  ) {
    const { host, port, secure, auth } = this.mailConfig;
    const defaultTransport: IMailTransporter = {
      senderName: this.mailConfig.senderName,
      sender: this.mailConfig.sender,
      host,
      port,
      secure,
      auth: {
        user: auth.user || '',
        pass: auth.pass || '',
      },
    };
    this.transporterMap = {
      [MailTransporterType.DEFAULT]: defaultTransport,
      [MailTransporterType.NOTIFY]: defaultTransport,
      [MailTransporterType.AUTOMATION]: defaultTransport,
    };
  }

  async onModuleInit() {
    const defaultTransport = this.transporterMap[MailTransporterType.DEFAULT];
    this.addTransporter(MailTransporterType.NOTIFY, defaultTransport);
    this.addTransporter(MailTransporterType.AUTOMATION, defaultTransport);
    await this.syncTransporter();
  }

  async addTransporter(name: string, config: IMailTransporter) {
    this.mailService.addTransporter(name, config);
    this.transporterMap[name] = config;
  }

  @OnEvent(Events.MAIL_TRANSPORTER_UPDATE)
  async syncTransporter() {
    const setting = await this.settingOpenApiService.getSetting([
      SettingKey.NOTIFY_MAIL_TRANSPORTER,
      SettingKey.AUTOMATION_MAIL_TRANSPORTER,
    ]);

    const defaultTransport = this.transporterMap[MailTransporterType.DEFAULT];
    const settingNotifyTransport = setting[SettingKey.NOTIFY_MAIL_TRANSPORTER];
    const settingAutomationTransport = setting[SettingKey.AUTOMATION_MAIL_TRANSPORTER];

    const notifyTransport = settingNotifyTransport || defaultTransport;
    this.addTransporter(MailTransporterType.NOTIFY, notifyTransport);

    const automationTransport = settingAutomationTransport || notifyTransport || defaultTransport;
    this.addTransporter(MailTransporterType.AUTOMATION, automationTransport);
  }

  @OnEvent(Events.MAIL_TRANSPORTER_TEST)
  async testTransporter(event: MailTransporterTestEvent) {
    const { to, message, transporter } = event.payload;
    this.addTransporter(MailTransporterType.TEST, transporter);
    const option = await this.htmlEmailOptions({
      to,
      title: 'Teable Mail Test',
      message,
      buttonUrl: this.mailConfig.origin,
      buttonText: 'Teable',
    });
    await this.sendMail({
      transporterName: MailTransporterType.TEST,
      to,
      from: buildEmailFrom(transporter.sender, transporter.senderName),
      ...option,
    });

    // reset transporter to default
    this.addTransporter(MailTransporterType.TEST, this.transporterMap[MailTransporterType.DEFAULT]);
  }

  async sendMail(
    mailOptions: ISendMailOptions,
    extra?: { shouldThrow?: boolean }
  ): Promise<boolean> {
    let from = mailOptions.from;
    if (!from && mailOptions.transporterName) {
      const transporter = this.transporterMap[mailOptions.transporterName];
      from = buildEmailFrom(transporter.sender, transporter.senderName);
    }

    const sender = this.mailService
      .sendMail({
        ...mailOptions,
        from,
      })
      .then(() => true);
    if (extra?.shouldThrow) {
      return sender;
    }

    return sender.catch((reason) => {
      if (reason) {
        console.error(reason);
        this.logger.error(`Mail sending failed: ${reason.message}`, reason.stack);
      }
      return false;
    });
  }

  inviteEmailOptions(info: {
    name: string;
    brandName: string;
    email: string;
    resourceName: string;
    resourceType: CollaboratorType;
    inviteUrl: string;
  }) {
    const { name, email, inviteUrl, resourceName, resourceType, brandName } = info;
    const resourceAlias = resourceType === CollaboratorType.Space ? 'Space' : 'Base';

    return {
      subject: `${name} (${email}) invited you to their ${resourceAlias} ${resourceName} - ${brandName}`,
      template: 'normal',
      context: {
        name,
        email,
        resourceName,
        resourceAlias,
        inviteUrl,
        partialBody: 'invite',
        brandName,
      },
    };
  }

  async collaboratorCellTagEmailOptions(info: {
    notifyId: string;
    fromUserName: string;
    refRecord: {
      baseId: string;
      tableId: string;
      tableName: string;
      fieldName: string;
      recordIds: string[];
    };
  }) {
    const {
      notifyId,
      fromUserName,
      refRecord: { baseId, tableId, fieldName, tableName, recordIds },
    } = info;
    let subject, partialBody;
    const refLength = recordIds.length;

    const viewRecordUrlPrefix = `${this.mailConfig.origin}/base/${baseId}/${tableId}`;
    const { brandName } = await this.settingOpenApiService.getServerBrand();
    if (refLength <= 1) {
      subject = `${fromUserName} added you to the ${fieldName} field of a record in ${tableName}`;
      partialBody = 'collaborator-cell-tag';
    } else {
      subject = `${fromUserName} added you to ${refLength} records in ${tableName}`;
      partialBody = 'collaborator-multi-row-tag';
    }

    return {
      notifyMessage: subject,
      subject: `${subject} - ${brandName}`,
      template: 'normal',
      context: {
        notifyId,
        fromUserName,
        refLength,
        tableName,
        fieldName,
        recordIds,
        viewRecordUrlPrefix,
        partialBody,
        brandName,
      },
    };
  }

  async htmlEmailOptions(info: {
    to: string;
    title: string;
    message: string;
    buttonUrl: string;
    buttonText: string;
  }) {
    const { title, message } = info;
    const { brandName } = await this.settingOpenApiService.getServerBrand();
    return {
      notifyMessage: message,
      subject: `${title} - ${brandName}`,
      template: 'normal',
      context: {
        partialBody: 'html-body',
        brandName,
        ...info,
      },
    };
  }

  async commonEmailOptions(info: {
    to: string;
    title: string;
    message: string;
    buttonUrl: string;
    buttonText: string;
  }) {
    const { title, message } = info;
    const { brandName } = await this.settingOpenApiService.getServerBrand();
    return {
      notifyMessage: message,
      subject: `${title} - ${brandName}`,
      template: 'normal',
      context: {
        partialBody: 'common-body',
        brandName,
        ...info,
      },
    };
  }

  async resetPasswordEmailOptions(info: { name: string; email: string; resetPasswordUrl: string }) {
    const { name, email, resetPasswordUrl } = info;
    const { brandName } = await this.settingOpenApiService.getServerBrand();
    return {
      subject: `Reset your password - ${brandName}`,
      template: 'normal',
      context: {
        name,
        email,
        resetPasswordUrl,
        brandName,
        partialBody: 'reset-password',
      },
    };
  }

  async sendEmailVerifyCodeEmailOptions(info: { title: string; message: string }) {
    const { title } = info;
    const { brandName } = await this.settingOpenApiService.getServerBrand();
    return {
      subject: `${title} - ${brandName}`,
      template: 'normal',
      context: {
        partialBody: 'email-verify-code',
        brandName,
        ...info,
      },
    };
  }
}
