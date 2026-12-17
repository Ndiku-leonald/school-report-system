"use client";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export default function AuditError({ reset }: { reset: () => void }) {
  return (
    <Alert title="The audit log is unavailable" variant="warning">
      <p>Audit events could not be loaded. Nothing was changed.</p>
      <Button className="mt-3" size="sm" variant="secondary" onClick={reset}>
        Try again
      </Button>
    </Alert>
  );
}
