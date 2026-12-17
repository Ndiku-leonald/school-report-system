"use client";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export default function StaffError({ reset }: { reset: () => void }) {
  return (
    <Alert title="The staff list is unavailable" variant="warning">
      <p>Staff records could not be loaded safely. Nothing was changed.</p>
      <Button className="mt-3" size="sm" variant="secondary" onClick={reset}>
        Try again
      </Button>
    </Alert>
  );
}
