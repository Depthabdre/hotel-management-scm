'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useLoginMutation } from '@/hooks/useAuthMutations';
import { useLocale, useTranslations } from 'next-intl';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { getDefaultRouteForRole } from '@/lib/config/navigation';
import { useToastStore } from '@/store/toast.store';
import { Link } from '@/i18n/routing';
import {
  FormProvider,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form';
import {
  loginSchema,
  type LoginFormData,
} from '@/lib/validations/auth';

export default function LoginForm() {
  const locale = useLocale();
  const t = useTranslations('Auth');
  const addToast = useToastStore((s) => s.addToast);
  const { mutate: login, isPending, error, reset } = useLoginMutation();

  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    mode: 'onSubmit',
    defaultValues: { email: '', password: '' },
  });

  const handleSubmit = (data: LoginFormData) => {
    login(
      { email: data.email, password: data.password },
      {
        onSuccess: (response) => {
          const userRole = response.data.user.role;
          const destinationPath = getDefaultRouteForRole(userRole);
          window.location.href = `/${locale}${destinationPath}`;
        },
        onError: (err) => {
          if (err?.isNetworkError) {
            addToast(t('networkError'), 'error');
          } else if (err?.code === 'INVALID_CREDENTIALS' || err?.status === 401) {
            addToast(t('invalidCredentials'), 'error');
          } else {
            addToast(err?.message || t('loginFailed'), 'error');
          }
        },
      }
    );
  };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    form.handleSubmit(handleSubmit)(e);
  };

  return (
    <div className="flex flex-col gap-6 font-poppins">
      <div>
        <h1 className="text-2xl sm:text-3xl lg:text-[36px] font-bold text-foreground leading-tight tracking-tight mb-2 font-poppins">
          {t('loginTitle')}
        </h1>
        <p className="text-sm text-muted-foreground mb-2 font-poppins">
          {t('loginSubtitle')}
        </p>
      </div>
      <FormProvider {...form}>
      <form onSubmit={onSubmit} className="flex flex-col gap-4 w-full text-left" noValidate>

        <FormField
          name="email"
          render={({ field, fieldState }) => (
            <FormItem>
              <FormLabel className="text-[13px] font-semibold text-foreground ml-1">
                {t('emailLabel')} <span className="text-red-500">*</span>
              </FormLabel>
              <FormControl>
                <input
                  type="email"
                  placeholder={t('emailPlaceholder')}
                  disabled={isPending}
                  className={`w-full h-12 bg-card border rounded-full px-5 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-all ${
                    fieldState.invalid || error?.code === 'INVALID_CREDENTIALS'
                      ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100 dark:focus:ring-red-950'
                      : 'border-border focus:border-primary focus:ring-2 focus:ring-primary/30'
                  }`}
                  onChange={(e) => {
                    field.onChange(e);
                    if (error) reset();
                  }}
                  onBlur={field.onBlur}
                  ref={field.ref}
                  name={field.name}
                  value={field.value}
                />
              </FormControl>
              <FormMessage className="text-[12px] text-red-500 font-medium" />
            </FormItem>
          )}
        />

        <FormField
          name="password"
          render={({ field, fieldState }) => (
            <FormItem>
              <FormLabel className="text-[13px] font-semibold text-foreground ml-1">
                {t('passwordLabel')} <span className="text-red-500">*</span>
              </FormLabel>
              <FormControl>
                <div className="relative flex items-center">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder={t('passwordPlaceholder')}
                    disabled={isPending}
                    className={`w-full h-12 bg-card border rounded-full pl-5 pr-12 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-all ${
                      fieldState.invalid || error?.code === 'INVALID_CREDENTIALS'
                        ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100 dark:focus:ring-red-950'
                        : 'border-border focus:border-primary focus:ring-2 focus:ring-primary/30'
                    }`}
                    onChange={(e) => {
                      field.onChange(e);
                      if (error) reset();
                    }}
                    onBlur={field.onBlur}
                    ref={field.ref}
                    name={field.name}
                    value={field.value}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 inset-y-0 my-auto h-8 w-8 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer rounded-full"
                  >
                    {showPassword ? <EyeOff size={18} strokeWidth={2} /> : <Eye size={18} strokeWidth={2} />}
                  </button>
                </div>
              </FormControl>
              <FormMessage className="text-[12px] text-red-500 font-medium" />
            </FormItem>
          )}
        />

        <div className="flex justify-end -mt-1 px-1">
          <Link
            href="/forgot-password"
            className="text-[12px] font-semibold text-foreground hover:text-primary transition-colors shrink-0 cursor-pointer"
          >
            {t('forgotPasswordLink')}
          </Link>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="mt-2 w-full h-12 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-sm rounded-full transition-all active:scale-[0.98] disabled:opacity-70 flex justify-center items-center gap-2 cursor-pointer shadow-xs font-poppins"
        >
          {isPending ? (
            <Loader2 className="animate-spin" size={20} />
          ) : (
            t('signInButton')
          )}
        </button>
      </form>
    </FormProvider>
    </div>
  );
}
