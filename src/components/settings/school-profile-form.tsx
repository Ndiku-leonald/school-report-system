"use client";

import { Save } from "lucide-react";
import { useActionState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  updateSchoolProfileAction,
  type SchoolProfileResult,
} from "@/lib/school-profile/actions";

type SchoolProfileFormProps = {
  school: {
    name: string;
    address: string | null;
    phone: string | null;
    email: string | null;
  };
  canManage: boolean;
};

const fields = [
  { name: "name", label: "School name", type: "text", max: 200 },
  { name: "address", label: "Address", type: "text", max: 300 },
  { name: "phone", label: "Phone", type: "tel", max: 40 },
  { name: "email", label: "Office email", type: "email", max: 254 },
] as const;

export function SchoolProfileForm({
  school,
  canManage,
}: SchoolProfileFormProps) {
  const [state, formAction, pending] = useActionState<
    SchoolProfileResult | null,
    FormData
  >(updateSchoolProfileAction, null);
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={formAction} className="grid gap-5" noValidate>
      {state ? (
        <Alert
          title={state.ok ? "Saved" : "Not saved"}
          variant={state.ok ? "success" : "warning"}
        >
          {state.message}
        </Alert>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => (
          <div key={field.name} className="grid gap-1.5">
            <Label htmlFor={`school-${field.name}`}>{field.label}</Label>
            <Input
              id={`school-${field.name}`}
              name={field.name}
              type={field.type}
              maxLength={field.max}
              defaultValue={school[field.name] ?? ""}
              disabled={!canManage}
              required={field.name === "name"}
              invalid={Boolean(errors[field.name])}
              aria-describedby={
                errors[field.name] ? `school-${field.name}-error` : undefined
              }
            />
            {errors[field.name] ? (
              <p
                id={`school-${field.name}-error`}
                className="text-danger text-xs font-semibold"
              >
                {errors[field.name]}
              </p>
            ) : null}
          </div>
        ))}
      </div>
      {canManage ? (
        <div className="flex justify-end">
          <Button type="submit" loading={pending} loadingLabel="Saving">
            <Save aria-hidden="true" className="size-4" />
            Save changes
          </Button>
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">
          Only school administrators can change these details.
        </p>
      )}
    </form>
  );
}
