import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type {
  IMailTransporter,
  ISetMailTransporterRo,
  SettingKey,
  ITestMailTransporterRo,
} from '@teable/openapi';
import { mailTransporterSchema, z } from '@teable/openapi';
import { setMailTransporter, testMailTransporter } from '@teable/openapi/src/admin/setting';
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  Switch,
  Form,
  Input,
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  FormDescription,
} from '@teable/ui-lib/shadcn';
import { toast } from '@teable/ui-lib/shadcn/ui/sonner';
import { PencilIcon, SendIcon } from 'lucide-react';
import { useMemo, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

interface EmailConfigFormProps {
  emailConfig?: IMailTransporter | null;
  setEmailConfig: (value?: IMailTransporter | null) => void;
}

interface Props {
  name: SettingKey.NOTIFY_MAIL_TRANSPORTER | SettingKey.AUTOMATION_MAIL_TRANSPORTER;
  emailConfig?: IMailTransporter | null;
}

const EmailConfigForm = (props: EmailConfigFormProps) => {
  const { setEmailConfig } = props;
  const defaultValues = useMemo(
    () =>
      props.emailConfig ?? {
        senderName: '',
        sender: '',
        host: '',
        port: 0,
        secure: false,
        auth: {
          user: '',
          pass: '',
        },
      },
    [props.emailConfig]
  );

  const form = useForm<IMailTransporter>({
    resolver: zodResolver(mailTransporterSchema),
    defaultValues: defaultValues,
  });
  const { reset } = form;

  useEffect(() => {
    reset(defaultValues);
  }, [defaultValues, reset]);

  const [testEmail, setTestEmail] = useState<string | null>(null);
  const { mutateAsync: testEmailConfig } = useMutation({
    mutationFn: (ro: ITestMailTransporterRo) => testMailTransporter(ro),
  });

  const testEmailSend = async () => {
    if (!testEmail) {
      return;
    }

    const checkEmail = z.string().email().safeParse(testEmail);
    if (!checkEmail.success) {
      toast.error('请输入正确的邮箱地址');
      return;
    }
    await testEmailConfig({
      to: testEmail,
      transporter: form.getValues(),
    });
    toast.success('测试邮件发送成功，请检查邮箱');
  };

  const onSubmit = () => {
    setEmailConfig(form.getValues());
  };

  return (
    <Form {...form}>
      <FormField
        control={form.control}
        name="host"
        render={({ field }) => (
          <FormItem className="space-y-2">
            <div>
              <FormLabel className="text-sm font-medium">{'服务器地址'}</FormLabel>
              <FormDescription className="text-sm text-muted-foreground">
                请输入 SMTP 邮件服务器地址，例如：smtp.example.com
              </FormDescription>
            </div>

            <FormControl>
              <Input
                value={field.value}
                onChange={(e) => {
                  field.onChange(e.target.value);
                  onSubmit();
                }}
              />
            </FormControl>
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="port"
        render={({ field }) => (
          <FormItem className="space-y-2">
            <FormLabel className="text-sm font-medium">{'端口'}</FormLabel>
            <FormControl>
              <Input
                type="number"
                value={field.value || undefined}
                onChange={(e) => {
                  field.onChange(Number(e.target.value));
                  onSubmit();
                }}
              />
            </FormControl>
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="secure"
        render={({ field }) => (
          <FormItem className=" space-y-2">
            <div>
              <FormLabel className="text-sm font-medium">{'SSL/TLS'}</FormLabel>
            </div>
            <FormControl>
              <Switch
                checked={field.value}
                onCheckedChange={(checked) => {
                  field.onChange(checked);
                  onSubmit();
                }}
              />
            </FormControl>
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="auth.user"
        render={({ field }) => (
          <FormItem className="space-y-2">
            <FormLabel className="text-sm font-medium">{'用户名'}</FormLabel>
            <FormControl>
              <Input
                value={field.value}
                onChange={(e) => {
                  field.onChange(e.target.value);
                  onSubmit();
                }}
              />
            </FormControl>
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="auth.pass"
        render={({ field }) => (
          <FormItem className="space-y-2">
            <FormLabel className="text-sm font-medium">{'密码'}</FormLabel>
            <FormControl>
              <Input
                type="password"
                value={field.value}
                onChange={(e) => {
                  field.onChange(e.target.value);
                  onSubmit();
                }}
              />
            </FormControl>
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="sender"
        render={({ field }) => (
          <FormItem className="space-y-2">
            <FormLabel className="text-sm font-medium">{'发件人地址'}</FormLabel>
            <FormControl>
              <Input
                value={field.value}
                onChange={(e) => {
                  field.onChange(e.target.value);
                  onSubmit();
                }}
              />
            </FormControl>
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="senderName"
        render={({ field }) => (
          <FormItem className="space-y-2">
            <FormLabel className="text-text-sm font-medium">{'发件人名称'}</FormLabel>
            <FormControl>
              <Input
                value={field.value}
                onChange={(e) => {
                  field.onChange(e.target.value);
                  onSubmit();
                }}
              />
            </FormControl>
          </FormItem>
        )}
      />
      <div className="flex items-center gap-2 ">
        <Input
          className="flex-1"
          type="email"
          value={testEmail ?? ''}
          onChange={(e) => setTestEmail(e.target.value)}
          placeholder="请输入测试邮箱"
        />
        <Button variant="outline" onClick={testEmailSend} disabled={!testEmail}>
          <SendIcon className="size-4" />
          测试
        </Button>
      </div>
    </Form>
  );
};

export const EmailConfig = (props: Props) => {
  const [open, setOpen] = useState(false);
  const [saveEmailConfig, setSaveEmailConfig] = useState<IMailTransporter | null | undefined>(
    props.emailConfig ?? null
  );

  useEffect(() => {
    setSaveEmailConfig(props.emailConfig ?? null);
  }, [props.emailConfig]);

  const queryClient = useQueryClient();
  const { mutateAsync: updateEmailConfig } = useMutation({
    mutationFn: (ro: ISetMailTransporterRo) => setMailTransporter(ro),
    onSuccess: () => {
      queryClient.invalidateQueries(['setting']);
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon">
          <PencilIcon className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>邮件配置</DialogTitle>
        </DialogHeader>
        <EmailConfigForm emailConfig={saveEmailConfig} setEmailConfig={setSaveEmailConfig} />
        <DialogFooter className="flex justify-end">
          <Button
            variant="secondary"
            onClick={() => {
              setOpen(false);
            }}
          >
            取消
          </Button>
          <Button
            variant="default"
            onClick={async () => {
              if (saveEmailConfig) {
                await updateEmailConfig({
                  name: props.name,
                  transporter: saveEmailConfig,
                });
              }

              setOpen(false);
            }}
          >
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
