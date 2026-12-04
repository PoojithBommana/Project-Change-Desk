import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { Eye, EyeOff } from 'lucide-react';
import { useState, type SelectHTMLAttributes } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Field } from '@/components/Field';
import { Wordmark } from '@/components/Wordmark';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { fetchPublicOrganisations } from '@/services/api';
import type { Role } from '@/types/models';
import { getErrorMessage } from '@/utils/errors';
import { homeFor, ROLE_LABEL } from '@/utils/roles';
import { loginSchema, signupSchema, type LoginValues, type SignupValues } from '@/utils/schemas';

const DEMO_PASSWORD = 'Demo@123';
const ROLES: Role[] = ['DESIGNER', 'REVIEWER', 'MARKETING', 'SALES'];
const DEMO_ACCOUNTS: Array<{ email: string; role: Role; label: string }> = [
  { email: 'alpha.designer@example.com', role: 'DESIGNER', label: 'Alpha Designer' },
  { email: 'alpha.reviewer@example.com', role: 'REVIEWER', label: 'Alpha Reviewer' },
  { email: 'alpha.marketing@example.com', role: 'MARKETING', label: 'Alpha Marketing' },
  { email: 'beta.reviewer@example.com', role: 'REVIEWER', label: 'Beta Reviewer' },
];

