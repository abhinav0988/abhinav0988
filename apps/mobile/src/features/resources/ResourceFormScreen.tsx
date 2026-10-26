import { Stack, useNavigation, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { ApiError } from '@/core/api/client';
import { space } from '@/theme/tokens';
import { confirm, notify } from '@/ui/confirm';
import { Button, Card, Row, Stack as VStack, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { ErrorState, LoadingState } from '@/ui/states';
import { FieldControl } from './FieldControl';
import { buildPayload, formFields, initialValues, serverFieldErrors } from './form';
import { useDeleteResource, useResourceItem, useSaveResource } from './hooks';
import type { FormValues, ResourceConfig } from './types';

function FormBody({ config, id, start, item, onSaved }: { config: ResourceConfig; id?: string; start: FormValues; item?: Record<string, unknown>; onSaved: (saved: { id: string }) => void }) {
  const navigation = useNavigation();
  const del = useDeleteResource(config);
  const onDelete = async () => {
    if (!id || !(await confirm(`Delete ${config.singular.toLowerCase()}?`, item && config.deleteMessage ? config.deleteMessage(item) : 'This cannot be undone.'))) return;
    try {
      await del.mutateAsync(id);
      leaving.current = true;
      navigation.goBack();
    } catch (e) {
      notify('Could not delete', e instanceof Error ? e.message : undefined);
    }
  };
  const [values, setValues] = useState<FormValues>(start);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const save = useSaveResource<{ id: string }>(config as ResourceConfig<{ id: string }>, id);
  const dirty = useRef(false);
  const leaving = useRef(false);

  useEffect(() => {
    const unsub = navigation.addListener('beforeRemove', (e: { preventDefault: () => void; data: { action: unknown } }) => {
      if (!dirty.current || leaving.current) return;
      e.preventDefault();
      confirm('Discard changes?', 'You have unsaved changes.', 'Discard').then((ok) => {
        if (ok) {
          leaving.current = true;
          navigation.dispatch(e.data.action as never);
        }
      });
    });
    return unsub;
  }, [navigation]);

  const set = (name: string, v: unknown) => {
    dirty.current = true;
    setValues((s) => ({ ...s, [name]: v }));
    setErrors((s) => (s[name] ? { ...s, [name]: '' } : s));
  };

  const submit = async () => {
    setFormError(null);
    const result = buildPayload(config, values, id ? 'edit' : 'create');
    if (!result.ok) {
      setErrors(result.errors);
      setFormError(result.errors._form ?? 'Please fix the highlighted fields.');
      return;
    }
    try {
      const saved = await save.mutateAsync(result.data);
      leaving.current = true;
      onSaved(saved);
    } catch (e) {
      if (e instanceof ApiError) {
        setErrors(serverFieldErrors(e.fields));
        setFormError(e.message);
      } else notify('Could not save', e instanceof Error ? e.message : undefined);
    }
  };

  const visible = formFields(config, values, id ? 'edit' : 'create');
  const sections = useMemo(() => {
    const out: { title?: string; fields: typeof visible }[] = [];
    for (const f of visible) {
      const last = out[out.length - 1];
      if (last && last.title === f.section) last.fields.push(f);
      else out.push({ title: f.section, fields: [f] });
    }
    return out;
  }, [visible]);

  return (
    <Screen testID={`form-${config.key}`}>
      {sections.map((s, i) => (
        <Card key={`${s.title ?? 'main'}-${i}`}>
          <VStack gap={space.lg}>
            {s.title ? <Text variant="title">{s.title}</Text> : null}
            {s.fields.map((f) => (
              <FieldControl key={f.name} field={f} values={values} set={set} error={errors[f.name] || undefined} />
            ))}
          </VStack>
        </Card>
      ))}
      {config.FormExtras ? <config.FormExtras values={values} id={id} /> : null}
      {formError ? (
        <Text tone="danger" accessibilityRole="alert">
          {formError}
        </Text>
      ) : null}
      <Row>
        <View style={{ flex: 1 }}>
          <Button title="Cancel" variant="ghost" onPress={() => navigation.goBack()} style={{ alignSelf: 'stretch' }} />
        </View>
        <View style={{ flex: 1 }}>
          <Button testID="form-save" title={id ? 'Save' : `Create ${config.singular.toLowerCase()}`} loading={save.isPending} onPress={submit} style={{ alignSelf: 'stretch' }} />
        </View>
      </Row>
      {config.noDetail && id && config.canDelete !== false ? (
        <Button testID="form-delete" title={`Delete ${config.singular.toLowerCase()}`} variant="ghost" icon="trash-outline" loading={del.isPending} onPress={onDelete} />
      ) : null}
    </Screen>
  );
}

export function ResourceFormScreen({ config, id, prefill }: { config: ResourceConfig; id?: string; prefill?: FormValues }) {
  const router = useRouter();
  const existing = useResourceItem<Record<string, unknown>>(config, id);
  const title = id ? `Edit ${config.singular.toLowerCase()}` : `Add ${config.singular.toLowerCase()}`;
  const onSaved = (saved: { id: string }) => {
    if (id || config.noDetail) router.back();
    else router.replace(`/r/${config.key}/${saved.id}`);
  };
  let body;
  if (id && existing.isError) body = <ErrorState error={existing.error} onRetry={() => existing.refetch()} />;
  else if (id && !existing.data) body = <LoadingState />;
  else body = <FormBody config={config} id={id} item={existing.data} start={initialValues(config, existing.data, prefill)} onSaved={onSaved} />;
  return (
    <>
      <Stack.Screen options={{ title }} />
      {body}
    </>
  );
}
