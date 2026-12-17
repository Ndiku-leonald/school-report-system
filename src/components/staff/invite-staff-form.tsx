"use client";

import { MailPlus } from "lucide-react";
import {
  useActionState,
  useEffect,
  useRef,
  type InputHTMLAttributes,
} from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { inviteStaffAction, type StaffActionResult } from "@/lib/staff/actions";
import { STAFF_ROLE_DETAILS, type StaffRole } from "@/lib/staff/schemas";

type InviteStaffFormProps = {
  grantableRoles: StaffRole[];
};

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-danger text-xs font-semibold">
      {message}
    </p>
  );
}

export function InviteStaffForm({ grantableRoles }: InviteStaffFormProps) {
  const [state, formAction, pending] = useActionState<
    StaffActionResult | null,
    FormData
  >(inviteStaffAction, null);
  const formRef = useRef<HTMLFormElement>(null);
  const errors = state?.fieldErrors ?? {};

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  const field = (
    name: string,
    label: string,
    props: InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <div className="grid gap-1.5">
      <Label htmlFor={`invite-${name}`}>{label}</Label>
      <Input
        id={`invite-${name}`}
        name={name}
        invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `invite-${name}-error` : undefined}
        {...props}
      />
      <FieldError id={`invite-${name}-error`} message={errors[name]} />
    </div>
  );

  return (
    <form ref={formRef} action={formAction} className="grid gap-5" noValidate>
      {state ? (
        <Alert
          title={state.ok ? "Invitation sent" : "Invitation not sent"}
          variant={state.ok ? "success" : "warning"}
        >
          {state.message}
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        {field("firstName", "First name", {
          autoComplete: "off",
          required: true,
          maxLength: 100,
        })}
        {field("middleName", "Middle name (optional)", {
          autoComplete: "off",
          maxLength: 100,
        })}
        {field("lastName", "Last name", {
          autoComplete: "off",
          required: true,
          maxLength: 100,
        })}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {field("email", "Work email", {
          type: "email",
          autoComplete: "off",
          inputMode: "email",
          required: true,
          maxLength: 254,
          placeholder: "teacher@example.com",
        })}
        {field("employeeNumber", "Staff number", {
          autoComplete: "off",
          required: true,
          maxLength: 50,
          placeholder: "SGA-T-014",
        })}
      </div>

      <fieldset
        className="grid gap-2"
        aria-describedby={errors.roles ? "invite-roles-error" : undefined}
      >
        <legend className="text-foreground mb-1 text-sm font-semibold">
          Roles
        </legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {grantableRoles.map((role) => (
            <label
              key={role}
              className="border-border hover:border-brand-gold has-[:checked]:border-brand-gold has-[:checked]:bg-brand-gold-soft has-[:focus-visible]:ring-focus/30 flex cursor-pointer gap-3 rounded-xl border bg-white/70 p-3 transition-colors has-[:focus-visible]:ring-3"
            >
              <input
                type="checkbox"
                name="roles"
                value={role}
                defaultChecked={role === "SUBJECT_TEACHER"}
                className="accent-brand-navy mt-1 size-4 shrink-0"
              />
              <span>
                <span className="text-foreground block text-sm font-bold">
                  {STAFF_ROLE_DETAILS[role].label}
                </span>
                <span className="text-muted-foreground block text-xs leading-5">
                  {STAFF_ROLE_DETAILS[role].description}
                </span>
              </span>
            </label>
          ))}
        </div>
        <FieldError id="invite-roles-error" message={errors.roles} />
      </fieldset>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground text-xs leading-5">
          They receive an email link to set a password. Then give them their
          classes and subjects under Teacher assignments.
        </p>
        <Button
          type="submit"
          loading={pending}
          loadingLabel="Sending invitation"
          className="shrink-0"
        >
          <MailPlus aria-hidden="true" className="size-4" />
          Send invitation
        </Button>
      </div>
    </form>
  );
}