export function LoginPage({ mode = 'login' }: { mode?: 'login' | 'signup' }) {
  const { user, ready, login, signup } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const organisations = useQuery({
    queryKey: ['public-organisations'],
    queryFn: fetchPublicOrganisations,
    enabled: mode === 'signup',
  });
  const loginForm = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', role: 'DESIGNER' },
  });
  const signupForm = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: '', email: '', password: '', role: 'DESIGNER', organisationId: '', organisationName: '' },
  });
  const organisationChoice = signupForm.watch('organisationId');

  if (!ready) return null;
  if (user) return <Navigate to={homeFor(user.role)} replace />;

  return (
    <div className="h-dvh overflow-hidden bg-[#e4ebf3] p-3 sm:p-4 lg:p-[18px]">
    <div className="grid h-full overflow-hidden rounded-[28px] bg-white shadow-[0_18px_50px_rgba(15,23,42,0.10)] ring-1 ring-white lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-white lg:flex lg:flex-col lg:justify-between lg:px-12 lg:py-10">
        <div className="pointer-events-none absolute -right-24 top-10 h-72 w-72 rounded-full bg-[#d7e4ff]/80 blur-3xl" />
        <div className="relative">
          <Wordmark />
          <p className="mt-16 max-w-md text-4xl font-semibold leading-tight tracking-tight text-navy">See what changed in a development, and who should act on it.</p>
          <ol className="mt-10 space-y-3 text-sm text-slate-700">
            <li className="rounded-2xl bg-[#f4f7fb] px-4 py-3">1. Design uploads the new brief. Older versions stay.</li>
            <li className="rounded-2xl bg-[#f4f7fb] px-4 py-3">2. A reviewer approves or rejects each change.</li>
            <li className="rounded-2xl bg-[#f4f7fb] px-4 py-3">3. Marketing and Sales see only what was approved.</li>
          </ol>
        </div>
        <p className="relative text-sm text-slate-500">Cedar Heights and Maple Court are fictional developments.</p>
      </section>
      <section className="flex items-center justify-center overflow-y-auto bg-[#f6f8fb] px-5 py-12">
        <div className="w-full max-w-md rounded-3xl border border-line bg-white p-6 shadow-card sm:p-8">
          <div className="mb-8 lg:hidden">
            <Wordmark />
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-navy">{mode === 'signup' ? 'Create account' : 'Sign in'}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {mode === 'signup'
              ? 'Join an organisation and choose your role. You will only see that organisation’s projects.'
              : 'Use your email, password, and role. You will only see your organisation’s projects.'}
          </p>
          {mode === 'login' ? (
            <form
              className="mt-8 space-y-4"
              onSubmit={loginForm.handleSubmit(async (values) => {
                setFormError('');
                try {
                  const signedIn = await login(values.email, values.password, values.role);
                  navigate(homeFor(signedIn.role));
                } catch (error) {
                  setFormError(getErrorMessage(error));
                }
              })}
              noValidate
            >
              <Field label="Email" htmlFor="email" error={loginForm.formState.errors.email?.message}>
                <Input id="email" type="email" autoComplete="username" {...loginForm.register('email')} />
              </Field>
              <Field label="Password" htmlFor="password" error={loginForm.formState.errors.password?.message}>
                <div className="relative">
                  <Input id="password" className="pr-10" type={showPassword ? 'text' : 'password'} autoComplete="current-password" {...loginForm.register('password')} />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((current) => !current)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>
              <RoleField id="role" error={loginForm.formState.errors.role?.message} {...loginForm.register('role')} />
              {formError ? <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800" role="alert">{formError}</p> : null}
              <Button type="submit" className="w-full" size="lg" disabled={loginForm.formState.isSubmitting}>
                {loginForm.formState.isSubmitting ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>
          ) : (
            <form
              className="mt-8 space-y-4"
              onSubmit={signupForm.handleSubmit(async (values) => {
                setFormError('');
                try {
                  const signedIn = await signup({
                    name: values.name,
                    email: values.email,
                    password: values.password,
                    role: values.role,
                    organisationId: values.organisationId === 'new' ? undefined : values.organisationId,
                    organisationName: values.organisationId === 'new' ? values.organisationName : undefined,
                  });
                  navigate(homeFor(signedIn.role));
                } catch (error) {
                  setFormError(getErrorMessage(error));
                }
              })}
              noValidate
            >
              <Field label="Name" htmlFor="name" error={signupForm.formState.errors.name?.message}>
                <Input id="name" autoComplete="name" {...signupForm.register('name')} />
              </Field>
              <Field label="Email" htmlFor="signup-email" error={signupForm.formState.errors.email?.message}>
                <Input id="signup-email" type="email" autoComplete="email" {...signupForm.register('email')} />
              </Field>
              <Field label="Password" htmlFor="signup-password" error={signupForm.formState.errors.password?.message}>
                <Input id="signup-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" {...signupForm.register('password')} />
              </Field>
              <RoleField id="signup-role" error={signupForm.formState.errors.role?.message} {...signupForm.register('role')} />
              <Field label="Organisation" htmlFor="organisation" error={signupForm.formState.errors.organisationId?.message}>
                <Select id="organisation" {...signupForm.register('organisationId')}>
                  <option value="">Choose an organisation</option>
                  {organisations.data?.map((organisation) => (
                    <option key={organisation.id} value={organisation.id}>{organisation.name}</option>
                  ))}
                  <option value="new">Create a new organisation</option>
                </Select>
              </Field>
              {organisationChoice === 'new' ? (
                <Field label="New organisation name" htmlFor="organisation-name" error={signupForm.formState.errors.organisationName?.message}>
                  <Input id="organisation-name" {...signupForm.register('organisationName')} />
                </Field>
              ) : null}
              {formError ? <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800" role="alert">{formError}</p> : null}
              <Button type="submit" className="w-full" size="lg" disabled={signupForm.formState.isSubmitting}>
                {signupForm.formState.isSubmitting ? 'Creating account…' : 'Create account'}
              </Button>
            </form>
          )}
          {mode === 'login' ? (
            <div className="mt-8 rounded-2xl bg-mist p-4 text-sm text-slate-600">
              <label className="font-medium text-navy" htmlFor="demo-account">Try a demo account</label>
              <p className="mt-1">
                Password <code className="rounded-lg bg-white px-1.5 py-0.5 text-navy">{DEMO_PASSWORD}</code>
              </p>
              <Select
                id="demo-account"
                className="mt-3 bg-white"
                defaultValue=""
                onChange={(event) => {
                  const account = DEMO_ACCOUNTS.find((item) => item.email === event.target.value);
                  if (!account) return;
                  loginForm.setValue('email', account.email, { shouldValidate: true });
                  loginForm.setValue('password', DEMO_PASSWORD, { shouldValidate: true });
                  loginForm.setValue('role', account.role, { shouldValidate: true });
                  setFormError('');
                }}
              >
                <option value="">Choose a demo account</option>
                {DEMO_ACCOUNTS.map((account) => (
                  <option key={account.email} value={account.email}>
                    {account.label} · {account.email}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}
          <p className="mt-6 text-sm text-slate-600">
            {mode === 'login' ? (
              <>
                New here? <Link className="font-medium text-navy underline-offset-2 hover:underline" to="/signup">Create an account</Link>
              </>
            ) : (
              <>
                Already have an account? <Link className="font-medium text-navy underline-offset-2 hover:underline" to="/login">Sign in</Link>
              </>
            )}
          </p>
        </div>
      </section>
    </div>
    </div>
  );
}

function RoleField({ id, error, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { id: string; error?: string }) {
  return (
    <Field label="Role" htmlFor={id} error={error}>
      <Select id={id} {...props}>
        {ROLES.map((role) => (
          <option key={role} value={role}>{ROLE_LABEL[role]}</option>
        ))}
      </Select>
    </Field>
  );
}
