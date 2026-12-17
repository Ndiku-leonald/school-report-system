"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import {
  cancelInvitationAction,
  setStaffStatusAction,
  type StaffActionResult,
} from "@/lib/staff/actions";
import type { MembershipStatus } from "@/lib/staff/schemas";

type StaffRowActionsProps = {
  membershipId: string;
  name: string;
  status: MembershipStatus;
};

export function StaffRowActions({
  membershipId,
  name,
  status,
}: StaffRowActionsProps) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<StaffActionResult | null>(null);

  function run(confirmText: string, action: () => Promise<StaffActionResult>) {
    if (!window.confirm(confirmText)) return;
    startTransition(async () => {
      setResult(await action());
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      {status === "INVITED" ? (
        <Button
          size="sm"
          variant="ghost"
          loading={pending}
          loadingLabel="Cancelling"
          onClick={() =>
            run(
              `Cancel the invitation for ${name}? Their invitation link will stop working.`,
              () => cancelInvitationAction(membershipId),
            )
          }
        >
          Cancel invitation
        </Button>
      ) : null}
      {status === "ACTIVE" ? (
        <Button
          size="sm"
          variant="ghost"
          className="text-danger hover:text-danger-strong"
          loading={pending}
          loadingLabel="Suspending"
          onClick={() =>
            run(
              `Suspend ${name}? They will lose access immediately until reactivated.`,
              () => setStaffStatusAction(membershipId, "SUSPENDED"),
            )
          }
        >
          Suspend
        </Button>
      ) : null}
      {status === "SUSPENDED" ? (
        <Button
          size="sm"
          variant="secondary"
          loading={pending}
          loadingLabel="Restoring"
          onClick={() =>
            run(`Restore access for ${name}?`, () =>
              setStaffStatusAction(membershipId, "ACTIVE"),
            )
          }
        >
          Reactivate
        </Button>
      ) : null}
      {result ? (
        <p
          role="status"
          className={
            result.ok
              ? "text-success-strong text-xs"
              : "text-danger text-xs font-semibold"
          }
        >
          {result.message}
        </p>
      ) : null}
    </div>
  );
}
