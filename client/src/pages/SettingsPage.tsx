import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Field } from '@/components/Field';
import { PageHeader } from '@/components/PageHeader';
import { QueryState } from '@/components/QueryState';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { fetchOrganisation, updateOrganisation } from '@/services/api';
import { getErrorMessage } from '@/utils/errors';
import { settingsSchema, type SettingsValues } from '@/utils/schemas';

export function SettingsPage() {
  const { user, setOrganisation } = useAuth();
  const organisation = useQuery({ queryKey: ['organisation'], queryFn: fetchOrganisation });
  const canEdit = user?.role === 'REVIEWER';
  const form = useForm<SettingsValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      name: '',
      logo: '',
      primaryColor: '#0E2744',
      requireCommentOnReject: true,
      notifyDepartmentsOnApproval: true,
    },
  });
  const resetSettings = form.reset;
  useEffect(() => {
    if (!organisation.data) return;
    resetSettings({
      name: organisation.data.name,
      logo: organisation.data.logo,
      primaryColor: organisation.data.primaryColor,
      requireCommentOnReject: organisation.data.approvalSettings.requireCommentOnReject,
      notifyDepartmentsOnApproval: organisation.data.approvalSettings.notifyDepartmentsOnApproval,
    });
  }, [organisation.data, resetSettings]);
  const save = useMutation({
    mutationFn: (values: SettingsValues) =>
      updateOrganisation({
        name: values.name,
        logo: values.logo,
        primaryColor: values.primaryColor,
        approvalSettings: {
          requireCommentOnReject: values.requireCommentOnReject,
          notifyDepartmentsOnApproval: values.notifyDepartmentsOnApproval,
        },
      }),
    onSuccess: (next) => {
      setOrganisation(next);
      toast.success('Organisation settings saved');
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
  const color = form.watch('primaryColor');

  return (
    <div>
      <PageHeader
        eyebrow="Organisation"
        title="Settings"
        description="These settings apply only to your organisation. Another tenant cannot read or change them."
      />
      <QueryState isLoading={organisation.isLoading} isError={organisation.isError} error={organisation.error} onRetry={() => void organisation.refetch()}>
        <Card>
          {!canEdit ? <p className="mb-4 text-sm text-slate-600">Only a reviewer can change organisation settings. You can review the current configuration.</p> : null}
          <form className="grid gap-5 md:grid-cols-2" onSubmit={form.handleSubmit((values) => save.mutate(values))}>
            <Field label="Organisation name" htmlFor="org-name" error={form.formState.errors.name?.message}>
              <Input id="org-name" disabled={!canEdit} {...form.register('name')} />
            </Field>
            <Field label="Logo URL" htmlFor="org-logo" error={form.formState.errors.logo?.message}>
              <Input id="org-logo" disabled={!canEdit} placeholder="https://" {...form.register('logo')} />
            </Field>
            <Field label="Primary colour" htmlFor="org-color" error={form.formState.errors.primaryColor?.message}>
              <div className="flex gap-2">
                <Input id="org-color" disabled={!canEdit} {...form.register('primaryColor')} />
                <input aria-label="Colour picker" type="color" disabled={!canEdit} value={/^#[0-9A-Fa-f]{6}$/.test(color) ? color : '#0E2744'} onChange={(event) => form.setValue('primaryColor', event.target.value, { shouldValidate: true })} className="h-11 w-14 rounded-xl border border-line bg-white" />
              </div>
            </Field>
            <div className="space-y-3 rounded-xl border border-line p-4">
              <p className="text-sm font-medium text-navy">Approval configuration</p>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" disabled={!canEdit} {...form.register('requireCommentOnReject')} />
                Require a comment when rejecting
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" disabled={!canEdit} {...form.register('notifyDepartmentsOnApproval')} />
                Notify affected departments after approval
              </label>
            </div>
            {canEdit ? (
              <div className="md:col-span-2">
                <Button type="submit" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save settings'}</Button>
              </div>
            ) : null}
          </form>
        </Card>
      </QueryState>
    </div>
  );
}
