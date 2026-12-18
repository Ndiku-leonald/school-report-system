import { BookOpen, ClipboardCheck, ListChecks, Shapes } from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { buttonStyles } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const workspaceAreas = [
  {
    title: "Assigned classes",
    description:
      "Review current, upcoming and previous class responsibilities.",
    icon: Shapes,
  },
  {
    title: "Assigned subjects",
    description: "The subjects you teach in each class.",
    icon: BookOpen,
  },
  {
    title: "Marks awaiting completion",
    description: "Open a mark sheet, enter marks and save your work as you go.",
    icon: ListChecks,
  },
  {
    title: "Submitted marks",
    description:
      "Submit a complete sheet for review. If a reviewer returns it, you will see the reason.",
    icon: ClipboardCheck,
  },
];

export default function TeacherPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Teacher"
        title="Teacher workspace"
        description="Your classes, your subjects and the marks you need to enter."
        actions={
          <Link className={buttonStyles()} href="/teacher/assignments">
            View my assignments
          </Link>
        }
      />

      <section
        aria-label="Teacher workspace areas"
        className="grid gap-4 sm:grid-cols-2"
      >
        {workspaceAreas.map((area) => {
          const Icon = area.icon;

          return (
            <Card key={area.title}>
              <CardHeader>
                <span className="bg-primary-soft text-primary mb-3 flex size-10 items-center justify-center rounded-lg">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <CardTitle className="text-base">{area.title}</CardTitle>
                <CardDescription>{area.description}</CardDescription>
              </CardHeader>
            </Card>
          );
        })}
      </section>

      <EmptyState
        icon={ClipboardCheck}
        title="How marks are approved"
        description="Enter marks and save them as a draft. When a sheet is complete, submit it for review. A reviewer either approves it or returns it to you with a reason to correct. Approved marks are then locked so they cannot change."
      />
    </div>
  );
}
