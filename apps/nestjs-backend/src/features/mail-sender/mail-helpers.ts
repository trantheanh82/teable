import { BadRequestException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { createTransport } from 'nodemailer';
import type * as smtpTransport from 'nodemailer/lib/smtp-transport';

export const helpers = (config: ConfigService) => {
  const publicOrigin = config.get<string>('PUBLIC_ORIGIN');
  return {
    publicOrigin: function () {
      return publicOrigin;
    },
    currentYear: function () {
      return new Date().getFullYear();
    },
  };
};

export const verifyTransporter = (config: string | smtpTransport | smtpTransport.Options) => {
  const transporter = createTransport(config);
  transporter.verify((err) => {
    console.log('verifyTransporter err', err);
    if (err) {
      throw new BadRequestException(`Invalid mail transporter: ${err instanceof Error}`);
    }
  });
};

export const buildEmailFrom = (sender: string, senderName?: string) => {
  if (!senderName) {
    return sender;
  }
  return `${senderName} <${sender}>`;
};
