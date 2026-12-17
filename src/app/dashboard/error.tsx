"use client";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export default function DashboardError({ reset }: { reset: () => void }) {
  return (
    <Alert title="This page could not be loaded" variant="warning">
      <p>School information could not be loaded safely. Nothing was changed.</p>
      <Button className="mt-3" size="sm" variant="secondary" onClick={reset}>
        Try again
      </Button>
    </Alert>
  );
}
