import { cloneElement, forwardRef, isValidElement, useId, type InputHTMLAttributes, type LabelHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { labelOf } from '@progressstack/shared';
import { cn } from '@/lib/utils';

/** Shared text-control chrome: one ring on the control (`.ps-field` opts out of global outline). */
const fieldBase =
  'ps-field w-full min-w-0 rounded-xl border border-input bg-card px-3 text-sm shadow-xs outline-none transition duration-200 placeholder:text-muted-foreground hover:border-muted-foreground/50 focus:border-ring focus:outline-none focus:ring-4 focus:ring-ring/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/10 disabled:cursor-not-allowed disabled:opacity-60';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { icon?: ReactNode }>(
  ({ className, icon, ...props }, ref) =>
    icon ? (
      <div className="relative flex items-center">
        <span className="pointer-events-none absolute top-1/2 left-3 z-[1] -translate-y-1/2 text-muted-foreground [&_svg]:size-4">{icon}</span>
        <input ref={ref} className={cn(fieldBase, 'h-10 pl-9', className)} {...props} />
      </div>
    ) : (
      <input ref={ref} className={cn(fieldBase, 'h-10', className)} {...props} />
    ),
);
Input.displayName = 'Input';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...props }, ref) => (
  <textarea ref={ref} className={cn(fieldBase, 'min-h-20 py-2', className)} {...props} />
));
Textarea.displayName = 'Textarea';

export type Option = { value: string; label: string };
export const toOptions = (values: readonly string[]): Option[] => values.map((v) => ({ value: v, label: labelOf(v) }));

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & { options: Option[]; placeholder?: string }
>(({ className, options, placeholder, ...props }, ref) => (
  <div className="relative">
    <select ref={ref} className={cn(fieldBase, 'h-10 appearance-none pr-8', className)} {...props}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
    <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
  </div>
));
Select.displayName = 'Select';

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn('text-sm font-medium text-foreground/90', className)} {...props} />;
}

export function Field({
  label,
  required,
  error,
  children,
  className,
  hint,
  htmlFor,
}: {
  label?: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
  /** For custom controls Field cannot detect; the control must carry this id. */
  htmlFor?: string;
}) {
  const autoId = useId();
  const control = isValidElement<ControlProps>(children) && CONTROLS.has(children.type) ? children : null;
  const id = control?.props.id ?? autoId;
  const errorId = `${id}-error`;
  const body = control
    ? cloneElement(control, {
        id,
        'aria-invalid': error ? true : control.props['aria-invalid'],
        'aria-describedby': [control.props['aria-describedby'], error && errorId].filter(Boolean).join(' ') || undefined,
      })
    : children;
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {label && (
        <Label htmlFor={control ? id : htmlFor}>
          {label} {required && <span className="text-destructive">*</span>}
          {!required && hint && <span className="font-normal text-muted-foreground"> ({hint})</span>}
        </Label>
      )}
      {body}
      {error && (
        <p id={errorId} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

type ControlProps = { id?: string; 'aria-invalid'?: boolean | 'true' | 'false'; 'aria-describedby'?: string };
/** Single-control children that Field links to its label and error via id. */
const CONTROLS = new Set<unknown>([Input, Textarea, Select]);

export const Checkbox = forwardRef<HTMLInputElement, Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    type="checkbox"
    className={cn('size-4 shrink-0 cursor-pointer rounded border-input accent-[var(--primary)]', className)}
    {...props}
  />
));
Checkbox.displayName = 'Checkbox';
